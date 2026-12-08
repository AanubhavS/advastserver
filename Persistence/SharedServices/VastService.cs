using Application.Interface;
using Application.Wrappers;
using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using System.Xml.Linq;
using Application.Enums;
using System.Net.Http;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using System.Xml.Schema;
using System.Xml;
using Application.DTOs;
using System.Net.Mail;
using Renci.SshNet;
using System.IO;
using Microsoft.Extensions.Logging;
using Microsoft.AspNetCore.Http;

namespace Persistence.SharedServices
{
    public class VastService : IVastService
    {
        private readonly IAdServerDbContext _context;
        private readonly GeoLocatorService _geoLocatorService;
        private readonly IConfiguration _configuration;
        private readonly ILogger<VastService> _logger;
        private readonly IHttpContextAccessor _httpContextAccessor;
        private readonly ItrukastappsServerDbContext _contextTrukast;

        public VastService(IAdServerDbContext context, GeoLocatorService geoLocatorService, IConfiguration configuration, ILogger<VastService> logger, IHttpContextAccessor httpContextAccessor, ItrukastappsServerDbContext contextTrukast)
        {
            _context = context;
            _geoLocatorService = geoLocatorService;
            _configuration = configuration;
            _logger = logger;
            _httpContextAccessor = httpContextAccessor;
            _contextTrukast = contextTrukast;
        }
        //public async Task<VastResponse> GenerateVastXmlAsync(string hostedUrl, int publisherId, int campaignId, string Version, int timeRange)
        //{
        //    var response = new VastResponse();
        //    response.StatusCode = 201;
        //    response.XmlContent = new List<string>();
        //    response.IsSuccess = false;
        //    response.Message = "Vast not found";
        //    try
        //    {

        //        VastVersion vastVersion = Version switch
        //        {
        //            "2.0" => VastVersion.VAST_2_0,
        //            "3.0" => VastVersion.VAST_3_0,
        //            "4.0" => VastVersion.VAST_4_0,
        //            "4.1" => VastVersion.VAST_4_1,
        //            "4.2" => VastVersion.VAST_4_2,
        //            _ => VastVersion.VAST_4_2
        //        };

        //        bool isAudio = false;
        //        string filePath = "";
        //        string trackingBaseUrl = "http://localhost:7168/track";
        //        DateTime dateTime = DateTime.Now;
        //        int hour = dateTime.Hour;

        //        int timeRangeId = hour switch
        //        {
        //            >= 0 and < 6 => 1,
        //            >= 6 and < 12 => 2,
        //            >= 12 and < 18 => 3,
        //            _ => 4
        //        };
        //        if(timeRange <= 0)
        //            timeRange = timeRangeId;
        //        List<Ads> adsList = await _context.Ads.Where(a => a.CampaignId == campaignId && a.TimeRangeId == timeRange).ToListAsync();

        //        if (adsList.Any())
        //        {
        //            List<string> xmlContents = new List<string>();
        //            foreach(var ads in adsList)
        //            {
        //                if (ads.MimeType == "audio/mpeg")
        //                {
        //                    isAudio = true;
        //                }
        //                filePath = hostedUrl + ads.MediaFileUrl;

        //                string extension = Path.GetExtension(filePath).ToLower();
        //                isAudio = extension switch
        //                {
        //                    ".mp3" or ".wav" or ".aac" or ".flac" => true,
        //                    _ => false
        //                };
        //                string duration = isAudio ? "00:00:19" : "00:00:15";
        //                string mediaType = isAudio ? "audio/mpeg" : "video/mp4";
        //                string adTitle = isAudio ? "Audio Ad" : "Video Ad";

        //                XDocument xdoc;

        //                switch (vastVersion)
        //                {
        //                    case VastVersion.VAST_2_0:
        //                        xdoc = GenerateVast2_0(filePath, mediaType, Version);
        //                        break;
        //                    case VastVersion.VAST_3_0:
        //                        xdoc = GenerateVast3_0(filePath, mediaType, Version);
        //                        break;
        //                    case VastVersion.VAST_4_0:
        //                    case VastVersion.VAST_4_1:
        //                    case VastVersion.VAST_4_2:
        //                        xdoc = GenerateVast4_x(filePath, mediaType, Version);
        //                        break;
        //                    default:
        //                        xdoc = GenerateVast4_x(filePath, mediaType, "4.2");
        //                        break;
        //                }

        //                string xmlString = xdoc.ToString();
        //                xmlContents.Add(xmlString);
        //            }

