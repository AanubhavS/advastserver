using System.Net;
using System.Text.Json;
using System.Text.RegularExpressions;
using Application.Interface;
using Application.Wrappers;
using GeoTimeZone;
using Microsoft.EntityFrameworkCore;
using TimeZoneConverter;

namespace Persistence.SharedServices
{
    public class GeoLocatorService : IGeoLocatorService
    {
        private readonly HttpClient _httpClient;
        private readonly IAdServerDbContext _context;

        public GeoLocatorService(HttpClient httpClient, IAdServerDbContext context)
        {
            _httpClient = httpClient;
            _httpClient.DefaultRequestHeaders.UserAgent.ParseAdd("GeoLocatorAPI/1.0");
            _context = context;
        }

        private bool IsIpAddress(string input) =>
            Regex.IsMatch(input, @"^(\d{1,3}\.){3}\d{1,3}$");

        private bool IsDomainName(string input) =>
            Regex.IsMatch(input, @"^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$");

        public async Task<GeoLocationResponse?> GetLocationAsync(string input, CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(input)) return null;

            try
            {
                if (IsIpAddress(input) || IsDomainName(input))
                {
                    string ip = input;

                    if (!IsIpAddress(input))
                    {
                        var addresses = await Dns.GetHostAddressesAsync(input, cancellationToken);
                        if (addresses.Length == 0) return null;
                        ip = addresses[0].ToString();
                    }

                    var url = $"https://ipinfo.io/{ip}/json";
                    var response = await _httpClient.GetStringAsync(url, cancellationToken);

                    var ipInfo = JsonSerializer.Deserialize<IpInfoData>(response, new JsonSerializerOptions
                    {
                        PropertyNameCaseInsensitive = true
                    });

                    if (ipInfo == null) return null;

                    return new GeoLocationResponse
                    {
                        Ip = ipInfo.Ip ?? "",
                        City = ipInfo.City ?? "",
                        Region = ipInfo.Region ?? "",
                        Country = ipInfo.Country ?? "",
                        Latitude = ipInfo.Loc?.Split(',')[0] ?? "",
                        Longitude = ipInfo.Loc?.Split(',')[1] ?? ""
                    };
                }
                else
                {
                    var url = $"https://nominatim.openstreetmap.org/search?q={Uri.EscapeDataString(input)}&format=json&limit=1&addressdetails=1";
                    var response = await _httpClient.GetStringAsync(url, cancellationToken);

                    var results = JsonSerializer.Deserialize<NominatimResult[]>(response, new JsonSerializerOptions
                    {
                        PropertyNameCaseInsensitive = true
                    });

                    var result = results?.FirstOrDefault();

                    if (result == null) return null;

                    return new GeoLocationResponse
                    {
                        City = result.DisplayName ?? "",
                        Region = result.Address?.State ?? "",
                        Country = result.Address?.Country ?? "",
                        Latitude = result.Lat,
                        Longitude = result.Lon
                    };
                }
            }
            catch (Exception)
            {
                return null;
            }
        }

