using System.Text.Json;
using System.Threading.Channels;
using Application.DTOs;
using Application.Enums;
using Application.Interface;
using Application.Wrappers;
using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace Persistence.SharedServices
{
    public class GeneralService : IGeneralService
    {
        private readonly HttpClient _httpClient;
        private readonly string _ipInfoApiToken;
        private readonly IAdServerDbContext _context;
        private readonly ItrukastappsServerDbContext _contextTrukast;
        public GeneralService(HttpClient httpClient, IConfiguration configuration, IAdServerDbContext context, ItrukastappsServerDbContext contextTrukast)
        {
            _httpClient = httpClient;
            _ipInfoApiToken = configuration["ExternalApis:IpInfoApiToken"];
            _context = context;
            _contextTrukast = contextTrukast;
        }
        public async Task<ResponseData> GetGeoLocationFromIpAsync(string ip, CancellationToken cancellationToken)
        {
            var response = new ResponseData();
            var geoLocation = new GeoLocationResponse();
            try
            {
                if (string.IsNullOrWhiteSpace(ip))
                {
                    response.StatusCode = 201;
                    response.Message = "IP address is required";
                    response.Entity = geoLocation;
                    return response;
                }

                //#region with api key solution

                //var apiUrl = $"https://ipinfo.io/{ip}/json?token={_ipInfoApiToken}";
                //var httpResponse = await _httpClient.GetAsync(apiUrl, cancellationToken);

                //if (httpResponse.IsSuccessStatusCode)
                //{
                //    var content = await httpResponse.Content.ReadAsStringAsync(cancellationToken);
                //    var jsonDoc = JsonDocument.Parse(content);

                //    geoLocation.Ip = ip;
                //    geoLocation.City = jsonDoc.RootElement.GetProperty("city").GetString() ?? "N/A";
                //    geoLocation.Region = jsonDoc.RootElement.GetProperty("region").GetString() ?? "N/A";
                //    geoLocation.Country = jsonDoc.RootElement.GetProperty("country").GetString() ?? "N/A";

                //    // Handle latitude/longitude (format: "lat,long")
                //    if (jsonDoc.RootElement.TryGetProperty("loc", out var locProp))
                //    {
                //        var locParts = locProp.GetString()?.Split(',');
                //        if (locParts?.Length == 2)
                //        {
                //            geoLocation.Latitude = locParts[0];
                //            geoLocation.Longitude = locParts[1];
                //        }
                //    }

                //    response.StatusCode = 200;
                //    response.Message = "Success";
                //}
                //else
                //{
                //    response.StatusCode = (int)httpResponse.StatusCode;
                //    response.Message = $"API Error: {httpResponse.ReasonPhrase}";
                //}

                //#endregion with api key solution

                #region without api key solution

                //var apiUrl1 = $"http://ip-api.com/json/{ip}";

                //var apiResponse = await _httpClient.GetAsync(apiUrl1, cancellationToken);

                //if (apiResponse.IsSuccessStatusCode)
                //{
                //    var jsonContent = await apiResponse.Content.ReadAsStringAsync(cancellationToken);
                //    var jsonDoc = JsonDocument.Parse(jsonContent);

                //    geoLocation.Ip = ip;
                //    geoLocation.City = jsonDoc.RootElement.GetProperty("city").GetString() ?? string.Empty;
                //    geoLocation.Region = jsonDoc.RootElement.GetProperty("regionName").GetString() ?? string.Empty;
                //    geoLocation.Country = jsonDoc.RootElement.GetProperty("country").GetString() ?? string.Empty;
                //    geoLocation.Latitude = jsonDoc.RootElement.GetProperty("lat").GetRawText();
                //    geoLocation.Longitude = jsonDoc.RootElement.GetProperty("lon").GetRawText();

                //    response.StatusCode = 200;
                //    response.Message = "Success";
                //}
                //else
                //{
                //    response.StatusCode = (int)apiResponse.StatusCode;
                //    response.Message = $"API error: {apiResponse.ReasonPhrase}";
                //}

                #endregion without api key solution
            }
            catch (Exception ex)
            {
                response.StatusCode = 500;
                response.Message = $"Error occurred: {ex.Message}";
            }
            response.Entity = geoLocation;
            return response;
        }
        public async Task<ResponseData> GetShowTypeAsync(CancellationToken cancellationToken)
        {
            var response = new ResponseData();
            response.StatusCode = 201;
            response.Message = "Show type not found";
            var getShowType = await _context.ShowType.Where(x=> x.IsActive).ToListAsync(cancellationToken);
            if (getShowType.Any())
            {
                response.StatusCode = 200;
                response.Message = "Show type found";
                response.Entity = getShowType;
            }
            return response;
        }
        public async Task<ResponseData> AddUpdateShowAsync(AddShowRequest request, CancellationToken cancellationToken)
        {
            var response = new ResponseData();
            response.StatusCode = 201;
            if (request.ShowId == 0)
            {
                response.Message = "This show already exists";
                var getShow = await _context.Shows.Where(x => x.ShowName == request.ShowName).FirstOrDefaultAsync(cancellationToken);
                if (getShow == null)
                {
                    var show = new Shows
                    {
                        ShowName = request.ShowName,
                        ShowTypeId = request.ShowType,
                        UserGroupId = request.ShowGroup,
                        PublisherId = request.Publisher,
                        StationId = request.Station,
                        ShowBanner = request.ImageUrl,
                        CreatedAt = DateTime.Now
                    };
                    await _context.Shows.AddAsync(show);
                    await _context.SaveChangesAsync();
                    response.StatusCode = 200;
                    response.Message = "Show added successfully";
                }
            }
            else
            {
                response.Message = "Show not found";
                var getShow = await _context.Shows.Where(x => x.Id == request.ShowId).FirstOrDefaultAsync(cancellationToken);
                if (getShow != null)
                {
                    response.Message = "Show name is already exists";
                    var checkShow = await _context.Shows.Where(x => x.ShowName == request.ShowName && x.Id != request.ShowId).FirstOrDefaultAsync(cancellationToken);
                    if(checkShow == null)
                    {
                        getShow.ShowName = request.ShowName;
                        getShow.ShowTypeId = request.ShowType;
                        getShow.UserGroupId = request.ShowGroup;
                        getShow.PublisherId = request.Publisher;
                        getShow.StationId = request.Station;
                        if(!string.IsNullOrEmpty(request.ImageUrl))
                            getShow.ShowBanner = request.ImageUrl;
                        getShow.UpdatedAt = DateTime.Now;
                        await _context.SaveChangesAsync();
                        response.StatusCode = 200;
                        response.Message = "Show updated successfully";
                    }
                }
            }
            return response;
        }
        public async Task<ResponseData> GetShowsListAsync(ShowFilterRequestModel request, string hostedUrl, CancellationToken cancellationToken)
        {
            var response = new ResponseData();
            response.StatusCode = 201;
            response.Message = "Show list not found";

            ShortingEnum sortBy = (ShortingEnum)(request.ShortBy ?? (int)ShortingEnum.Oldest);

            var query = _context.Shows
                .Where(x =>
                    (request.TypeId == null || x.ShowTypeId == request.TypeId) &&
                    (request.GroupId == null || x.UserGroupId == request.GroupId) &&
                    (request.PublisherId == null || x.PublisherId == request.PublisherId) &&
                    (request.SearchText == null || x.ShowName.Contains(request.SearchText))
                );

            query = sortBy switch
            {
                ShortingEnum.ASC => query.OrderBy(x => x.ShowName),
                ShortingEnum.DESC => query.OrderByDescending(x => x.ShowName),
                ShortingEnum.Latest => query.OrderByDescending(x => x.CreatedAt),
                ShortingEnum.Oldest => query.OrderBy(x => x.CreatedAt),
                _ => query
            };

            var getShows = await query
                .Select(x => new
                {
                    x.Id,
                    x.StationId,
                    x.ShowName,
                    ShowBanner = hostedUrl + x.ShowBanner
                })
                .ToListAsync(cancellationToken);

            if (getShows.Any())
            {
                response.StatusCode = 200;
                response.Message = "Show list found";
                response.Entity = getShows;
            }

            return response;
        }

        public async Task<ResponseData> GetShowByIdAsync(int ShowId, string hostedUrl, CancellationToken cancellationToken)
        {
            var response = new ResponseData();
            response.Message = "Show not found";
            response.StatusCode = 201;
            var getShow = await _context.Shows.Where(x => x.Id == ShowId).FirstOrDefaultAsync(cancellationToken);
            if(getShow != null)
            {
                response.StatusCode = 200;
                response.Message = "Show found";
                getShow.ShowBanner = hostedUrl + getShow.ShowBanner;
                response.Entity = getShow;
            }
            return response;
        }
        #region Rishi
        public async Task<ResponseData> AddEpisodeAsync(AddEpisodeRequest request, CancellationToken cancellationToken)
        {
            var response = new ResponseData();

            if (request.EpisodeId > 0)
            {
                var existingEpisode = await _context.Episodes
                    .FirstOrDefaultAsync(e => e.EpisodeId == request.EpisodeId, cancellationToken);

                if (existingEpisode == null)
                {
                    response.StatusCode = 404;
                    response.Message = "Episode not found for update.";
                    return response;
                }

                // Update only if new image provided
                if (!string.IsNullOrEmpty(request.ImagePath))
                {
                    existingEpisode.ImagePath = request.ImagePath;
                }

                existingEpisode.ShowId = request.ShowId;
                existingEpisode.FileName = request.FileName;
                existingEpisode.Title = request.Title;
                existingEpisode.Description = request.Description;
                existingEpisode.SeasonNumber = request.SeasonNumber;
                existingEpisode.EpisodeNumber = request.EpisodeNumber;
                existingEpisode.EpisodeTypeId = request.EpisodeTypeId;
                existingEpisode.ContentTypeId = request.ContentTypeId;
                existingEpisode.EpisodeLink = request.EpisodeLink;
                existingEpisode.IsDraft = request.IsDraft;
                existingEpisode.IsPublished = request.IsPublished;
                existingEpisode.IsScheduled = request.IsScheduled;
                existingEpisode.ScheduledDate = request.ScheduledDate;
                existingEpisode.UpdatedDate = DateTime.Now;

                _context.Episodes.Update(existingEpisode);
                await _context.SaveChangesAsync();
                EpisodeMediaLink episodeMediaLink = await _context.EpisodeMediaLink.FirstOrDefaultAsync(x => x.EpisodeId == existingEpisode.EpisodeId, cancellationToken);
                if (episodeMediaLink != null)
                {
                    episodeMediaLink.MediaId = request.MediaId;
                    _context.EpisodeMediaLink.Update(episodeMediaLink);
                    await _context.SaveChangesAsync();
                }
                else
                {
                    episodeMediaLink = new();
                    episodeMediaLink.EpisodeId = existingEpisode.EpisodeId;
                    episodeMediaLink.MediaId = request.MediaId;
                    await _context.EpisodeMediaLink.AddAsync(episodeMediaLink, cancellationToken);
                    await _context.SaveChangesAsync();
                }
                response.StatusCode = 200;
                response.Message = "Episode updated successfully";
            }
            else
            {
                // Check for duplicates before adding
                var existing = await _context.Episodes
                    .FirstOrDefaultAsync(e => e.ShowId == request.ShowId && e.FileName == request.FileName && e.Title == request.Title, cancellationToken);

                if (existing != null)
                {
                    response.StatusCode = 409;
                    response.Message = "Episode already exists for this show and title";
                    return response;
                }

                var newEpisode = new Episode
                {
                    ShowId = request.ShowId,
                    FileName = request.FileName,
                    Title = request.Title,
                    Description = request.Description,
                    SeasonNumber = request.SeasonNumber,
                    EpisodeNumber = request.EpisodeNumber,
                    EpisodeTypeId = request.EpisodeTypeId,
                    ContentTypeId = request.ContentTypeId,
                    EpisodeLink = request.EpisodeLink,
                    IsDraft = request.IsDraft,
                    IsPublished = request.IsPublished,
                    IsScheduled = request.IsScheduled,
                    ScheduledDate = request.ScheduledDate,
                    ImagePath = request.ImagePath,
                    CreatedDate = DateTime.Now
                };

                await _context.Episodes.AddAsync(newEpisode, cancellationToken);
                await _context.SaveChangesAsync();
                EpisodeMediaLink episodeMediaLink = new EpisodeMediaLink();
                episodeMediaLink.EpisodeId = newEpisode.EpisodeId;
                episodeMediaLink.MediaId = request.MediaId;
                await _context.EpisodeMediaLink.AddAsync(episodeMediaLink, cancellationToken);
                await _context.SaveChangesAsync();
                response.StatusCode = 200;
                response.Message = "Episode added successfully";
            }

            
           
            return response;
        }
        public async Task<ResponseData> GetEpisodesByShowIdAsync(int showId, string hostedUrl, CancellationToken cancellationToken)
        {
            try
            {
                var episodes = await _context.Episodes
                    .Where(e => e.ShowId == showId)
                    .Select(e => new
                    {
                        Id = e.EpisodeId,
                        Title = e.Title,
                        Number = e.EpisodeNumber,
                        Status = e.IsPublished ? "Published"
                                : e.IsScheduled ? "Future"
                                : "Draft",
                        Date = e.IsScheduled && e.ScheduledDate.HasValue
                            ? e.ScheduledDate.Value.ToString("MMMM d, yyyy")
                            : e.CreatedDate.ToString("MMMM d, yyyy"),
                    })
                    .ToListAsync(cancellationToken);

                return new ResponseData
                {
                    StatusCode = 200,
                    Message = "Episodes fetched successfully",
                    Entity = episodes
                };
            }
            catch (Exception ex)
            {
                return new ResponseData
                {
                    StatusCode = 500,
                    Message = ex.Message
                };
            }
        }
        public async Task<ResponseData> DeleteEpisodeAsync(int id, string hostedUrl, CancellationToken cancellationToken)
        {
            try
            {
                // Find the episode by ID
                var episode = await _context.Episodes.FindAsync(id);
                if (episode == null)
                {
                    return new ResponseData
                    {
                        StatusCode = 404,
                        Message = "Episode not found"
                    };
                }
                EpisodeMediaLink mediaLink = await _context.EpisodeMediaLink.FirstOrDefaultAsync(x => x.EpisodeId == episode.EpisodeId, cancellationToken);
                if(mediaLink != null)
                {
                    _context.EpisodeMediaLink.Remove(mediaLink);
                    await _context.SaveChangesAsync();
                }
                // Delete the episode
                _context.Episodes.Remove(episode);
                await _context.SaveChangesAsync();

                // Return a success response
                return new ResponseData
                {
                    StatusCode = 200,
                    Message = "Episode deleted successfully"
                };
            }
            catch (Exception ex)
            {
                // Handle errors
                return new ResponseData
                {
                    StatusCode = 500,
                    Message = ex.Message
                };
            }
        }
        public async Task<ResponseData> GetEpisodeByIdAsync(int EpisodeId, string hostedUrl, CancellationToken cancellationToken)
        {
            var response = new ResponseData();

            try
            {
                response.Message = "Episode not found";
                response.StatusCode = 201;

                var episode = await (
            from e in _context.Episodes
            where e.EpisodeId == EpisodeId
            select new EpisodeWithMediaDto
            {
                EpisodeId = e.EpisodeId,
                ShowId = e.ShowId,
                
                Title = e.Title,
                Description = e.Description,
                SeasonNumber = e.SeasonNumber,
                EpisodeNumber = e.EpisodeNumber,
                EpisodeTypeId = e.EpisodeTypeId,
                ContentTypeId = e.ContentTypeId,
                EpisodeLink = e.EpisodeLink,
                IsDraft = e.IsDraft,
                IsPublished = e.IsPublished,
                IsScheduled = e.IsScheduled,
                ScheduledDate = e.ScheduledDate,
                ImagePath = hostedUrl + e.ImagePath,
                CreatedDate = e.CreatedDate,
                UpdatedDate = e.UpdatedDate,

                MediaId = _context.EpisodeMediaLink
                    .Where(em => em.EpisodeId == e.EpisodeId)
                    .Select(em => em.MediaId)
                    .FirstOrDefault(), // Will be Guid.Empty if not found
                FileName = _context.EpisodeMediaLink
                    .Where(em => em.EpisodeId == e.EpisodeId).FirstOrDefault()!=null? e.FileName:""
                
            }
        ).FirstOrDefaultAsync(cancellationToken);

                if (episode != null)
                {
                    response.StatusCode = 200;
                    response.Message = "Episode found";
                    response.Entity = episode;
                }
            }
            catch (Exception ex)
            {
                response.StatusCode = 500;
                response.Message = $"An error occurred while retrieving the episode: {ex.Message}";
            }

            return response;
        }
        public async Task<ResponseData> GetMountPointsAll(CancellationToken cancellationToken)
        {
            try
            {
                var mounts = await _context.MountPoints
                    .Where(m => m.IsActive)
                    .ToListAsync(cancellationToken);

                return new ResponseData
                {
                    StatusCode = 200,
                    Message = "Success",
                    Entity = mounts
                };
            }
            catch (Exception ex)
            {
                return new ResponseData
                {
                    StatusCode = 500,
                    Message = $"Error: {ex.Message}"
                };
            }
        }

        public async Task<ResponseData> GetSoundExchangeData(
         DateTime startDate,
         DateTime endDate,
         string searchType,
         string searchValues,
         CancellationToken cancellationToken)
        {
            try
            {
                var values = searchValues?.Split(',').Select(v => v.Trim()).ToList() ?? new List<string>();
                // Ensure empty mountpoint still triggers query
                if (string.IsNullOrEmpty(searchValues))
                {
                    return new ResponseData
                    {
                        StatusCode = 200,
                        Message = "No records found",
                        Entity = new List<object>()
                    };
                }
                var query = _contextTrukast.StationMetadata
                    .Where(m =>
                        m.StartTime.HasValue &&
                        m.EndTime.HasValue &&
                        m.StartTime.Value >= startDate.Date &&
                        m.EndTime.Value < endDate.Date.AddDays(1));

                // If there are specific search values and not "All"
                if (values.Any() && !(values.Count == 1 && values[0].Equals("All", StringComparison.OrdinalIgnoreCase)))
                {
                    query = query.Where(m => values.Contains(m.MountPoint ?? ""));
                }
                else if (values.Count == 1 && string.IsNullOrEmpty(values[0]))
                {
                    // If the passed value is empty → return no records
                    return new ResponseData
                    {
                        StatusCode = 200,
                        Message = "No records found",
                        Entity = new List<object>()
                    };
                }

                var mounts = await query.ToListAsync(cancellationToken);

                if (!mounts.Any())
                {
                    return new ResponseData
                    {
                        StatusCode = 200,
                        Message = "No records found",
                        Entity = new List<object>()
                    };
                }

                var reportData = mounts.Select((m, index) => new
                {
                    srNo = index + 1,
                    mountPoint = m.MountPoint,
                    artist = ParseArtist(m.RawMeta),
                    track = ParseTrack(m.RawMeta),
                    startTime = m.StartTime?.ToString("yyyy-MM-dd HH:mm"),
                    endTime = m.EndTime?.ToString("yyyy-MM-dd HH:mm"),
                    listeners = m.Listeners ?? 0,
                    duration = m.DurationSeconds,
                    tlh = m.TLH ?? 0,
                    rawMeta = m.RawMeta
                }).ToList();

                return new ResponseData
                {
                    StatusCode = 200,
                    Message = "Success",
                    Entity = reportData
                };
            }
            catch (Exception ex)
            {
                return new ResponseData
                {
                    StatusCode = 500,
                    Message = $"Error: {ex.Message}"
                };
            }
        }

        private string ParseArtist(string rawMeta)
        {
            if (string.IsNullOrWhiteSpace(rawMeta)) return null;

            if (rawMeta.Contains(" - ") || rawMeta.Contains("-"))
            {
                var parts = rawMeta.Split(new[] { " - ", "-" }, StringSplitOptions.None);
                if (parts.Length >= 2)
                    return parts[0].Trim();
            }
            return null;
        }

        private string ParseTrack(string rawMeta)
        {
            if (string.IsNullOrWhiteSpace(rawMeta)) return "";

            if (rawMeta.Contains(" - ") || rawMeta.Contains("-"))
            {
                var parts = rawMeta.Split(new[] { " - ", "-" }, StringSplitOptions.None);
                if (parts.Length >= 2)
                    return parts[1].Trim();
            }
            return rawMeta.Replace("-", "").Trim();
        }

        public async Task<ResponseData> GetMountPointsLive(CancellationToken cancellationToken)
        {
            var baseUrl = "http://cast.streamkast.co:5000";
            var url = $"{baseUrl}/api/mountpoints";

            try
            {
                using var client = new HttpClient();
                var response = await client.GetAsync(url);

                if (!response.IsSuccessStatusCode)
                {
                    return new ResponseData
                    {
                        StatusCode = 201,
                        Message = "Not Found",
                        Entity = ""
                    };
                }

                var json = await response.Content.ReadAsStringAsync();

                var apiMounts = JsonSerializer.Deserialize<List<MountPointApiDto>>(json, new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true
                }) ?? new List<MountPointApiDto>();


                return new ResponseData
                {
                    StatusCode = 200,
                    Message = "Success",
                    Entity = apiMounts.Select(m => new MountPointModel
                    {
                        Cid = m.Cid,
                        Listeners = m.Listeners,
                        MountPoint = m.Mount,
                        Password = m.Password,
                        Port = m.Port?.ToString(),
                        ServerName = baseUrl
                    }).ToList()
                };
            }
            catch (Exception ex)
            {

                return new ResponseData
                {
                    StatusCode = 500,
                    Message = $"Error: {ex.Message}"
                };
            }
        }
		#endregion Rishi
		#region disha

		public async Task<ResponseData> AddStreamServerAsync(AddStreamServerRequest request, CancellationToken cancellationToken)
        {
            var response = new ResponseData();
            response.StatusCode = 201;
            response.Message = "Stream server already exist..";
            var getStreamServer = await _context.StreamServer.Where(x => x.ServerName == request.ServerName).FirstOrDefaultAsync(cancellationToken);
            if (getStreamServer == null)
            {
                var streamServer = new StreamServer
                {
                    ServerName = request.ServerName,
                    PortNumber = request.PortNumber,
                    IsActive = request.IsActive,
                    CreatedAt = DateTime.Now,

                };
                await _context.StreamServer.AddAsync(streamServer);
                await _context.SaveChangesAsync();
                response.StatusCode = 200;
                response.Message = "Stream server added successfully";
            }
            else
            {
                if(getStreamServer.IsActive == false && getStreamServer.IsDeleted == true)
                {
                    getStreamServer.IsActive = true;
                    getStreamServer.IsDeleted = false;
                    _context.StreamServer.Entry(getStreamServer).State = EntityState.Modified;
                    await _context.SaveChangesAsync();
                    response.StatusCode = 200;
                    response.Message = "Stream server added successfully";
                }
            }
            return response;
        }
        public async Task<ResponseData> GetStreamServerListAsync(CancellationToken cancellationToken)
        {
            var response = new ResponseData();
            response.StatusCode = 200;
            response.Message = "Stream server list not found";
            var getStreamServer = await _context.StreamServer.Where(x => x.IsDeleted == false && x.IsActive == true).ToListAsync(cancellationToken);
            if (getStreamServer.Any())
            {
                response.Message = "Stream server list found";
                response.Entity = getStreamServer;
            }
            return response;
        }
        public async Task<ResponseData> GetStreamServerByIdAsync(int StreamServerId, CancellationToken cancellationToken)
        {
            var response = new ResponseData();
            response.StatusCode = 201;
            response.Message = "Stream server not found";
            var getStreamServer = await _context.StreamServer.Where(x => x.Id == StreamServerId && x.IsDeleted == false).FirstOrDefaultAsync(cancellationToken);
            if (getStreamServer != null)
            {
                response.StatusCode = 200;
                response.Message = "Stream server found";
                response.Entity = getStreamServer;
            }
            return response;
        }
        public async Task<ResponseData> UpdateStreamServerAsync(UpdateStreamServerRequest request, CancellationToken cancellationToken)
        {
            var response = new ResponseData();
            response.StatusCode = 201;
            response.Message = "Stream server not found";
            var getStreamServer = await _context.StreamServer.Where(x => x.Id == request.Id).FirstOrDefaultAsync(cancellationToken);
            if (getStreamServer != null)
            {
                var checkStreamServer = await _context.StreamServer
                    .Where(x => x.ServerName == request.ServerName && x.Id != request.Id)
                    .FirstOrDefaultAsync(cancellationToken);

                if (checkStreamServer == null)
                {
                    getStreamServer.ServerName = request.ServerName;
                    getStreamServer.PortNumber = request.PortNumber;
                    getStreamServer.UpdatedAt = DateTime.Now;
                    await _context.SaveChangesAsync();

                    response.StatusCode = 200;
                    response.Message = "Stream server updated successfully";
                }
                else

                {
                    response.Message = "Stream server name already exists";
                }
            }

            return response;
        }
        public async Task<ResponseData> DeleteStreamServerAsync(int StreamServerId, CancellationToken cancellationToken)
        {
            var response = new ResponseData();
            response.StatusCode = 201;
            response.Message = "Stream server not found";
            var getStreamServer = await _context.StreamServer.Where(x => x.Id == StreamServerId).FirstOrDefaultAsync(cancellationToken);
            if (getStreamServer != null)
            {
                getStreamServer.IsActive = false;
                getStreamServer.IsDeleted = true;
                await _context.SaveChangesAsync();
                response.StatusCode = 200;
                response.Message = "Stream server deleted successfully";
            }
            return response;
        }
        public async Task<ResponseData> AddAudioFileAsync(AddAudioFileRequest request, string folderPath, CancellationToken cancellationToken)
        {
            ResponseData responseData = new()
            {
                StatusCode = 201,
                Message = "Something went wrong!"
            };
            var file = request.Audio;

            if (file == null || file.Length == 0)
            {
                responseData.Message = "Invalid file.";
                return responseData;
            }

            var extension = Path.GetExtension(file.FileName).ToLower();
            if (extension != ".mp3" && extension != ".mp4")
            {
                responseData.Message = "Only .mp3 or .mp4 files are allowed.";
                return responseData;
            }

            string uniqueFileName = $"{Guid.NewGuid()}{extension}";
            string filePath = Path.Combine(folderPath, uniqueFileName);

            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(stream, cancellationToken);
            }
            double fileSizeInMB = Math.Round(file.Length / (1024.0 * 1024.0), 2);

            // Add record to the database
            var audioFile = new AudioFiles
            {
                AudioName = file.FileName,
                Size = fileSizeInMB.ToString(),
                AudioUrl = "/AudioFiles/" + uniqueFileName,
                Duration = request.Duration,
                Type = "public",
                CreatedAt = DateTime.UtcNow
            };
            await _context.AudioFiles.AddAsync(audioFile);
            int result = await _context.SaveChangesAsync();

            if (result > 0)
            {
                responseData.Entity = audioFile;
                responseData.StatusCode = 200;
                responseData.Message = "File uploaded successfully.";
            }
            else
            {
                responseData.Message = "Failed to save the file to the database.";
            }
            return responseData;
        }

        public async Task<ResponseData> GetAudioFileAsync(CancellationToken cancellationToken)
        {
            ResponseData responseData = new()
            {
                StatusCode = 200,
                Message = "No record found"
            };
            var AudioList = await _context.AudioFiles.ToListAsync();
            if (AudioList.Count > 0)
            {
                responseData.Message = "List found successfully";
                responseData.Entity = AudioList;
            }
            return responseData;
        }

        public async Task<ResponseData> DeleteAudioFileAsync(List<Guid> id, CancellationToken cancellationToken)
        {
            ResponseData responseData = new()
            {
                StatusCode = 201,
                Message = "File not found"
            };

            var files = await _context.AudioFiles
                .Where(f => id.Contains(f.Id))
                .ToListAsync();
            if (files == null || files.Count == 0)
            {
                responseData.Message = "No files found for deletion.";
                return responseData;
            }

            foreach (var file in files)
            {
                var audioUrl = file.AudioUrl.TrimStart('/');
                var filePath = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", audioUrl);

                Console.WriteLine("Full path: " + filePath);

                if (System.IO.File.Exists(filePath))
                {
                    System.IO.File.Delete(filePath);
                }
                List<EpisodeMediaLink> mediaLink = await _context.EpisodeMediaLink.Where(x => x.MediaId == file.Id).ToListAsync();
                if (mediaLink != null && mediaLink.Count > 0)
                {
                    foreach (var item in mediaLink)
                    {
                        _context.EpisodeMediaLink.Remove(item);
                        await _context.SaveChangesAsync();
                    }
                    
                }
                _context.AudioFiles.Remove(file);
            }
            var result = await _context.SaveChangesAsync();

            if (result > 0)
            {
                responseData.StatusCode = 200;
                responseData.Message = "Files deleted successfully.";
            }

            return responseData;
        }

        public async Task<ResponseData> GetShowListByStationsAsync(int stationId, CancellationToken cancellationToken)
        {
            ResponseData responseData = new()
            {
                StatusCode = 200,
                Message = "No record found"
            };
            var ShowList = await _context.Shows.Where(x => x.StationId == stationId).ToListAsync();
            if (ShowList.Count > 0)
            {
                responseData.Message = "List found successfully";
                responseData.Entity = ShowList;
            }
            return responseData;
        }
        public async Task<ResponseData> AddScheduleShowAsync(AddScheduleShowRequest request, CancellationToken cancellationToken)
        {
            ResponseData responseData = new ResponseData();
            responseData.Message = "Something went wrong!";
            responseData.StatusCode = 201;
            try
            {
              
                bool isOverlapping = await _context.ScheduleShow.AnyAsync(s =>
          s.StationId == request.ChannelId &&
          s.ScheduleDayId == request.ScheduleDay &&
          ((request.StartTime >= s.StartTime && request.StartTime < s.EndTime) ||
           (request.EndTime > s.StartTime && request.EndTime <= s.EndTime) ||
           (request.StartTime <= s.StartTime && request.EndTime >= s.EndTime)));

                if (isOverlapping)
                {
                    responseData.Message = "Schedule conflicts with an existing entry.";
                    return responseData;
                   
                }
                var Showcolor = await _context.ScheduleShow.Where(x => x.ShowId == request.ShowId && x.StationId == request.ChannelId && x.ScheduleDayId == request.ScheduleDay).Select(x=>x.ScheduleColour).FirstOrDefaultAsync();
                if (Showcolor!=null && Showcolor != request.ScheduleColor)
                {
                    responseData.Message = "Schedule color already assigned.";
                    responseData.Entity = Showcolor;
                    return responseData;
                }
                ScheduleShow scheduler = new()
                {
                    ShowId = request.ShowId,
                    StationId = request.ChannelId,
                    StartTime = request.StartTime,
                    EndTime = request.EndTime,
                    ScheduleDayId = request.ScheduleDay,
                    ScheduleDayName = request.ScheduleDayName,
                    ScheduleColour = request.ScheduleColor
                };
                _context.ScheduleShow.Add(scheduler);
                var result = await _context.SaveChangesAsync();
               if(result > 0)
                {
                    responseData.StatusCode = 200;
                    responseData.Message = "Schedule added successfully";
                }
               return responseData;
            }
            catch (Exception ex)
            {
               responseData.Message = ex.Message;
                responseData.StatusCode = 500;
                return responseData;
            }
        }
        public async Task<ResponseData> GetScheduleShowByStationsAsync(int id,CancellationToken cancellationToken)
        {
            ResponseData responseData = new()
            {
                StatusCode = 200,
                Message = "No record found"
            };
            var ShowList = await _context.ScheduleShow.Where(x=>x.StationId==id).ToListAsync();
            if (ShowList.Count()>0)
            {
                var formattedSchedule = ShowList.Select(s => new
                {   s.Id,
                    s.ShowId,
                    ShowName = _context.Shows.FirstOrDefault(x => x.Id == s.ShowId)?.ShowName,
                    s.StationId,
                    s.StartTime,
                    s.EndTime,
                    s.ScheduleDayId,
                    s.ScheduleDayName,
                    s.ScheduleColour
                }).ToList();
                responseData.Message = "List found successfully";
                responseData.Entity = formattedSchedule;
            }
            return responseData;
        }
        public async Task<ResponseData> DeleteScheduleShowAsync(int id, CancellationToken cancellationToken)
        {
            ResponseData responseData = new()
            {
                StatusCode = 201,
                Message = "No record found"
            };
            var ShowList = await _context.ScheduleShow.Where(x => x.Id == id).FirstOrDefaultAsync();
            if (ShowList != null)
            {
                _context.ScheduleShow.Remove(ShowList);
                await _context.SaveChangesAsync();
                responseData.StatusCode = 200;
                responseData.Message = "Schedule deleted successfully";
            }
            return responseData;
        }

        public async Task<ResponseData> UpdateScheduleShowAsync(UpdateScheduleShowRequest request, CancellationToken cancellationToken)
        {
            ResponseData responseData = new ResponseData();
            responseData.Message = "Something went wrong!";
            responseData.StatusCode = 201;
            if (request == null)
            {
                responseData.StatusCode = 400;
                responseData.Message = "No record received";
                return responseData;
            }
            else
            {
                try
                {

                    bool isOverlapping = await _context.ScheduleShow.AnyAsync(s =>s.Id != request.Id &&
              s.StationId == request.ChannelId  &&
              s.ScheduleDayId == request.ScheduleDay &&
              ((request.StartTime >= s.StartTime && request.StartTime < s.EndTime) ||
               (request.EndTime > s.StartTime && request.EndTime <= s.EndTime) ||
               (request.StartTime <= s.StartTime && request.EndTime >= s.EndTime)));

                    if (isOverlapping)
                    {
                        responseData.Message = "Schedule conflicts with an existing entry.";
                        return responseData;

                    }
                   
                    var existingSchedule = await _context.ScheduleShow.Where(x => x.Id == request.Id).FirstOrDefaultAsync();
                    if (existingSchedule == null)
                    {
                        responseData.Message = "Schedule not found";
                        return responseData;
                    }
                    else
                    {
                        var Showcolor = await _context.ScheduleShow.Where(x => x.ShowId == request.ShowId && x.StationId == request.ChannelId && x.ScheduleDayId == request.ScheduleDay).Select(x => x.ScheduleColour).ToListAsync();
                        if (Showcolor != null && Showcolor.Count>1 && Showcolor[0] != request.ScheduleColor)
                        {
                            responseData.Message = "Schedule color already assigned.";
                            responseData.Entity = Showcolor.FirstOrDefault();
                            return responseData;
                        }
                        else
                        {
                            existingSchedule.ShowId = request.ShowId;
                            existingSchedule.StationId = request.ChannelId;
                            existingSchedule.StartTime = request.StartTime;
                            existingSchedule.EndTime = request.EndTime;
                            existingSchedule.ScheduleDayId = request.ScheduleDay;
                            existingSchedule.ScheduleDayName = request.ScheduleDayName;
                            existingSchedule.ScheduleColour = request.ScheduleColor;
                            _context.ScheduleShow.Update(existingSchedule);
                            var result = await _context.SaveChangesAsync();
                            if (result > 0)
                            {
                                responseData.StatusCode = 200;
                                responseData.Message = "Schedule Updated successfully";
                            }
                        }
                          
                    }
                        
                  
                    return responseData;
                }
                catch (Exception ex)
                {
                    responseData.Message = ex.Message;
                    responseData.StatusCode = 500;
                    return responseData;
                }
            }
               
        }
        public async Task<ResponseData> GetScheduleShowColorAsync(int showId, int channelId, int scheduleDay, CancellationToken cancellationToken)
        {
            ResponseData responseData = new()
            {
                StatusCode = 200,
                Message = "No record found"
            };
            var ShowList = await _context.ScheduleShow.Where(x => x.ShowId == showId && x.StationId == channelId && x.ScheduleDayId == scheduleDay).FirstOrDefaultAsync();
            if (ShowList != null)
            {
                responseData.Message = "List found successfully";
                responseData.Entity = ShowList.ScheduleColour;
            }
            return responseData;
        }
        #endregion disha
    }
}