        //            response.IsSuccess = true;
        //            response.Message = "VAST Generated Successfully";
        //            response.XmlContent = xmlContents;
        //            response.StatusCode = 200; 
        //        }
        //    }
        //    catch (Exception ex)
        //    {
        //        response.IsSuccess = false;
        //        response.Message = $"Error: {ex.Message}";
        //        response.XmlContent = new List<string>();
        //        response.StatusCode = 500;
        //    }
        //    return response;
        //}
        public async Task<VastResponse> GenerateVastXmlAsync(string hostedUrl, int campaignId, decimal lat, decimal lon, string Version, bool isDefaultAudio, string xsdPath, CancellationToken cancellationToken, string clientIp = null)
        {
            var response = new VastResponse();
            response.StatusCode = 201;
            response.XmlContent = "";
            response.IsSuccess = false;
            response.Message = "Vast not found";
            response.VastVersion = Version;
            string webRootPath = xsdPath;
            try
            {
                string localMediaRoot = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot");
                var ftpService = new FtpService();
                VastVersion vastVersion = Version switch
                {
                    "2.0" => VastVersion.VAST_2_0,
                    "3.0" => VastVersion.VAST_3_0,
                    "4.0" => VastVersion.VAST_4_0,
                    "4.1" => VastVersion.VAST_4_1,
                    "4.2" => VastVersion.VAST_4_2,
                    _ => VastVersion.VAST_4_2
                };
                if (isDefaultAudio)
                {
                    string? defaultAudioPath = _configuration["MediaSettings:DefaultAudioPath"];

                    if (string.IsNullOrWhiteSpace(defaultAudioPath))
                    {
                        return new VastResponse
                        {
                            IsSuccess = false,
                            StatusCode = 500,
                            Message = "Default audio path is not configured.",
                            XmlContent = "",
                            VastVersion = Version
                        };
                    }
                    // Resolve the local file path of the default audio
                    string localFilePath = Path.Combine(
                        localMediaRoot,
                        defaultAudioPath.TrimStart('/').Replace("/", Path.DirectorySeparatorChar.ToString())
                    );
                    //string? uploadedFtpUrl = await ftpService.UploadFileAsync(localFilePath, cancellationToken);

                    string defaultfilePath = hostedUrl + defaultAudioPath;
                    string mediaType = "audio/mpeg";
                    string xsdFileName = "vast_4.2.xsd";
                    VastXmlModel model = new VastXmlModel();
                    model.Version = Version;
                    model.MediaDetail = new();
                    XmlMediaDetail mediaDetail = new XmlMediaDetail();
                    mediaDetail.AdTitle = "Audio Ad";
                    mediaDetail.duration = "00:01:15";
                    mediaDetail.filePath = defaultfilePath;
                    mediaDetail.mediaType = mediaType;
                    model.MediaDetail.Add(mediaDetail);
                    XDocument xdoc;
                    List<string> xmlContents = new List<string>();
                    switch (vastVersion)
                    {
                        case VastVersion.VAST_2_0:
                            xdoc = GenerateVast2_0(model);
                            xsdFileName = "vast_2.0.1.xsd";
                            break;
                        case VastVersion.VAST_3_0:
                            xdoc = GenerateVast3_0(model, hostedUrl, campaignId, clientIp);
                            xsdFileName = "vast3.xsd";
                            break;
                        case VastVersion.VAST_4_0:
                            xdoc = GenerateVast4_0(model, hostedUrl, campaignId, clientIp);
                            xsdFileName = "vast4.xsd";
                            break;
                        case VastVersion.VAST_4_1:
                            xdoc = GenerateVast4_1(model, hostedUrl, campaignId, clientIp);
                            xsdFileName = "vast_4.1.xsd";
                            break;
                        case VastVersion.VAST_4_2:
                            xdoc = GenerateVast4_2(model, hostedUrl, campaignId, clientIp);
                            xsdFileName = "vast_4.2.xsd";
                            break;
                        default:
                            xdoc = GenerateVast4_2(model, hostedUrl, campaignId, clientIp);
                            xsdFileName = "vast_4.2.xsd";
                            break;
                    }
                    if (ValidateAndAdd(xdoc, xsdFileName, webRootPath))
                    {
                        return new VastResponse
                        {
                            IsSuccess = true,
                            StatusCode = 200,
                            Message = "Default VAST Generated Successfully",
                            XmlContent = xdoc.ToString(),
                            VastVersion = Version
                        };
                    }
                    else
                    {
                        return new VastResponse
                        {
                            IsSuccess = false,
                            StatusCode = 101,
                            Message = "Vast validation failed",
                            XmlContent = "",
                            VastVersion = Version
                        };
                    }
                }

                List<SpotAudioFile> audioList = new();



                bool isAudio = false;
                string filePath = "";
                string trackingBaseUrl = "http://localhost:7168/track";
                DateTime dateTime = DateTime.Now;
                int hour = dateTime.Hour;

                var spotId = await _context.Spots
                    .Where(c => c.CampaignId == campaignId)
                    .Select(c => c.Id)
                    .FirstOrDefaultAsync(cancellationToken);

                if (spotId == 0)
                {
                    return new VastResponse
                    {
                        StatusCode = 404,
                        Message = "No Spot found for the given Campaign.",
                        XmlContent = "",
                        VastVersion = Version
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
                    return new VastResponse
                    {
                        StatusCode = 201,
                        Message = "The spot is restricted for the given location of this campaign.",
                        XmlContent = "",
                        VastVersion = Version
                    };
                }

                if (allowedLocations.Any(a => a.Latitude == lat && a.Longitude == lon))
                {
                    audioList = await GetAudioListResponseAsync(spotId, lat, lon, cancellationToken);
                }

                // 2. ZIP Code match only if any allowed or restricted location has null lat/lon
                bool needsZipCheck = restrictedLocations.Any(r => r.Latitude == null || r.Longitude == null) ||
                                     allowedLocations.Any(a => a.Latitude == null || a.Longitude == null);

                if (needsZipCheck)
                {
                    string? userZip = await _geoLocatorService.GetZipFromCoordinatesAsync(lat, lon);
                    if (!string.IsNullOrEmpty(userZip))
                    {
                        if (restrictedLocations.Any(r => r.AddressOrZip == userZip))
                        {
                            return new VastResponse
                            {
                                StatusCode = 201,
                                Message = "The spot is restricted for the given location of this campaign.",
                                XmlContent = "",
                                VastVersion = Version
                            };
                        }

                        if (allowedLocations.Any(a => a.AddressOrZip == userZip))
                        {
                            audioList = await GetAudioListResponseAsync(spotId, lat, lon, cancellationToken);
                        }
                    }
                }

                // 3. Radius check (~5 miles)
                //const decimal radiusMiles = 5.0m;

                foreach (var r in restrictedLocations.Where(r => r.Latitude != null && r.Longitude != null))
                {
                    if (_geoLocatorService.IsWithinRadius(lat, lon, r.Latitude.Value, r.Longitude.Value, r.DistanceInMiles.Value))
                    {
                        return new VastResponse
                        {
                            StatusCode = 403,
                            Message = "The spot is restricted for nearby location of this campaign.",
                            XmlContent = "",
                            VastVersion = Version

                        };
                    }
                }

                foreach (var a in allowedLocations.Where(a => a.Latitude != null && a.Longitude != null))
                {
                    if (_geoLocatorService.IsWithinRadius(lat, lon, a.Latitude.Value, a.Longitude.Value, a.DistanceInMiles.Value))
                    {
                        audioList = await GetAudioListResponseAsync(spotId, lat, lon, cancellationToken);
                    }
                }

                if (audioList.Any())
                {
                    List<string> xmlContents = new List<string>();
                    VastXmlModel model = new VastXmlModel();
                    model.Version = Version;
                    model.MediaDetail = new();
                    XDocument xdoc;
                    string xsdFileName = "";
                    foreach (var ads in audioList)
                    {
                        isAudio = ads.Type.Equals("audio", StringComparison.OrdinalIgnoreCase);
                        filePath = hostedUrl + ads.FilePath;

                        string extension = Path.GetExtension(ads.FilePath).ToLowerInvariant();

                        if (isAudio && extension == ".mp3")
                        {
                            string localFilePath = Path.Combine(
                                localMediaRoot,
                                ads.FilePath.TrimStart('/').Replace("/", Path.DirectorySeparatorChar.ToString())
                            );

                            if (!System.IO.File.Exists(localFilePath))
                                throw new FileNotFoundException($"Local audio file not found: {localFilePath}");

                            //string? uploadedFtpUrl = await ftpService.UploadFileAsync(localFilePath, cancellationToken);
                        }

                        string duration = !string.IsNullOrEmpty(ads.Duration) ? "00:" + ads.Duration : "00:00:00";
                        string mediaType = isAudio ? "audio/mpeg" : "video/mp4";
                        string adTitle = isAudio ? "Audio Ad" : "Video Ad";
                        XmlMediaDetail xmlMedia = new();
                        xmlMedia.mediaType = mediaType;
                        xmlMedia.duration = duration;
                        xmlMedia.filePath = filePath;
                        xmlMedia.AdTitle = adTitle;
                        model.MediaDetail.Add(xmlMedia);
                    }

                    switch (vastVersion)
                    {
                        case VastVersion.VAST_2_0:
                            xdoc = GenerateVast2_0(model);
                            xsdFileName = "vast_2.0.1.xsd";
                            break;
                        case VastVersion.VAST_3_0:
                            xdoc = GenerateVast3_0(model, hostedUrl, campaignId, clientIp);
                            xsdFileName = "vast3.xsd";
                            break;
                        case VastVersion.VAST_4_0:
                            xdoc = GenerateVast4_0(model, hostedUrl, campaignId, clientIp);
                            xsdFileName = "vast4.xsd";
                            break;
                        case VastVersion.VAST_4_1:
                            xdoc = GenerateVast4_1(model, hostedUrl, campaignId, clientIp);
                            xsdFileName = "vast_4.1.xsd";
                            break;
                        case VastVersion.VAST_4_2:
                            xdoc = GenerateVast4_2(model, hostedUrl, campaignId, clientIp);
                            xsdFileName = "vast_4.2.xsd";
                            break;
                        default:
                            xdoc = GenerateVast4_2(model, hostedUrl, campaignId, clientIp);
                            xsdFileName = "vast_4.2.xsd";
                            break;
                    }
                    if (ValidateAndAdd(xdoc, xsdFileName, webRootPath))
                    {
                        xmlContents.Add(xdoc.ToString());
                        response.IsSuccess = true;
                        response.Message = "VAST Generated Successfully";
                        response.XmlContent = xdoc.ToString();
                        response.StatusCode = 200;
                        response.VastVersion = Version;
                    }
                    else
                    {
                        response.IsSuccess = false;
                        response.Message = "VAST validation failed";
                        response.XmlContent = "";
                        response.StatusCode = 101;
                        response.VastVersion = Version;
                    }
                }
            }
            catch (Exception ex)
            {
                response.IsSuccess = false;
                response.Message = $"Error: {ex.Message}";
                response.XmlContent = "";
                response.StatusCode = 500;
                response.VastVersion = Version;
            }
            return response;
        }
        public async Task<List<KeyValResponse>> GetActivePublishersAsync()
        {
            return await _context.Publishers
                .Where(p => p.IsActive)
                .Select(p => new KeyValResponse
                {
                    Id = p.Id,
                    Name = p.Name
                }).ToListAsync();
        }

        public async Task<List<KeyValResponse>> GetCampaignsByPublisherAsync(int publisherId)
        {
            return await _context.Campaigns
                .Where(c => c.IsActive && c.PublisherId == publisherId)
                .Select(c => new KeyValResponse
                {
                    Id = c.Id,
                    Name = c.CampaignName
                }).ToListAsync();
        }
        private XDocument GenerateVast2_0(VastXmlModel model)
        {
            var vast = new XElement("VAST",
                new XAttribute("version", model.Version),
                new XElement("Ad",
                    new XAttribute("id", "12345"),
                    new XElement("InLine",
                        new XElement("AdSystem", "MyAdServer"),
                        new XElement("AdTitle", "Sample Ad Title"),
                        new XElement("Description", "Sample Description"),
                        new XElement("Impression", new XCData("https://example.com/impression")),
                        new XElement("Creatives",
                            new XElement("Creative",
                                new XElement("Linear",
                                    new XElement("Duration", model.MediaDetail[0].duration ?? "00:00:00"),
                                    new XElement("MediaFiles",
                                        new XElement("MediaFile",
                                            new XAttribute("delivery", "progressive"),
                                            new XAttribute("type", model.MediaDetail[0].mediaType ?? "audio/mpeg"),
                                            new XAttribute("width", "640"),
                                            new XAttribute("height", "360"),
                                            model.MediaDetail[0].filePath
                                        )
                                    )
                                )
                            )
                        )
                    )
                )
            );

            return new XDocument(new XDeclaration("1.0", "UTF-8", "yes"), vast);
        }

        private XDocument GenerateVast3_0(VastXmlModel model, string hostedUrl, int campaignId, string clientIp)
        {
            var vast = new XElement("VAST",
                new XAttribute("version", model.Version)
            );

            int sequence = 1;
            if (string.IsNullOrWhiteSpace(clientIp))
            {
                clientIp = GetClientIp(); // fallback for older callers
            }

            foreach (var media in model.MediaDetail)
            {
                Guid adId = Guid.NewGuid();
                string encoded = EncodeAdIdWithIp(adId.ToString(), clientIp);

                var adElement = new XElement("Ad",
                    new XAttribute("id", adId),
                    new XAttribute("sequence", sequence++),

                    new XElement("InLine",
                        new XElement("AdSystem", "MyAdServer"),
                        new XElement("AdTitle", media.AdTitle),
                        new XElement("Error", new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=error")),
                        new XElement("Impression", new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=impression")),
                        new XElement("Creatives",
                            new XElement("Creative",
                                new XElement("Linear",
                                    new XElement("Duration", string.IsNullOrEmpty(media.duration) ? "00:00:00" : media.duration),
                                    new XElement("TrackingEvents",
                                                new XElement("Tracking", new XAttribute("event", "start"), new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=start")),
                                                new XElement("Tracking", new XAttribute("event", "firstQuartile"), new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=firstQuartile")),
                                                new XElement("Tracking", new XAttribute("event", "midpoint"), new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=midpoint")),
                                                new XElement("Tracking", new XAttribute("event", "thirdQuartile"), new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=thirdQuartile")),
                                                new XElement("Tracking", new XAttribute("event", "complete"), new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=complete"))
                                    ),
                                    new XElement("MediaFiles",
                                        new XElement("MediaFile",
                                            new XAttribute("delivery", "progressive"),
                                            new XAttribute("type", media.mediaType ?? "video/mp4"),
                                            new XAttribute("width", "640"),
                                            new XAttribute("height", "360"),
                                            new XAttribute("bitrate", "128"),
                                            new XAttribute("maintainAspectRatio", "true"),
                                            new XCData(media.filePath)
                                        )
                                    )
                                )
                            )
                        )
                    )
                );

                vast.Add(adElement);
                // Save with EF Core
                var log = new VastAdLog
                {
                    AdId = adId,
                    CampaignId = campaignId,
                    AdTitle = media.AdTitle,
                    Duration = media.duration,
                    MediaType = media.mediaType,
                    FilePath = media.filePath,
                    ClientIP = clientIp
                };

                _contextTrukast.VastAdLogs.Add(log);
            }
            _contextTrukast.SaveChangesAsync();
            return new XDocument(new XDeclaration("1.0", "UTF-8", "yes"), vast);
        }

        private XDocument GenerateVast4_0(VastXmlModel model, string hostedUrl, int campaignId, string clientIp)
        {
            XNamespace ns = "http://www.iab.com/VAST";
            //var vast = new XElement(ns + "VAST", new XAttribute("version", model.Version));

            var vast = new XElement(ns + "VAST",
                new XAttribute("version", model.Version)
            );

            int sequence = 1;
            if (string.IsNullOrWhiteSpace(clientIp))
            {
                clientIp = GetClientIp(); // fallback for older callers
            }

            foreach (var media in model.MediaDetail)
            {
                Guid adId = Guid.NewGuid();
                string encoded = EncodeAdIdWithIp(adId.ToString(), clientIp);

                var ad = new XElement(ns + "Ad",
                    new XAttribute("id", adId),
                    new XAttribute("sequence", sequence++),
                    new XElement(ns + "InLine",
                        new XElement(ns + "AdSystem", "MyAdServer"),
                        new XElement(ns + "Error", new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=error")),
                        new XElement(ns + "Impression", new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=impression")),
                        new XElement(ns + "AdTitle", media.AdTitle ?? "Sample Ad Title"),
                        new XElement(ns + "Advertiser", "Sample Advertiser"),
                        new XElement(ns + "Category",
                            new XAttribute("authority", "IAB"), "IAB3-1"
                        ),
                        new XElement(ns + "Creatives",
                            new XElement(ns + "Creative",
                                new XElement(ns + "UniversalAdId",
                                    new XAttribute("idRegistry", "Ad-ID"),
                                    new XAttribute("idValue", "creative-" + sequence),
                                    $"creative-{sequence}"
                                ),
                                new XElement(ns + "Linear",
                                    new XElement(ns + "Duration", media.duration ?? "00:00:00"),
                                    new XElement(ns + "MediaFiles",
                                        new XElement(ns + "MediaFile",
                                            new XAttribute("delivery", "progressive"),
                                            new XAttribute("type", media.mediaType),
                                            new XAttribute("width", "640"),
                                            new XAttribute("height", "360"), new XAttribute("bitrate", "128"),
                                            new XAttribute("maintainAspectRatio", "true"),
                                            new XCData(media.filePath)
                                        )
                                    )
                                ),
                                new XElement(ns + "NonLinearAds",
                                    new XElement(ns + "TrackingEvents",
                                        new XElement(ns + "Tracking", new XAttribute("event", "start"), new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=start")),
                                        new XElement(ns + "Tracking", new XAttribute("event", "firstQuartile"), new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=firstQuartile")),
                                        new XElement(ns + "Tracking", new XAttribute("event", "midpoint"), new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=midpoint")),
                                        new XElement(ns + "Tracking", new XAttribute("event", "thirdQuartile"), new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=thirdQuartile")),
                                        new XElement(ns + "Tracking", new XAttribute("event", "complete"), new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=complete"))
                                    )
                                )
                            )
                        )
                    )
                );

                vast.Add(ad);

                // Save with EF Core
                var log = new VastAdLog
                {
                    AdId = adId,
                    CampaignId = campaignId,
                    AdTitle = media.AdTitle,
                    Duration = media.duration,
                    MediaType = media.mediaType,
                    FilePath = media.filePath,
                    ClientIP = clientIp
                };

                _contextTrukast.VastAdLogs.Add(log);
            }

            _contextTrukast.SaveChangesAsync(); // persist after loop

            return new XDocument(new XDeclaration("1.0", "UTF-8", "yes"), vast);
        }

        //private async Task<XDocument> GenerateVast4_0(VastXmlModel model, string hostedUrl, int campaignId)
        //{
        //    XNamespace ns = "http://www.iab.com/VAST";

        //    var vast = new XElement(ns + "VAST",
        //        new XAttribute("version", model.Version)
        //    );

        //    int sequence = 1;
        //    string clientIp = GetClientIp();

        //    foreach (var media in model.MediaDetail)
        //    {
        //        Guid adId = Guid.NewGuid();
        //        string encoded = EncodeAdIdWithIp(adId.ToString(), clientIp);

        //        var ad = new XElement(ns + "Ad",
        //            new XAttribute("id", adId),
        //            new XAttribute("sequence", sequence++),
        //            new XElement(ns + "InLine",
        //                new XElement(ns + "AdSystem", "MyAdServer"),
        //                new XElement(ns + "Error",
        //                    new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=error")),
        //                new XElement(ns + "Impression",
        //                    new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=impression")),
        //                new XElement(ns + "AdTitle", media.AdTitle ?? "Sample Ad Title"),
        //                new XElement(ns + "Advertiser", "Sample Advertiser"),
        //                new XElement(ns + "Category",
        //                    new XAttribute("authority", "IAB"), "IAB3-1"),
        //                new XElement(ns + "Creatives",
        //                    new XElement(ns + "Creative",
        //                        new XElement(ns + "UniversalAdId",
        //                            new XAttribute("idRegistry", "Ad-ID"),
        //                            new XAttribute("idValue", "creative-" + sequence),
        //                            $"creative-{sequence}"),
        //                        new XElement(ns + "Linear",
        //                            new XElement(ns + "Duration", media.duration ?? "00:00:15"),
        //                            new XElement(ns + "TrackingEvents",
        //                                new XElement(ns + "Tracking",
        //                                    new XAttribute("event", "start"),
        //                                    new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=start")),
        //                                new XElement(ns + "Tracking",
        //                                    new XAttribute("event", "firstQuartile"),
        //                                    new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=firstQuartile")),
        //                                new XElement(ns + "Tracking",
        //                                    new XAttribute("event", "midpoint"),
        //                                    new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=midpoint")),
        //                                new XElement(ns + "Tracking",
        //                                    new XAttribute("event", "thirdQuartile"),
        //                                    new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=thirdQuartile")),
        //                                new XElement(ns + "Tracking",
        //                                    new XAttribute("event", "complete"),
        //                                    new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=complete"))
        //                            ),
        //                            new XElement(ns + "MediaFiles",
        //                                new XElement(ns + "MediaFile",
        //                                    new XAttribute("delivery", "progressive"),
        //                                    new XAttribute("type", media.mediaType ?? "audio/mpeg"),
        //                                    new XAttribute("width", "0"),
        //                                    new XAttribute("height", "0"),
        //                                    media.filePath
        //                                )
        //                            )
        //                        )
        //                    )
        //                )
        //            )
        //        );

        //        vast.Add(ad);

        //        // Save with EF Core
        //        var log = new VastAdLog
        //        {
        //            AdId = adId,
        //            CampaignId = campaignId,
        //            AdTitle = media.AdTitle,
        //            Duration = media.duration,
        //            MediaType = media.mediaType,
        //            FilePath = media.filePath,
        //            ClientIP = clientIp
        //        };

        //        _contextTrukast.VastAdLogs.Add(log);
        //    }

        //    await _contextTrukast.SaveChangesAsync();

        //    return new XDocument(new XDeclaration("1.0", "UTF-8", "yes"), vast);
        //}

        private XDocument GenerateVast4_1(VastXmlModel model, string hostedUrl, int campaignId, string clientIp)
        {
            XNamespace ns = "http://www.iab.com/VAST";
            //var vast = new XElement(ns + "VAST", new XAttribute("version", model.Version));

            var vast = new XElement(ns + "VAST",
                new XAttribute("version", model.Version)
            );

            int sequence = 1;
            if (string.IsNullOrWhiteSpace(clientIp))
            {
                clientIp = GetClientIp(); // fallback for older callers
            }

            foreach (var media in model.MediaDetail)
            {
                Guid adId = Guid.NewGuid();
                string encoded = EncodeAdIdWithIp(adId.ToString(), clientIp);

                var ad = new XElement(ns + "Ad",
                    new XAttribute("id", adId),
                    new XAttribute("sequence", sequence++),
                    new XElement(ns + "InLine",
                        new XElement(ns + "AdSystem", "MyAdServer"),
                        new XElement(ns + "Error", new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=error")),
                        new XElement(ns + "Impression", new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=impression")),
                        new XElement(ns + "AdServingId", Guid.NewGuid().ToString()),
                        new XElement(ns + "AdTitle", media.AdTitle ?? "Sample Ad Title"),
                        new XElement(ns + "Advertiser", "Sample Advertiser"),
                        new XElement(ns + "Category",
                            new XAttribute("authority", "IAB"), "IAB3-1"
                        ),
                        new XElement(ns + "Creatives",
                            new XElement(ns + "Creative",
                                new XElement(ns + "UniversalAdId",
                                    new XAttribute("idRegistry", "Ad-ID"),
                                    $"creative-{sequence}"
                                ),
                                new XElement(ns + "Linear",
                                    new XElement(ns + "Duration", media.duration ?? "00:00:00"),
                                    new XElement(ns + "MediaFiles",
                                        new XElement(ns + "MediaFile",
                                            new XAttribute("delivery", "progressive"),
                                            new XAttribute("type", media.mediaType),
                                            new XAttribute("width", "640"),
                                            new XAttribute("height", "360"),
                                            new XAttribute("bitrate", "128"),
                                            new XAttribute("maintainAspectRatio", "true"),
                                            new XCData(media.filePath)
                                        )
                                    )
                                ),
                                new XElement(ns + "NonLinearAds",
                                    new XElement(ns + "TrackingEvents",
                                        new XElement(ns + "Tracking", new XAttribute("event", "start"), new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=start")),
                                        new XElement(ns + "Tracking", new XAttribute("event", "firstQuartile"), new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=firstQuartile")),
                                        new XElement(ns + "Tracking", new XAttribute("event", "midpoint"), new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=midpoint")),
                                        new XElement(ns + "Tracking", new XAttribute("event", "thirdQuartile"), new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=thirdQuartile")),
                                        new XElement(ns + "Tracking", new XAttribute("event", "complete"), new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=complete"))
                                    )
                                )
                            )
                        )
                    )
                );

                vast.Add(ad);

                // Save with EF Core
                var log = new VastAdLog
                {
                    AdId = adId,
                    CampaignId = campaignId,
                    AdTitle = media.AdTitle,
                    Duration = media.duration,
                    MediaType = media.mediaType,
                    FilePath = media.filePath,
                    ClientIP = clientIp
                };

                _contextTrukast.VastAdLogs.Add(log);
            }

            _contextTrukast.SaveChangesAsync(); // persist after loop

            return new XDocument(new XDeclaration("1.0", "UTF-8", "yes"), vast);
        }

        private XDocument GenerateVast4_2(VastXmlModel model, string hostedUrl, int campaignId, string clientIp)
        {
            XNamespace ns = "http://www.iab.com/VAST";
            //var vast = new XElement(ns + "VAST", new XAttribute("version", model.Version));

            var vast = new XElement(ns + "VAST",
                new XAttribute("version", model.Version)
            );

            int sequence = 1;
            if (string.IsNullOrWhiteSpace(clientIp))
            {
                clientIp = GetClientIp(); // fallback for older callers
            }

            foreach (var media in model.MediaDetail)
            {
                Guid adId = Guid.NewGuid();
                string encoded = EncodeAdIdWithIp(adId.ToString(), clientIp);

                var ad = new XElement(ns + "Ad",
                    new XAttribute("id", adId),
                    new XAttribute("sequence", sequence++),
                    new XElement(ns + "InLine",
                        new XElement(ns + "AdSystem", "MyAdServer"),
                        new XElement(ns + "Error", new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=error")),
                        new XElement(ns + "Impression", new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=impression")),
                        new XElement(ns + "AdServingId", Guid.NewGuid().ToString()),
                        new XElement(ns + "AdTitle", media.AdTitle ?? "Sample Ad Title"),
                        new XElement(ns + "Advertiser", "Sample Advertiser"),
                        new XElement(ns + "Category",
                            new XAttribute("authority", "IAB"), "IAB3-1"
                        ),
                        new XElement(ns + "Creatives",
                            new XElement(ns + "Creative",
                                new XElement(ns + "Linear",
                                    new XElement(ns + "Duration", media.duration ?? "00:00:00"),
                                    new XElement(ns + "MediaFiles",
                                        new XElement(ns + "MediaFile",
                                            new XAttribute("delivery", "progressive"),
                                            new XAttribute("type", media.mediaType),
                                            new XAttribute("width", "640"),
                                            new XAttribute("height", "360"),
                                            new XAttribute("bitrate", "128"),
                                            new XAttribute("maintainAspectRatio", "true"),
                                            new XCData(media.filePath)
                                        )
                                    )
                                ),
                                new XElement(ns + "NonLinearAds",
                                    new XElement(ns + "TrackingEvents",
                                        new XElement(ns + "Tracking", new XAttribute("event", "start"), new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=start")),
                                        new XElement(ns + "Tracking", new XAttribute("event", "firstQuartile"), new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=firstQuartile")),
                                        new XElement(ns + "Tracking", new XAttribute("event", "midpoint"), new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=midpoint")),
                                        new XElement(ns + "Tracking", new XAttribute("event", "thirdQuartile"), new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=thirdQuartile")),
                                        new XElement(ns + "Tracking", new XAttribute("event", "complete"), new XCData($"{hostedUrl}/api/vastapi/track?ad={encoded}&ev=complete"))
                                    )
                                ),
                                new XElement(ns + "UniversalAdId",
                                    new XAttribute("idRegistry", "Ad-ID"),
                                    $"creative-{sequence}"
                                )
                            )
                        )
                    )
                );

                vast.Add(ad);

                // Save with EF Core
                var log = new VastAdLog
                {
                    AdId = adId,
                    CampaignId = campaignId,   // assuming your model has it
                    AdTitle = media.AdTitle,
                    Duration = media.duration,
                    MediaType = media.mediaType,
                    FilePath = media.filePath,
                    ClientIP = clientIp
                };

                _contextTrukast.VastAdLogs.Add(log);
            }

            _contextTrukast.SaveChangesAsync(); // persist after loop

            return new XDocument(new XDeclaration("1.0", "UTF-8", "yes"), vast);
        }

        private string GetClientIp()
        {
            var context = _httpContextAccessor.HttpContext;
            if (context == null) return "0.0.0.0";

            // Check common proxy headers first
            string ip = context.Request.Headers["X-Forwarded-For"].FirstOrDefault();
            if (string.IsNullOrEmpty(ip))
            {
                ip = context.Request.Headers["X-Real-IP"].FirstOrDefault();
            }

            // If still null, fallback to remote IP
            if (string.IsNullOrEmpty(ip))
            {
                ip = context.Connection.RemoteIpAddress?.ToString();
            }

            // Normalize localhost IPv6
            if (ip == "::1")
                ip = "127.0.0.1";

            return string.IsNullOrEmpty(ip) ? "0.0.0.0" : ip;
        }

        private string EncodeAdIdWithIp(string adId, string clientIp)
        {
            string combined = $"{adId}_{clientIp}";
            byte[] bytes = System.Text.Encoding.UTF8.GetBytes(combined);
            return Convert.ToBase64String(bytes);
        }
        public async Task<List<KeyValResponse>> GetCampaigns()
        {
            return await _context.Campaign
                .Where(c => c.IsActive)
                .Select(c => new KeyValResponse
                {
                    Id = c.Id,
                    Name = c.CampaignName
                }).ToListAsync();
        }

        public async Task<ResponseData> ValidateXmlFile(string filePath)
        {
            var result = new ResponseData();
            string vastVersion;
            var errors = ValidateVastXmlWithAutoXsd(filePath, out vastVersion);

            if (errors.Any())
            {
                result.StatusCode = 201;
                result.Message = "VAST XML validation failed! Please check the errors correct and upload again";
                result.Entity = errors;
                result.Id = vastVersion;
            }
            else
            {
                result.StatusCode = 200;
                result.Id = vastVersion;
                result.Message = "VAST XML validated successfully.";
                result.Entity = "Validation successful.";
            }

            return result;
        }
        public async Task<ResponseData> ValidateXmlFromStringAsync(string xmlContent)
        {
            var result = new ResponseData();
            string vastVersion;
            var errors = ValidateVastXmlContent(xmlContent, out vastVersion);

            if (errors.Any())
            {
                result.StatusCode = 201;
                result.Message = "XML validation failed! Please correct the errors and try again.";
                result.Entity = errors;
                result.Id = vastVersion;
            }
            else
            {
                result.StatusCode = 200;
                result.Message = "XML is valid.";
                result.Entity = "Validation successful.";
                result.Id = vastVersion;
            }

            return result;
        }

        public static bool IsWithinRadiusMiles(double lat1, double lon1, double lat2, double lon2, double radiusInMiles)
        {
            const double R = 3958.8; // Earth radius in miles

            double dLat = ToRadians(lat2 - lat1);
            double dLon = ToRadians(lon2 - lon1);

            double a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
                       Math.Cos(ToRadians(lat1)) * Math.Cos(ToRadians(lat2)) *
                       Math.Sin(dLon / 2) * Math.Sin(dLon / 2);

            double c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));

            double distance = R * c;

            return distance <= radiusInMiles;
        }

        private static double ToRadians(double angle)
        {
            return angle * Math.PI / 180.0;
        }
        private async Task<List<SpotAudioFile>> GetAudioListResponseAsync(int spotId, decimal lat, decimal lon, CancellationToken cancellationToken)
        {
            // Get timezone from location
            var tz = await _geoLocatorService.GetTimeZoneFromLocationAsync((double)lat, (double)lon, cancellationToken);

            // 🔹 Convert UTC → client time
            DateTime clientNow = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, tz);
            int clientHour = clientNow.Hour;
            DateTime today = clientNow.Date;
            _logger.LogInformation("Client currentHour = {CurrentHour}, clientNow = {ClientNow}, today = {Today}", clientHour, clientNow, today);

            // 🔹 Check if spot has an event scheduled for this hour
            bool hasEvent = await _context.SpotEvents.AnyAsync(e => e.SpotId == spotId && e.TimeSlot.Substring(0, 2) == clientHour.ToString("D2"), cancellationToken);

            if (!hasEvent)
                return new List<SpotAudioFile>(); // nothing scheduled this hour

            // 🔹 Return audio if scheduled
            var audioList = await _context.SpotAudioFiles
                .Where(a => a.SpotId == spotId)
                .ToListAsync(cancellationToken);

            return audioList;
        }
        public List<string> ValidateVastXDocument(XDocument xdoc, string xsdPath, string xsdFileName)
        {
            var errors = new List<string>();

            XmlSchemaSet schemas = new XmlSchemaSet();
            if (xsdFileName == "vast_2.0.1.xsd" || xsdFileName == "vast3.xsd")
                schemas.Add(null, xsdPath);
            else
                schemas.Add("http://www.iab.com/VAST", xsdPath);

            XmlReaderSettings settings = new XmlReaderSettings
            {
                ValidationType = ValidationType.Schema,
                Schemas = schemas
            };

            settings.ValidationEventHandler += (sender, e) =>
            {
                errors.Add($"[Line {e.Exception.LineNumber}, Position {e.Exception.LinePosition}] {e.Message}");
            };

            using (var reader = xdoc.CreateReader())
            using (var validatingReader = XmlReader.Create(reader, settings))
            {
                try
                {
                    while (validatingReader.Read()) { }
                }
                catch (Exception ex)
                {
                    errors.Add($"Exception: {ex.Message}");
                }
            }

            return errors;
        }
        public List<string> ValidateVastXmlWithAutoXsd(string vastXmlFilePath, out string version)
        {
            version = null;
            try
            {
                XDocument doc = XDocument.Load(vastXmlFilePath);
                var vastElement = doc.Root;

                if (vastElement != null && vastElement.Name.LocalName == "VAST")
                {
                    version = vastElement.Attribute("version")?.Value?.Trim();
                }

                if (string.IsNullOrEmpty(version))
                {
                    return new List<string> { "Unable to determine VAST version from the XML." };
                }
            }
            catch (Exception ex)
            {
                return new List<string> { $"Error loading XML: {ex.Message}" };
            }

            // Map VAST version to corresponding XSD
            string xsdFileName;
            switch (version)
            {
                case "2.0":
                    xsdFileName = "vast_2.0.1.xsd";
                    break;
                case "2.0.1":
                    xsdFileName = "vast_2.0.1.xsd";
                    break;
                case "3.0":
                    xsdFileName = "vast3.xsd";
                    break;
                case "4.0":
                    xsdFileName = "vast4.xsd";
                    break;
                case "4.1":
                    xsdFileName = "vast_4.1.xsd";
                    break;

                case "4.2":
                    xsdFileName = "vast_4.2.xsd";
                    break;
                default:
                    return new List<string> { $"Unsupported or unknown VAST version: {version}" };
            }

            // Build full path (adjust this base path as per your folder structure)
            string xsdDirectoryPath = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "Vast_xsd");
            string xsdFullPath = Path.Combine(xsdDirectoryPath, xsdFileName);

            if (!File.Exists(xsdFullPath))
            {
                return new List<string> { $"XSD file not found at: {xsdFullPath}" };
            }

            return ValidateVastXml(vastXmlFilePath, xsdFullPath, xsdFileName);
        }
        public List<string> ValidateVastXml(string xmlPath, string xsdPath, string xsdFileName)
        {
            var errors = new List<string>();

            XmlSchemaSet schemas = new XmlSchemaSet();
            if (xsdFileName == "vast_2.0.1.xsd" || xsdFileName == "vast3.xsd")
                schemas.Add(null, xsdPath);
            else
                schemas.Add("http://www.iab.com/VAST", xsdPath);
            XmlReaderSettings settings = new XmlReaderSettings();
            settings.ValidationType = ValidationType.Schema;
            settings.Schemas = schemas;

            settings.ValidationEventHandler += (sender, e) =>
            {
                errors.Add($"[Line {e.Exception.LineNumber}, Position {e.Exception.LinePosition}] {e.Message}");
            };

            try
            {
                using (XmlReader reader = XmlReader.Create(xmlPath, settings))
                {
                    while (reader.Read()) { }
                }
            }
            catch (Exception ex)
            {
                errors.Add($"Exception: {ex.Message}");
            }

            return errors;
        }
        public List<string> ValidateVastXmlContent(string xmlContent, out string version)
        {
            version = null;
            XDocument doc;

            try
            {
                doc = XDocument.Parse(xmlContent);
            }
            catch (Exception ex)
            {
                return new List<string> { $"Error parsing XML: {ex.Message}" };
            }

            var rootElement = doc.Root;
            if (rootElement == null)
            {
                return new List<string> { "XML has no root element." };
            }

            string rootName = rootElement.Name.LocalName;

            if (rootName.Equals("VAST", StringComparison.OrdinalIgnoreCase))
            {
                // Handle VAST
                version = rootElement.Attribute("version")?.Value?.Trim();

                if (string.IsNullOrEmpty(version))
                {
                    return new List<string> { "Unable to determine VAST version from the XML." };
                }

                string xsdFileName = version switch
                {
                    "2.0" or "2.0.1" => "vast_2.0.1.xsd",
                    "3.0" => "vast3.xsd",
                    "4.0" => "vast4.xsd",
                    "4.1" => "vast_4.1.xsd",
                    "4.2" => "vast_4.2.xsd",
                    _ => null
                };

                if (xsdFileName == null)
                {
                    return new List<string> { $"Unsupported or unknown VAST version: {version}" };
                }

                string xsdDirectoryPath = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "Vast_xsd");
                string xsdFullPath = Path.Combine(xsdDirectoryPath, xsdFileName);

                if (!File.Exists(xsdFullPath))
                {
                    return new List<string> { $"XSD file not found at: {xsdFullPath}" };
                }

                return ValidateXmlWithXsd(xmlContent, xsdFullPath, xsdFileName);
            }
            else if (rootName.Equals("VMAP", StringComparison.OrdinalIgnoreCase) || rootName.Contains(":VMAP"))
            {
                // Handle VMAP
                version = "VMAP";

                string xsdFileName = "vmap.xsd";
                string xsdDirectoryPath = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "Vast_xsd");
                string xsdFullPath = Path.Combine(xsdDirectoryPath, xsdFileName);

                if (!File.Exists(xsdFullPath))
                {
                    return new List<string> { $"XSD file not found at: {xsdFullPath}" };
                }

                return ValidateXmlWithXsd(xmlContent, xsdFullPath, xsdFileName);
            }
            else
            {
                return new List<string> { $"Unsupported XML root element: {rootName}" };
            }
        }

        public List<string> ValidateXmlWithXsd(string xmlContent, string xsdPath, string xsdFileName)
        {
            var errors = new List<string>();
            var schemas = new XmlSchemaSet();

            if (xsdFileName.StartsWith("vast", StringComparison.OrdinalIgnoreCase))
            {
                // VAST schemas
                if (xsdFileName == "vast_2.0.1.xsd" || xsdFileName == "vast3.xsd")
                {
                    schemas.Add(null, xsdPath); // No namespace
                }
                else
                {
                    schemas.Add("http://www.iab.com/VAST", xsdPath);
                }
            }
            else if (xsdFileName.Equals("vmap.xsd", StringComparison.OrdinalIgnoreCase))
            {
                // VMAP schema
                schemas.Add("http://www.iab.net/videosuite/vmap", xsdPath);
            }
            else
            {
                // Fallback
                schemas.Add(null, xsdPath);
            }

            var settings = new XmlReaderSettings
            {
                ValidationType = ValidationType.Schema,
                Schemas = schemas
            };

            settings.ValidationEventHandler += (sender, e) =>
            {
                errors.Add(e.Message);
            };

            try
            {
                using (var reader = XmlReader.Create(new StringReader(xmlContent), settings))
                {
                    while (reader.Read()) { }
                }
            }
            catch (Exception ex)
            {
                errors.Add($"Validation Exception: {ex.Message}");
            }

            return errors;
        }

        private bool ValidateAndAdd(XDocument xdoc, string xsdFileName, string webRootPath)
        {
            string xsdPath = Path.Combine(webRootPath, xsdFileName);
            var validationErrors = ValidateVastXDocument(xdoc, xsdPath, xsdFileName);

            if (validationErrors.Count == 0)
            {

                return true;
            }

            // Log or handle validation errors if needed
            Console.WriteLine(string.Join(Environment.NewLine, validationErrors));
            return false;
        }
        public async Task<List<VastApiLogResponse>> GetAllVastApiLogs(DateTime? date)
        {
            try
            {
                var query = _context.ApiCallLogs.AsQueryable();

                if (date.HasValue)
                {
                    var dayStart = date.Value.Date;
                    var dayEnd = dayStart.AddDays(1);
                    query = query.Where(log => log.RequestDateTime >= dayStart && log.RequestDateTime < dayEnd);
                }

                return await query
                    .OrderByDescending(log => log.RequestDateTime)
                    .Select(log => new VastApiLogResponse
                    {
                        Id = log.Id,
                        StatusCode = log.StatusCode,
                        RequestDateTime = log.RequestDateTime,
                        ResponseDateTime = log.ResponseDateTime,
                        ExecutionTimeMs = log.ExecutionTimeMs,
                        IsValid = log.IsValid,
                        VastVersion = log.VastVersion
                    })
                    .ToListAsync();
            }
            catch (Exception Ex)
            {
                throw;
            }
        }

        public async Task<string> BuildVastXmlAsync(VastRequestModel model)
        {
            if (model == null)
                throw new ArgumentNullException(nameof(model));

            if (!decimal.TryParse(model.VastVersion, out var version))
                throw new ArgumentException("Invalid VastVersion");

            var vast = new XElement("VAST",
                new XAttribute("version", model.VastVersion));

            bool isSingleAd = model.Ads.Count == 1;
            int sequence = 1;

            foreach (var adModel in model.Ads)
            {
                var adAttributes = new List<object>
                {
                    new XAttribute("id", Guid.NewGuid().ToString())
                };

                if (!isSingleAd)
                {
                    adAttributes.Add(new XAttribute("sequence", sequence));
                }

                var ad = new XElement("Ad", adAttributes.ToArray());

                var inline = new XElement("InLine",
                    new XElement("AdSystem", model.AdSystem),
                    new XElement("AdTitle", model.AdTitle),
                    new XElement("Error", model.ErrorUrl),
                    new XElement("Impression", new XCData(model.ImpressionUrl))
                );

                // AdServingId for version >= 4.1
                if (version >= 4.1m)
                {
                    inline.Add(new XElement("AdServingId", Guid.NewGuid().ToString()));
                }

                // Advertiser & Category for version >= 4.0
                if (version >= 4.0m)
                {
                    if (!string.IsNullOrWhiteSpace(model.Advertiser))
                        inline.Add(new XElement("Advertiser", model.Advertiser));

                    inline.Add(new XElement("Category",
                        new XAttribute("authority", "IAB"),
                        "IAB3-1"));
                }

                var creatives = new XElement("Creatives");
                var creative = new XElement("Creative");

                // UniversalAdId for version >= 4.0
                if (version >= 4.0m)
                {
                    creative.Add(new XElement("UniversalAdId",
                        new XAttribute("idRegistry", "Ad-ID"),
                        $"creative-{sequence}"));
                }

                var linear = new XElement("Linear");

                // SkipOffset for version >= 3.0
                if (version >= 3.0m && !string.IsNullOrWhiteSpace(model.SkipOffset))
                {
                    linear.Add(new XAttribute("skipoffset", model.SkipOffset));
                }

                linear.Add(new XElement("Duration", adModel.Duration));

                if (version < 4.0m)
                {
                    linear.Add(new XElement("TrackingEvents",
                        new XElement("Tracking",
                            new XAttribute("event", "start"),
                            model.TrackingStartUrl)
                    ));
                }

                linear.Add(new XElement("MediaFiles",
                    new XElement("MediaFile",
                        new XAttribute("delivery", "progressive"),
                        new XAttribute("type", adModel.MediaType),
                        new XAttribute("width", adModel.MediaWidth),
                        new XAttribute("height", adModel.MediaHeight),
                        adModel.MediaFileUrl)
                ));

                creative.Add(linear);

                // Add NonLinearAds tracking for version >= 4.0
                if (version >= 4.0m)
                {
                    creative.Add(new XElement("NonLinearAds",
                        new XElement("TrackingEvents",
                            new XElement("Tracking",
                                new XAttribute("event", "start"),
                                new XCData(model.TrackingStartUrl)),
                            new XElement("Tracking",
                                new XAttribute("event", "complete"),
                                new XCData("https://example.com/track/complete"))
                        )
                    ));
                }

                creatives.Add(creative);
                inline.Add(creatives);
                ad.Add(inline);
                vast.Add(ad);

                sequence++;
            }

            var xml = new XDocument(new XDeclaration("1.0", "UTF-8", "yes"), vast);
            return await Task.FromResult(xml.ToString(SaveOptions.DisableFormatting));
        }

        public async Task<VastBatchResponse> GenerateVastByMountAsync(
            string mountPoint,
            string clientIp,
            string vastVersion,
            bool isDefault,
            string hostedUrl,
            string vastPath,
            CancellationToken cancellationToken)
        {
            VastBatchResponse response = new()
            {
                StatusCode = 400,
                IsSuccess = false,
                Message = "VAST generation failed for all campaigns."
            };

            string mobileApi = hostedUrl.ToLower() switch
            {
                string h when h.Contains("localhost") || h.Contains("127.0.0.1") => "https://trukastapps.augursapps.com/",
                string h when h.Contains("trukaststreams.augursapps.com") => "https://trukastapps.augursapps.com/",
                string h when h.Contains("pro.streamkast.co") => "https://api.trucastserver.com/",
                _ => "https://trukastapps.augursapps.com/"
            };

            try
            {
                using var httpClient = new HttpClient();
                var stationResponse = await httpClient.PostAsync(mobileApi + "api/OpenAccess/GetChannelDetailsWeb", new StringContent(""), cancellationToken);
                if (!stationResponse.IsSuccessStatusCode)
                {
                    response.Message = "Station API call failed.";
                    await SaveVastLogAsync(
                        clientIp, mountPoint, 0, 0,
                        false, false, response.Message,
                        null, cancellationToken);
                    return response;
                }
                var stationJson = await stationResponse.Content.ReadAsStringAsync(cancellationToken);
                using var stationDoc = JsonDocument.Parse(stationJson);
                if (!stationDoc.RootElement.TryGetProperty("Entity", out var stationArray))
                {
                    response.Message = "Station entity missing in API response.";
                    await SaveVastLogAsync(
                        clientIp, mountPoint, 0, 0,
                        false, false, response.Message,
                        null, cancellationToken);
                    return response;
                }
                var station = stationArray.EnumerateArray()
                    .FirstOrDefault(s => s.TryGetProperty("ChannelName", out var mp)
                        && mp.GetString()?.Equals(mountPoint, StringComparison.OrdinalIgnoreCase) == true);

                if (station.ValueKind != JsonValueKind.Object)
                {
                    response.Message = "Mount point not found.";
                    await SaveVastLogAsync(
                        clientIp, mountPoint, 0, 0,
                        false, false, response.Message,
                        null, cancellationToken);
                    return response;
                }

                int serverId = station.GetProperty("ID").GetInt32();

                // Get client geo location
                var location = await GetLocationFromIpAsync(clientIp, cancellationToken);
                if (location == null ||
                    !decimal.TryParse(location.Value.Latitude, out decimal lat) ||
                    !decimal.TryParse(location.Value.Longitude, out decimal lon))
                {
                    response.Message = "Could not resolve IP to location.";
                    await SaveVastLogAsync(
                        clientIp, mountPoint, serverId, 0,
                        false, false, response.Message,
                        null, cancellationToken);
                    return response;
                }

                // Paths setup
                string basePath = Path.Combine("wwwroot", clientIp);
                string vastFilePath = Path.Combine(basePath, "vast.xml");
                Directory.CreateDirectory(basePath);
                if (File.Exists(vastFilePath)) File.Delete(vastFilePath);

                var now = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, TimeZoneInfo.Local);
                var currentHour = now.Hour;
                var today = now.Date;

                // SFTP credentials
                const string sftpHost = "131.153.171.210";
                const string sftpUsername = "root";
                const string sftpPassword = "XZqtI7wLvndGq";
                const string sftpRemotePath = "/opt/vastads";

                // Get active campaigns with scheduled spot
                var campaigns = await _context.Campaign
                    .Where(c => c.StationId == serverId && c.IsActive)
                    .ToListAsync(cancellationToken);

                var validCampaigns = new List<Campaign>();

                foreach (var campaign in campaigns)
                {
                    var spotEvents = await (
                        from se in _context.SpotEvents
                        join s in _context.Spots on se.SpotId equals s.Id
                        where s.CampaignId == campaign.Id && se.EventDate == today
                        select se
                    ).ToListAsync(cancellationToken);

                    bool isScheduled = spotEvents.Any(se =>
                        TimeSpan.TryParse(se.TimeSlot, out var timeSlot) && timeSlot.Hours == currentHour);

                    if (isScheduled)
                        validCampaigns.Add(campaign);
                }

                bool anySuccess = false;

                if (validCampaigns.Count > 0)
                {
                    foreach (var campaign in validCampaigns)
                    {
                        CampaignVastResult item = new() { CampaignId = campaign.Id };
                        var result = await GenerateVastXmlAsync(
                                hostedUrl, campaign.Id, lat, lon, vastVersion, isDefault, vastPath, cancellationToken);

                        try
                        {
                            if (!result.IsSuccess || string.IsNullOrEmpty(result.XmlContent))
                            {
                                item.IsSuccess = false;
                                item.StatusCode = 201;
                                item.Message = !string.IsNullOrWhiteSpace(result.Message) ? result.Message : "VAST not found";
                            }
                            else
                            {
                                await File.WriteAllTextAsync(vastFilePath, result.XmlContent, cancellationToken);

                                var vastXml = XDocument.Parse(result.XmlContent);
                                var mediaUrls = vastXml.Descendants()
                                    .Where(e => e.Name.LocalName == "MediaFile")
                                    .Select(e => e.Value.Trim())
                                    .Where(u => !string.IsNullOrWhiteSpace(u))
                                    .Distinct();
                                string remotePath = sftpRemotePath + "/" + clientIp;
                                await UploadFilesToSftpAsync(mediaUrls, sftpHost, sftpUsername, sftpPassword, remotePath, cancellationToken);

                                item.IsSuccess = true;
                                item.StatusCode = 200;
                                item.Message = "VAST Generated Successfully";
                                anySuccess = true;
                            }
                        }
                        catch (Exception ex)
                        {
                            item.IsSuccess = false;
                            item.StatusCode = 500;
                            item.Message = $"Exception: {ex.Message}";
                        }
                        await SaveVastLogAsync(clientIp, mountPoint, serverId, item.CampaignId, isDefault, item.IsSuccess, item.Message, result.XmlContent, cancellationToken);
                        response.CampaignResults.Add(item);
                    }
                }

                if (!anySuccess)
                {
                    string remotePath = sftpRemotePath + "/" + clientIp;
                    var (defaultSuccess, xmlContent) = await GenerateAndSaveVastAsync(
                     hostedUrl, 0, lat, lon, vastVersion, vastPath, vastFilePath,
                     sftpHost, sftpUsername, sftpPassword, remotePath, cancellationToken);

                    if (defaultSuccess)
                    {
                        response.IsSuccess = true;
                        response.StatusCode = 200;
                        response.Message = "Default fallback VAST generated.";
                    }
                    else
                    {
                        response.IsSuccess = false;
                        response.StatusCode = 400;
                        response.Message = "No campaign VAST and fallback also failed.";
                    }
                    await SaveVastLogAsync(
                        clientIp, mountPoint, serverId, 0,
                        true, defaultSuccess, response.Message,
                        xmlContent, cancellationToken);

                    return response;
                }

                response.IsSuccess = true;
                response.StatusCode = 200;
                response.Message = "Campaigns processed successfully.";
                return response;
            }
            catch (Exception ex)
            {
                response.Message = $"Unhandled Exception: {ex.Message}";
                await SaveVastLogAsync(
                           clientIp, mountPoint, 0, 0,
                           false, false, $"Error: {ex.Message}",
                           null, cancellationToken);
                return response;
            }
        }

        private async Task<(bool IsSuccess, string? XmlContent)> GenerateAndSaveVastAsync(
        string hostedUrl,
        int campaignId,
        decimal lat,
        decimal lon,
        string vastVersion,
        string vastPath,
        string vastFilePath,
        string sftpHost,
        string sftpUsername,
        string sftpPassword,
        string sftpRemotePath,
        CancellationToken cancellationToken)
        {
            var result = await GenerateVastXmlAsync(hostedUrl, campaignId, lat, lon, vastVersion, true, vastPath, cancellationToken);

            if (!result.IsSuccess || string.IsNullOrEmpty(result.XmlContent))
                return (false, null);

            // Save XML locally
            await File.WriteAllTextAsync(vastFilePath, result.XmlContent, cancellationToken);

            // Extract media URLs
            var vastXml = XDocument.Parse(result.XmlContent);
            var mediaUrls = vastXml.Descendants()
                .Where(e => e.Name.LocalName == "MediaFile")
                .Select(e => e.Value.Trim())
                .Where(u => !string.IsNullOrWhiteSpace(u))
                .Distinct();

            // Upload files
            await UploadFilesToSftpAsync(mediaUrls, sftpHost, sftpUsername, sftpPassword, sftpRemotePath, cancellationToken);

            return (true, result.XmlContent);
        }

        private async Task UploadFilesToSftpAsync(
        IEnumerable<string> mediaUrls,
        string sftpHost,
        string sftpUsername,
        string sftpPassword,
        string remotePath,
        CancellationToken cancellationToken)
        {
            using var client = new SftpClient(sftpHost, 22, sftpUsername, sftpPassword);
            client.Connect();

            using var httpClient = new HttpClient();

            var uploadTasks = mediaUrls.Select(async url =>
            {
                try
                {
                    EnsureRemoteDirectoryExists(client, remotePath);
                    //var files = client.ListDirectory("/opt/vastads/152.58.154.92/");
                    string fileName = Path.GetFileName(new Uri(url).LocalPath);
                    string sftpPath = $"{remotePath.TrimEnd('/')}/{fileName}";

                    // Skip if file already exists
                    if (client.Exists(sftpPath))
                    {
                        Console.WriteLine($"[SFTP Skip] {fileName} already exists.");
                        return;
                    }

                    byte[] mediaBytes = await httpClient.GetByteArrayAsync(url, cancellationToken);
                    using var ms = new MemoryStream(mediaBytes);

                    client.UploadFile(ms, sftpPath);
                    Console.WriteLine($"[SFTP Upload Success] {fileName}");
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[SFTP Upload Error - {url}] {ex.Message}");
                }
            });

            await Task.WhenAll(uploadTasks);
            client.Disconnect();
        }
        private void EnsureRemoteDirectoryExists(SftpClient client, string path)
        {
            var parts = path.Trim('/').Split('/');
            string current = "";

            foreach (var part in parts)
            {
                current += "/" + part;
                if (!client.Exists(current))
                {
                    client.CreateDirectory(current);
                    Console.WriteLine($"[SFTP] Created directory: {current}");
                }
            }
        }
        private async Task<(string Latitude, string Longitude)?> GetLocationFromIpAsync(string ip, CancellationToken cancellationToken)
        {
            using var httpClient = new HttpClient();
            try
            {
                var response = await httpClient.GetAsync($"https://ipinfo.io/{ip}/json", cancellationToken);
                if (!response.IsSuccessStatusCode) return null;

                var json = await response.Content.ReadAsStringAsync(cancellationToken);
                using var doc = JsonDocument.Parse(json);

                if (doc.RootElement.TryGetProperty("loc", out var locElement))
                {
                    var locParts = locElement.GetString()?.Split(',');
                    if (locParts?.Length == 2)
                        return (locParts[0], locParts[1]);
                }
            }
            catch(Exception ex)
            {
                // Log error if needed
            }

            return null;
        }

        public async Task<VastBatchResponse1> GenerateVastByMountNoFtpAsync(
        string mountPoint,
        string clientIp,
        string vastVersion,
        bool isDefault,
        string hostedUrl,
        string vastPath,
        CancellationToken cancellationToken)
        {
            var response = new VastBatchResponse1
            {
                StatusCode = 400,
                IsSuccess = false,
                Message = "VAST generation failed for all campaigns."
            };

            string mobileApi = hostedUrl.ToLower() switch
            {
                string h when h.Contains("localhost") || h.Contains("127.0.0.1") => "https://trukastapps.augursapps.com/",
                string h when h.Contains("trukaststreams.augursapps.com") => "https://trukastapps.augursapps.com/",
                string h when h.Contains("pro.streamkast.co") => "https://api.trucastserver.com/",
                _ => "https://trukastapps.augursapps.com/"
            };

            try
            {

                //response.MediaUrls = new List<string>
                //{
                //    "https://d2qohgpffhaffh.cloudfront.net/Ads/AD-caribbean-15.mp3",
                //    "https://d2qohgpffhaffh.cloudfront.net/Ads/AD-carracing-15.mp3",
                //    "https://d2qohgpffhaffh.cloudfront.net/Ads/AD-music-15.mp3"
                //};
                using var httpClient = new HttpClient();
                var stationResponse = await httpClient.PostAsync(
                    mobileApi + "api/OpenAccess/GetChannelDetailsWeb",
                    new StringContent(""), cancellationToken);

                if (!stationResponse.IsSuccessStatusCode)
                {
                    response.Message = "Station API call failed.";
                    await SaveVastLogAsync(
                        clientIp, mountPoint, 0, 0,
                        false, false, response.Message,
                        null, cancellationToken);
                    return response;
                }

                var stationJson = await stationResponse.Content.ReadAsStringAsync(cancellationToken);
                using var stationDoc = JsonDocument.Parse(stationJson);

                if (!stationDoc.RootElement.TryGetProperty("Entity", out var stationArray))
                {
                    response.Message = "Station entity missing in API response.";
                    await SaveVastLogAsync(
                        clientIp, mountPoint, 0, 0,
                        false, false, response.Message,
                        null, cancellationToken);
                    return response;
                }

                var station = stationArray.EnumerateArray()
                    .FirstOrDefault(s => s.TryGetProperty("ChannelName", out var mp)
                        && mp.GetString()?.Equals(mountPoint, StringComparison.OrdinalIgnoreCase) == true);

                if (station.ValueKind != JsonValueKind.Object)
                {
                    response.Message = "Mount point not found.";
                    await SaveVastLogAsync(
                        clientIp, mountPoint, 0, 0,
                        false, false, response.Message,
                        null, cancellationToken);
                    return response;
                }

                int serverId = station.GetProperty("ID").GetInt32();

                // Geo lookup
                var location = await GetLocationFromIpAsync(clientIp, cancellationToken);
                if (location == null ||
                    !decimal.TryParse(location.Value.Latitude, out decimal lat) ||
                    !decimal.TryParse(location.Value.Longitude, out decimal lon))
                {
                    response.Message = "Could not resolve IP to location.";
                    await SaveVastLogAsync(
                            clientIp, mountPoint, 0, 0,
                            false, false, response.Message,
                            null, cancellationToken);
                    return response;
                }

                //var now = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, TimeZoneInfo.Local);
                //int currentHour = now.Hour;
                //DateTime today = now.Date;

                var tz = await _geoLocatorService.GetTimeZoneFromLocationAsync((double)lat, (double)lon, cancellationToken);
                var clientNow = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, tz);
                int currentHour = clientNow.Hour;
                DateTime today = clientNow.Date;
                _logger.LogInformation("Client currentHour = {CurrentHour}, clientNow = {ClientNow}, today = {Today}", currentHour, clientNow, today);


                // Step 1: fetch campaigns + spots for today
                var campaignSpots = await (
                    from c in _context.Campaign
                    where c.StationId == serverId && c.IsActive
                    join s in _context.Spots on c.Id equals s.CampaignId
                    join se in _context.SpotEvents on s.Id equals se.SpotId
                    where se.EventDate == today
                    select new { Campaign = c, se.TimeSlot }
                ).ToListAsync(cancellationToken);

                // Step 2: filter by current hour
                var validCampaigns = campaignSpots
                    .Where(x => TimeSpan.TryParse(x.TimeSlot, out var t) && t.Hours == currentHour)
                    .Select(x => x.Campaign)
                    .Distinct()
                    .ToList();

                bool anySuccess = false;

                foreach (var campaign in validCampaigns)
                {
                    var item = new CampaignVastResult { CampaignId = campaign.Id };
                    var result = await GenerateVastXmlAsync(
                            hostedUrl, campaign.Id, lat, lon, vastVersion, isDefault, vastPath, cancellationToken);
                    try
                    {
                        if (result.IsSuccess && !string.IsNullOrEmpty(result.XmlContent))
                        {
                            // Save XML as file
                            string basePath = Path.Combine("wwwroot", clientIp);
                            Directory.CreateDirectory(basePath);

                            string fileName = $"Vast_{DateTime.Now:yyyyMMdd_HHmmss}.xml";
                            string vastFilePath = Path.Combine(basePath, fileName);

                            await File.WriteAllTextAsync(vastFilePath, result.XmlContent, cancellationToken);

                            // Extract media URLs from XML
                            var mediaUrls = ExtractMediaUrls(result.XmlContent);
                            response.MediaUrls.AddRange(mediaUrls);

                            // Update response
                            //response.Xml_Text = result.XmlContent;
                            item.IsSuccess = true;
                            item.StatusCode = 200;
                            item.Message = "VAST Generated Successfully";
                            anySuccess = true;
                        }
                        else
                        {
                            item.IsSuccess = false;
                            item.StatusCode = 201;
                            item.Message = result.Message ?? "VAST not found";
                        }
                    }
                    catch (Exception ex)
                    {
                        item.IsSuccess = false;
                        item.StatusCode = 500;
                        item.Message = $"Exception: {ex.Message}";
                    }

                    await SaveVastLogAsync(
                        clientIp, mountPoint, serverId, item.CampaignId,
                        isDefault, item.IsSuccess, item.Message,
                        result.XmlContent, cancellationToken);
                }

                // Fallback if no campaign succeeded
                if (!anySuccess)
                {
                    var fallback = await GenerateVastXmlAsync(
                        hostedUrl, 0, lat, lon, vastVersion, true, vastPath, cancellationToken);

                    if (fallback.IsSuccess && !string.IsNullOrEmpty(fallback.XmlContent))
                    {
                        string basePath = Path.Combine("wwwroot", clientIp);
                        Directory.CreateDirectory(basePath);

                        string fallbackFileName = $"Default_Vast_{DateTime.Now:yyyyMMdd_HHmmss}.xml";
                        string fallbackFile = Path.Combine(basePath, fallbackFileName);

                        await File.WriteAllTextAsync(fallbackFile, fallback.XmlContent, cancellationToken);

                        // Extract media URLs from fallback XML
                        response.MediaUrls.AddRange(ExtractMediaUrls(fallback.XmlContent));

                        response.IsSuccess = true;
                        response.StatusCode = 200;
                        response.Message = "Default VAST Generated Successfully.";
                        //response.Xml_Text = fallback.XmlContent;
                        
                    }
                    else
                    {
                        response.IsSuccess = false;
                        response.StatusCode = 400;
                        response.Message = "No campaign VAST and fallback also failed.";
                    }
                    await SaveVastLogAsync(
                            clientIp, mountPoint, serverId, 0,
                            true, fallback.IsSuccess, response.Message,
                            fallback.XmlContent, cancellationToken);
                    return response;
                }

                response.IsSuccess = true;
                response.StatusCode = 200;
                response.Message = "Campaigns processed successfully.";


                return response;
            }
            catch (Exception ex)
            {
                response.Message = $"Unhandled Exception: {ex.Message}";
                await SaveVastLogAsync(
                            clientIp, mountPoint, 0, 0,
                            false, false, $"Error: {ex.Message}",
                            null, cancellationToken);
                return response;
            }
        }

        private List<string> ExtractMediaUrls(string xmlContent)
        {
            var urls = new List<string>();
            try
            {
                var doc = XDocument.Parse(xmlContent);

                // Handle VAST namespace
                XNamespace ns = "http://www.iab.com/VAST";

                urls = doc.Descendants(ns + "MediaFile")
                          .Concat(doc.Descendants("MediaFile")) // fallback if no ns
                          .Select(x => x.Value?.Trim())
                          .Where(u => !string.IsNullOrEmpty(u))
                          .Distinct()
                          .ToList();

            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error extracting media URLs");
            }
            return urls;
        }

        private async Task SaveVastLogAsync(
        string clientIp,
        string mountPoint,
        int? stationId,
        int? campaignId,
        bool isDefault,
        bool isSuccess,
        string? message,
        string? xmlContent,
        CancellationToken cancellationToken)
        {
            var log = new VastGenerationLog
            {
                ClientIp = clientIp,
                MountPoint = mountPoint,
                StationId = stationId,
                CampaignId = campaignId,
                IsDefault = isDefault,
                IsSuccess = isSuccess,
                Message = message,
                XmlContent = xmlContent,
            };

            _context.VastGenerationLog.Add(log);
            await _context.SaveChangesAsync();
        }
        public async Task<VastBatchResponse2> GenerateVastByMountNoFtpLiteAsync(
        string mountPoint,
        string clientIp,
        string vastVersion,
        string hostedUrl,
        string vastPath,
        CancellationToken cancellationToken)
        {
            var response = new VastBatchResponse2
            {
                StatusCode = 404,
                IsSuccess = false,
                Message = "No valid campaigns found."
            };

            string mobileApi = hostedUrl.ToLower() switch
            {
                string h when h.Contains("localhost") || h.Contains("127.0.0.1") => "https://api.trucastserver.com/",
                string h when h.Contains("trukaststreams.augursapps.com") => "https://trukastapps.augursapps.com/",
                string h when h.Contains("pro.streamkast.co") => "https://api.trucastserver.com/",
                _ => "https://trukastapps.augursapps.com/"
            };

            int serverId = 0;

            try
            {
                using var httpClient = new HttpClient();
                var stationResponse = await httpClient.PostAsync(
                    mobileApi + "api/OpenAccess/GetChannelDetailsWeb",
                    new StringContent(""), cancellationToken);

                if (!stationResponse.IsSuccessStatusCode)
                {
                    response.Message = "Station API call failed.";
                    await SaveVastLogAsync(clientIp, mountPoint, serverId, 0, false, false, response.Message, null, cancellationToken);
                    return response;
                }

                var stationJson = await stationResponse.Content.ReadAsStringAsync(cancellationToken);
                using var stationDoc = JsonDocument.Parse(stationJson);

                if (!stationDoc.RootElement.TryGetProperty("Entity", out var stationArray))
                {
                    response.Message = "Station entity missing in API response.";
                    await SaveVastLogAsync(clientIp, mountPoint, serverId, 0, false, false, response.Message, null, cancellationToken);
                    return response;
                }

                var station = stationArray.EnumerateArray()
                .FirstOrDefault(s =>
                    (s.TryGetProperty("ChannelName", out var channelName) &&
                     channelName.GetString()?.Equals(mountPoint, StringComparison.OrdinalIgnoreCase) == true)
                    ||
                    (s.TryGetProperty("MountPoint", out var mountProp) &&
                     mountProp.GetString()?.Equals(mountPoint, StringComparison.OrdinalIgnoreCase) == true)
                );


                if (station.ValueKind != JsonValueKind.Object)
                {
                    response.Message = "Mount point not found.";
                    await SaveVastLogAsync(clientIp, mountPoint, serverId, 0, false, false, response.Message, null, cancellationToken);
                    return response;
                }

                serverId = station.GetProperty("ID").GetInt32();

                // Geo lookup
                var location = await GetLocationFromIpAsync(clientIp, cancellationToken);
                if (location == null ||
                    !decimal.TryParse(location.Value.Latitude, out decimal lat) ||
                    !decimal.TryParse(location.Value.Longitude, out decimal lon))
                {
                    response.Message = "Could not resolve IP to location.";
                    await SaveVastLogAsync(clientIp, mountPoint, serverId, 0, false, false, response.Message, null, cancellationToken);
                    return response;
                }

                var tz = await _geoLocatorService.GetTimeZoneFromLocationAsync((double)lat, (double)lon, cancellationToken);
                var clientNow = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, tz);
                int currentHour = clientNow.Hour;
                DateTime today = clientNow.Date;

                // Step 1: fetch campaigns + spots for today
                var campaignSpots = await (
                    from c in _context.Campaign
                    where c.StationId == serverId && c.IsActive
                    join s in _context.Spots on c.Id equals s.CampaignId
                    join se in _context.SpotEvents on s.Id equals se.SpotId
                    where se.EventDate == today
                    select new { Campaign = c, se.TimeSlot }
                ).ToListAsync(cancellationToken);

                // Step 2: filter by current hour
                var validCampaigns = campaignSpots
                    .Where(x => TimeSpan.TryParse(x.TimeSlot, out var t) && t.Hours == currentHour)
                    .Select(x => x.Campaign)
                    .Distinct()
                    .ToList();

                if (!validCampaigns.Any())
                {
                    response.Message = "No campaign ads scheduled.";
                    response.StatusCode = 404;
                    response.IsSuccess = false;

                    await SaveVastLogAsync(clientIp, mountPoint, serverId, 0, false, false, response.Message, null, cancellationToken);
                    return response;
                }

                // Step 3: generate VAST for campaigns
                foreach (var campaign in validCampaigns)
                {
                    //var result = await GenerateVastXmlAsync(
                    //    hostedUrl, campaign.Id, lat, lon, vastVersion, false, vastPath, cancellationToken);
                    var result = await GenerateVastXmlAsync(hostedUrl, campaign.Id, lat, lon, vastVersion, false, vastPath, cancellationToken, clientIp);


                    if (result.IsSuccess && !string.IsNullOrEmpty(result.XmlContent))
                    {
                        response.text = result.XmlContent;
                        response.MediaUrls.AddRange(ExtractMediaUrls(result.XmlContent));
                        response.IsSuccess = true;
                        response.StatusCode = 200;
                        response.Message = "VAST Generated Successfully.";

                        await SaveVastLogAsync(clientIp, mountPoint, serverId, campaign.Id, false, true, response.Message, result.XmlContent, cancellationToken);
                        return response; // return first success
                    }
                    else
                    {
                        await SaveVastLogAsync(clientIp, mountPoint, serverId, campaign.Id, false, false, result.Message ?? "VAST not found", result.XmlContent, cancellationToken);
                    }
                }

                response.Message = "No valid VAST found for campaigns.";
                response.StatusCode = 404;
                await SaveVastLogAsync(clientIp, mountPoint, serverId, 0, false, false, response.Message, null, cancellationToken);
                return response;
            }
            catch (Exception ex)
            {
                response.IsSuccess = false;
                response.StatusCode = 500;
                response.Message = $"Unhandled Exception: {ex.Message}";

                await SaveVastLogAsync(clientIp, mountPoint, serverId, 0, false, false, response.Message, null, cancellationToken);
                return response;
            }
        }


    }
}