        public async Task<GeoResponseByLatLong?> GetLocationByLatLongAsync(double lat, double lon, CancellationToken cancellationToken)
        {
            try
            {
                var url = $"https://nominatim.openstreetmap.org/reverse?lat={lat}&lon={lon}&format=json&addressdetails=1";
                var response = await _httpClient.GetStringAsync(url, cancellationToken);

                var result = JsonSerializer.Deserialize<GeoResponseByLatLong>(response, new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true
                });

                return result;
            }
            catch (Exception)
            {
                return null;
            }
        }

        public async Task<SpotResponseData?> GetSpotByLocationAsync(int campaignId, decimal lat, decimal lon, CancellationToken cancellationToken)
        {
            try
            {
                var spotId = await _context.Spots
                    .Where(c => c.CampaignId == campaignId)
                    .Select(c => c.Id)
                    .FirstOrDefaultAsync(cancellationToken);

                if (spotId == 0)
                {
                    return new SpotResponseData
                    {
                        StatusCode = 404,
                        Message = "No Spot found for the given Campaign.",
                        Entity = null
                    };
                }

                var allowedLocations = await _context.SpotAllowedLocations
                    .Where(a => a.SpotId == spotId)
                    .ToListAsync(cancellationToken);

                var restrictedLocations = await _context.SpotRestrictedLocations
                    .Where(r => r.SpotId == spotId)
                    .ToListAsync(cancellationToken);

                // 1. Exact lat/lon match
                if (restrictedLocations.Any(r => r.Latitude == lat && r.Longitude == lon))
                {
                    return new SpotResponseData
                    {
                        StatusCode = 403,
                        Message = "The spot is restricted for the given location of this campaign.",
                        Entity = null
                    };
                }

                if (allowedLocations.Any(a => a.Latitude == lat && a.Longitude == lon))
                {
                    return await GetAudioListResponseAsync(spotId, cancellationToken);
                }

                // 2. ZIP Code match only if any allowed or restricted location has null lat/lon
                bool needsZipCheck = restrictedLocations.Any(r => r.Latitude == null || r.Longitude == null) ||
                                     allowedLocations.Any(a => a.Latitude == null || a.Longitude == null);

                if (needsZipCheck)
                {
                    string? userZip = await GetZipFromCoordinatesAsync(lat, lon);
                    if (!string.IsNullOrEmpty(userZip))
                    {
                        if (restrictedLocations.Any(r => r.AddressOrZip == userZip))
                        {
                            return new SpotResponseData
                            {
                                StatusCode = 403,
                                Message = "The spot is restricted for the given location of this campaign.",
                                Entity = null
                            };
                        }

                        if (allowedLocations.Any(a => a.AddressOrZip == userZip))
                        {
                            return await GetAudioListResponseAsync(spotId, cancellationToken);
                        }
                    }
                }

                // 3. Radius check (~5 miles)
                //const decimal radiusMiles = 5.0m;

                foreach (var r in restrictedLocations.Where(r => r.Latitude != null && r.Longitude != null))
                {
                    if (IsWithinRadius(lat, lon, r.Latitude.Value, r.Longitude.Value, r.DistanceInMiles.Value))
                    {
                        return new SpotResponseData
                        {
                            StatusCode = 403,
                            Message = "The spot is restricted for nearby location of this campaign.",
                            Entity = null
                        };
                    }
                }

                foreach (var a in allowedLocations.Where(a => a.Latitude != null && a.Longitude != null))
                {
                    if (IsWithinRadius(lat, lon, a.Latitude.Value, a.Longitude.Value, a.DistanceInMiles.Value))
                    {
                        return await GetAudioListResponseAsync(spotId, cancellationToken);
                    }
                }

                // 4. Not found
                return new SpotResponseData
                {
                    StatusCode = 404,
                    Message = "No spot found for the given location for this campaign.",
                    Entity = null
                };
            }
            catch (Exception)
            {
                return new SpotResponseData
                {
                    StatusCode = 500,
                    Message = "An error occurred while fetching spot details for the campaign.",
                    Entity = null
                };
            }
        }
        public bool IsWithinRadius(decimal lat1, decimal lon1, decimal lat2, decimal lon2, decimal radiusInMiles)
        {
            const decimal EarthRadiusMiles = 3958.8m;

            decimal dLat = ToRadians(lat2 - lat1);
            decimal dLon = ToRadians(lon2 - lon1);

            decimal a = (decimal)Math.Sin((double)(dLat / 2)) * (decimal)Math.Sin((double)(dLat / 2)) +
                        (decimal)Math.Cos((double)ToRadians(lat1)) * (decimal)Math.Cos((double)ToRadians(lat2)) *
                        (decimal)Math.Sin((double)(dLon / 2)) * (decimal)Math.Sin((double)(dLon / 2));

            decimal c = 2 * (decimal)Math.Atan2(Math.Sqrt((double)a), Math.Sqrt((double)(1 - a)));

            decimal distance = EarthRadiusMiles * c;

            return distance <= radiusInMiles;
        }

        private decimal ToRadians(decimal angle)
        {
            return angle * (decimal)Math.PI / 180m;
        }
        private async Task<SpotResponseData> GetAudioListResponseAsync(int spotId, CancellationToken cancellationToken)
        {
            var audioList = await _context.SpotAudioFiles
                .Where(a => a.SpotId == spotId)
                .Select(a => new
                {
                    a.Id,
                    a.FileName,
                    a.FilePath
                })
                .ToListAsync(cancellationToken);

            if (!audioList.Any())
            {
                return new SpotResponseData
                {
                    StatusCode = 404,
                    Message = "No audio files added for the spot of this campaign.",
                    Entity = null
                };
            }

            return new SpotResponseData
            {
                StatusCode = 200,
                Message = "Spot audio is available for the given location of this campaign.",
                Entity = audioList
            };
        }

        public async Task<string?> GetZipFromCoordinatesAsync(decimal lat, decimal lon)
        {
            string url = $"https://nominatim.openstreetmap.org/reverse?format=json&lat={lat}&lon={lon}";

            try
            {
                var response = await _httpClient.GetAsync(url);
                response.EnsureSuccessStatusCode();

                var json = await response.Content.ReadAsStringAsync();
                using var doc = JsonDocument.Parse(json);

                if (doc.RootElement.TryGetProperty("address", out JsonElement address))
                {
                    if (address.TryGetProperty("postcode", out JsonElement postcode))
                    {
                        return postcode.GetString();
                    }
                }

                return null;
            }
            catch (Exception ex)
            {
                // Log error if needed
                Console.WriteLine($"Error fetching ZIP: {ex.Message}");
                return null;
            }
        }

        public async Task<TimeZoneInfo?> GetTimeZoneFromLocationAsync(double latitude, double longitude, CancellationToken cancellationToken)
        {
            try
            {
                var timeZoneResult = TimeZoneLookup.GetTimeZone(latitude, longitude);

                // Extract IANA timezone ID (like "Asia/Kolkata")
                string timeZoneId = timeZoneResult.Result;

                // Convert IANA -> TimeZoneInfo (works on Windows/Linux)
                var tzInfo = TZConvert.GetTimeZoneInfo(timeZoneId);

                return await Task.FromResult<TimeZoneInfo?>(tzInfo);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error resolving timezone: {ex.Message}");
                return await Task.FromResult<TimeZoneInfo?>(null);
            }
        }
    }
}