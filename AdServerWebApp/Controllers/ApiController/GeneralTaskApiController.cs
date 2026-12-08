using System.Text;
using System.Text.Json;
using AdServerWebApp.Model;
using Application.DTOs;
using Application.Interface;
using Application.Wrappers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;

namespace AdServerWebApp.Controllers.ApiController
{
    [Authorize(Policy = "OnlyAdminRoles")]
    [Route("api/[controller]")]
    [ApiController]
    public class GeneralTaskApiController : ControllerBase
    {
        public readonly IRoleService _roleService;
        public readonly IUserService _userService;
        public readonly IGeneralService _generalService;
        private readonly HttpClient _httpClient;
        private readonly IWebHostEnvironment _webHostEnvironment;
        public GeneralTaskApiController(IRoleService roleService, IUserService userService, IGeneralService generalService, IWebHostEnvironment webHostEnvironment, HttpClient httpClient)
        {
            _roleService = roleService;
            _userService = userService;
            _generalService = generalService;
            _webHostEnvironment = webHostEnvironment;
            _httpClient = httpClient;
        }
        [HttpGet("GetRoles")]
        public async Task<IActionResult> GetRoles(int flag,CancellationToken cancellationToken)
        {
            try
            {
                var result = await _roleService.GetRolesAsync(flag,cancellationToken);
                return StatusCode(result.StatusCode, result);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpGet("GetUserSettingsList")]
        public async Task<IActionResult> GetUserSettingsList(string? RoleType, CancellationToken cancellationToken)
        {
            try
            {
                var userName = User.Identity.Name; // Get current username from context
                var response = await _userService.GetUserSettingsListAsync(userName , cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpGet("GetShowType")]
        public async Task<IActionResult> GetShowType(CancellationToken cancellationToken)
        {
            try
            {
                var response = await _generalService.GetShowTypeAsync(cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpPost("AddUpdateShow")]
        public async Task<IActionResult> AddUpdateShow([FromForm] AddShowModel request, CancellationToken cancellationToken)
        {
            try
            {
                string fileName = string.Empty;
                if (request.BannerImage != null)
                    fileName = Guid.NewGuid().ToString() + "_" + request.BannerImage.FileName;
                else if(request.ShowId == 0)
                    fileName = "Default_banner_image.jfif";

                string filePath = string.IsNullOrEmpty(fileName) ? string.Empty : $"/Shows Banner/{fileName}";
                
                var requestModel = new AddShowRequest
                {
                    ShowId = request.ShowId,
                    ShowName = request.ShowName,
                    ShowType = request.ShowType,
                    ShowGroup = request.ShowGroup,
                    Publisher = request.Publisher,
                    Station = request.Station,
                    ImageUrl = filePath
                };
                var response = await _generalService.AddUpdateShowAsync(requestModel, cancellationToken);
                if(response.StatusCode == 200 && request.BannerImage != null)
                {
                    string wwwRootPath = _webHostEnvironment.WebRootPath;
                    string folderPath = Path.Combine(wwwRootPath, "Shows Banner");
                    if (!Directory.Exists(folderPath))
                    {
                        Directory.CreateDirectory(folderPath);
                    }

                    filePath = Path.Combine(folderPath, fileName);
                    using (var fileStream = new FileStream(filePath, FileMode.Create))
                    {
                        await request.BannerImage.CopyToAsync(fileStream);
                    }
                }
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpPost("GetShowsList")]
        public async Task<IActionResult> GetShowsList([FromForm] ShowFilterRequestModel request,CancellationToken cancellationToken)
        {
            try
            {
                string scheme = HttpContext.Request.Scheme;
                string host = HttpContext.Request.Host.Value;
                string hostedUrl = $"{scheme}://{host}";

                var response = await _generalService.GetShowsListAsync(request, hostedUrl, cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpGet("GetShowById")]
        public async Task<IActionResult> GetShowById([FromQuery] int ShowId, CancellationToken cancellationToken)
        {
            try
            {
                string scheme = HttpContext.Request.Scheme;
                string host = HttpContext.Request.Host.Value;
                string hostedUrl = $"{scheme}://{host}";

                var response = await _generalService.GetShowByIdAsync(ShowId, hostedUrl, cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpPost("AddUpdateEpisode")]
        public async Task<IActionResult> AddUpdateEpisode([FromForm] AddEpisodeModel request, CancellationToken cancellationToken)
        {
            try
            {
                string? fileName = null;
                string? filePath = null;

                // Create case
                if (request.EpisodeId == null)
                {
                    if (request.Image != null)
                        fileName = Guid.NewGuid().ToString() + "_" + request.Image.FileName;
                    else
                        fileName = "Default_banner_image.jfif";

                    filePath = $"/Episodes Images/{fileName}";
                }
                // Update case: only if new image is provided
                else if (request.Image != null)
                {
                    fileName = Guid.NewGuid().ToString() + "_" + request.Image.FileName;
                    filePath = $"/Episodes Images/{fileName}";
                }

                var requestModel = new AddEpisodeRequest
                {
                    EpisodeId = request.EpisodeId,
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
                    ImagePath = filePath,
                    MediaId = request.MediaId
                    // Null if update and no new image provided
                };

                var response = await _generalService.AddEpisodeAsync(requestModel, cancellationToken);

                // Save image only if there is a file to save and status is OK
                if (response.StatusCode == 200 && fileName != null && request.Image != null)
                {
                    string wwwRootPath = _webHostEnvironment.WebRootPath;
                    string folderPath = Path.Combine(wwwRootPath, "Episodes Images");

                    if (!Directory.Exists(folderPath))
                        Directory.CreateDirectory(folderPath);

                    string physicalPath = Path.Combine(folderPath, fileName);
                    using (var stream = new FileStream(physicalPath, FileMode.Create))
                    {
                        await request.Image.CopyToAsync(stream);
                    }
                }

                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new ResponseData { StatusCode = 500, Message = ex.Message });
            }
        }
        [HttpGet("GetEpisodesByShowId")]
        public async Task<IActionResult> GetEpisodesByShowId(int showId, CancellationToken cancellationToken)
        {
            try
            {
                string scheme = HttpContext.Request.Scheme;
                string host = HttpContext.Request.Host.Value;
                string hostedUrl = $"{scheme}://{host}";

                var response = await _generalService.GetEpisodesByShowIdAsync(showId, hostedUrl, cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }

        [HttpPost("DeleteEpisode")]
        public async Task<IActionResult> DeleteEpisode([FromQuery]int id, CancellationToken cancellationToken)
        {
            try
            {
                // Get the hosted URL
                string scheme = HttpContext.Request.Scheme;
                string host = HttpContext.Request.Host.Value;
                string hostedUrl = $"{scheme}://{host}";

                // Call the service to handle the deletion
                var response = await _generalService.DeleteEpisodeAsync(id, hostedUrl, cancellationToken);

                // Return the response from the service
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                // Handle any exceptions and return a 500 status code with the exception message
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }

        [HttpGet("GetEpisodeById")]
        public async Task<IActionResult> GetEpisodeById([FromQuery] int EpisodeId, CancellationToken cancellationToken)
        {
            try
            {
                string scheme = HttpContext.Request.Scheme;
                string host = HttpContext.Request.Host.Value;
                string hostedUrl = $"{scheme}://{host}";

                var response = await _generalService.GetEpisodeByIdAsync(EpisodeId, hostedUrl, cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        #region Disha
        [HttpPost("AddStreamServer")]
        public async Task<IActionResult> AddStreamServer([FromForm] AddStreamServerRequest request, CancellationToken cancellationToken)
        {
            try
            {

                var response = await _generalService.AddStreamServerAsync(request, cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpGet("GetStreamServerList")]
        public async Task<IActionResult> GetStreamServerList(CancellationToken cancellationToken)
        {
            try
            {
                var response = await _generalService.GetStreamServerListAsync(cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpPost("GetStreamServerById")]
        public async Task<IActionResult> GetStreamServerById([FromForm] int id, CancellationToken cancellationToken)
        {
            try
            {
                var response = await _generalService.GetStreamServerByIdAsync(id, cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }

        [HttpPost("UpdateStreamServer")]
        public async Task<IActionResult> UpdateStreamServer([FromForm] UpdateStreamServerRequest request, CancellationToken cancellationToken)
        {
            try
            {
                var response = await _generalService.UpdateStreamServerAsync(request, cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpPost("DeleteStreamServer")]
        public async Task<IActionResult> DeleteStreamServer([FromForm] int id, CancellationToken cancellationToken)
        {
            try
            {
                var response = await _generalService.DeleteStreamServerAsync(id, cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpPost("AddAudioFile")]
        public async Task<IActionResult> AddAudioFile([FromForm] AddAudioFileRequest request, CancellationToken cancellationToken)
        {
            try
            {
                string wwwRootPath = _webHostEnvironment.WebRootPath;
                string folderPath = Path.Combine(wwwRootPath, "AudioFiles");
                if (!Directory.Exists(folderPath))
                {
                    Directory.CreateDirectory(folderPath);
                }
                var response = await _generalService.AddAudioFileAsync(request, folderPath, cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpGet("GetAudioFile")]
        public async Task<IActionResult> GetAudioFile(CancellationToken cancellationToken)
        {
            try
            {
                var response = await _generalService.GetAudioFileAsync(cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpPost("DeleteAudioFile")]
        public async Task<IActionResult> DeleteAudioFile([FromForm] List<Guid> id, CancellationToken cancellationToken)
        {
            try
            {
                var response = await _generalService.DeleteAudioFileAsync(id, cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpPost("GetShowListByStation")]
        public async Task<IActionResult> GetShowListByStation(int id, CancellationToken cancellationToken)
        {
            try
            {
                var response = await _generalService.GetShowListByStationsAsync(id, cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpPost("AddScheduleShow")]
        public async Task<IActionResult> AddScheduleShow([FromForm]AddScheduleShowRequest request, CancellationToken cancellationToken)
        {
            try
            {
                var response = await _generalService.AddScheduleShowAsync(request, cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpGet("GetScheduleShowByStation")]
        public async Task<IActionResult> GetScheduleShowByStation(int id, CancellationToken cancellationToken)
        {
            try
            {
                var response = await _generalService.GetScheduleShowByStationsAsync(id, cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpDelete("DeleteScheduleShow")]
        public async Task<IActionResult> DeleteScheduleShow(int Id, CancellationToken cancellationToken)
        {
            try
            {
                var response = await _generalService.DeleteScheduleShowAsync(Id, cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpPost("UpdateScheduleShow")]
        public async Task<IActionResult> UpdateScheduleShow([FromForm] UpdateScheduleShowRequest request, CancellationToken cancellationToken)
        {
            try
            {
                var response = await _generalService.UpdateScheduleShowAsync(request, cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpGet("GetScheduleShowColor")]
        public async Task<IActionResult> GetScheduleShowColor(int showId,int channelId,int scheduleDay,CancellationToken cancellationToken)
        {
            try
            {
                var response = await _generalService.GetScheduleShowColorAsync(showId, channelId, scheduleDay, cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }

        #endregion Disha

        [HttpPost("ValidatePort")]
        public async Task<IActionResult> ValidatePort([FromBody] JsonElement request)
        {
            string stream = request.GetProperty("stream").GetString();
            string port = request.GetProperty("port").GetString();

            if (string.IsNullOrWhiteSpace(stream) || string.IsNullOrWhiteSpace(port))
            {
                return BadRequest(new { isValid = false, message = "Stream and Port are required." });
            }

            try
            {
                // Strip port if present
                if (!Uri.TryCreate(stream, UriKind.Absolute, out var uri))
                {
                    return BadRequest(new { isValid = false, message = "Invalid stream URL." });
                }
                var streamBase = $"{uri.Scheme}://{uri.Host}";

                // Call mountpoints API
                var apiUrl = $"{streamBase}/api/mountpoints";
                var response = await _httpClient.GetAsync(apiUrl);

                if (!response.IsSuccessStatusCode)
                {
                    return StatusCode((int)response.StatusCode, new
                    {
                        isValid = false,
                        message = "Failed to fetch mountpoints from stream."
                    });
                }

                var json = await response.Content.ReadAsStringAsync();
                using var doc = JsonDocument.Parse(json);

                bool portExists = doc.RootElement.EnumerateArray().Any(mp =>
    (mp.TryGetProperty("port", out var p) && p.GetRawText().Trim('"') == port) ||
    (mp.TryGetProperty("ssl_port", out var sp) && sp.GetRawText().Trim('"') == port)
);
                if (portExists)
                {
                    return Ok(new
                    {
                        isValid = false,
                        message = $"The entered port ({port}) is not available in the mountpoints list (already in use)."
                    });
                }
                return Ok(new { isValid = true, message = "Valid port (not in use)." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { isValid = false, message = "Internal server error: " + ex.Message });
            }
        }
        [HttpPost("GetOccupiedPorts")]
        public async Task<IActionResult> GetOccupiedPorts([FromBody] JsonElement request)
        {
            string stream = request.GetProperty("stream").GetString();

            if (string.IsNullOrWhiteSpace(stream))
            {
                return BadRequest(new { ports = new List<string>(), message = "Stream is required." });
            }

            try
            {
                if (!Uri.TryCreate(stream, UriKind.Absolute, out var uri))
                {
                    return BadRequest(new { ports = new List<string>(), message = "Invalid stream URL." });
                }
                var streamBase = $"{uri.Scheme}://{uri.Host}";

                var apiUrl = $"{streamBase}/api/mountpoints";
                var response = await _httpClient.GetAsync(apiUrl);

                if (!response.IsSuccessStatusCode)
                {
                    return StatusCode((int)response.StatusCode, new { ports = new List<string>(), message = "Failed to fetch mountpoints." });
                }

                var json = await response.Content.ReadAsStringAsync();
                using var doc = JsonDocument.Parse(json);
                var ports = doc.RootElement.EnumerateArray()
                .SelectMany(mp =>
                {
                    var values = new List<string>();

                    if (mp.TryGetProperty("port", out var portProp))
                        values.Add(portProp.GetRawText().Trim('"'));

                    if (mp.TryGetProperty("ssl_port", out var sslProp))
                        values.Add(sslProp.GetRawText().Trim('"'));

                    return values;
                })
                .Distinct()
                .ToList();
                //var ports = doc.RootElement.EnumerateArray()
                //                .Where(mp => mp.TryGetProperty("port", out _))
                //                .Select(mp => mp.GetProperty("port").GetRawText().Trim('"'))
                //                .Distinct()
                //                .ToList();

                return Ok(new { ports });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { ports = new List<string>(), message = "Internal server error: " + ex.Message });
            }
        }
        [HttpGet("GetMountPointsAll")]
        public async Task<IActionResult> GetMountPointsAll(CancellationToken cancellationToken)
        {
            try
            {
                var response = await _generalService.GetMountPointsAll(cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
		[HttpGet("GetMountPointsLive")]
		public async Task<IActionResult> GetMountPointsLive(CancellationToken cancellationToken)
		{
			try
			{
				var response = await _generalService.GetMountPointsLive(cancellationToken);
				return StatusCode(response.StatusCode, response);
			}
			catch (Exception ex)
			{
				var response = new ResponseData { StatusCode = 500, Message = ex.Message };
				return StatusCode(response.StatusCode, response);
			}
		}
		[HttpPost("ValidateSSLPort")]
        public async Task<IActionResult> ValidateSSLPort([FromBody] JsonElement request)
        {
            string stream = request.GetProperty("stream").GetString();
            string sslPort = request.GetProperty("sslPort").GetString();
            string port = request.GetProperty("port").GetString();

            if (string.IsNullOrWhiteSpace(stream) || string.IsNullOrWhiteSpace(sslPort))
            {
                return BadRequest(new { isValid = false, message = "Stream , Port and SslPort are required." });
            }

            try
            {
                // Strip port if present
                if (!Uri.TryCreate(stream, UriKind.Absolute, out var uri))
                {
                    return BadRequest(new { isValid = false, message = "Invalid stream URL." });
                }
                var streamBase = $"{uri.Scheme}://{uri.Host}";

                // Call mountpoints API
                var apiUrl = $"{streamBase}/api/mountpoints";
                var response = await _httpClient.GetAsync(apiUrl);

                if (!response.IsSuccessStatusCode)
                {
                    return StatusCode((int)response.StatusCode, new
                    {
                        isValid = false,
                        message = "Failed to fetch mountpoints from stream."
                    });
                }

                var json = await response.Content.ReadAsStringAsync();
                using var doc = JsonDocument.Parse(json);
                bool sslPortExists = doc.RootElement.EnumerateArray().Any(mp =>
    (mp.TryGetProperty("port", out var p) && p.GetRawText().Trim('"') == sslPort) ||
    (mp.TryGetProperty("ssl_port", out var sp) && sp.GetRawText().Trim('"') == sslPort)
);


                if (sslPortExists)
                {
                    return Ok(new
                    {
                        isValid = false,
                        message = $"The entered sslPort ({sslPort}) is not available in the mountpoints list (already in use)."
                    });
                }

                return Ok(new { isValid = true, message = "Valid ssl port (not in use)." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { isValid = false, message = "Internal server error: " + ex.Message });
            }
        }

        [HttpGet("GetSoundExchangeData")]
        public async Task<IActionResult> GetSoundExchangeData(
         DateTime startDate,
         DateTime endDate,
         string searchType,
         string? searchValues, // comma-separated mountpoints
         CancellationToken cancellationToken)
        {
            try
            {
                var mounts = await _generalService.GetSoundExchangeData(startDate, endDate, searchType, searchValues, cancellationToken);
                return StatusCode(mounts.StatusCode, mounts);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }

        [HttpGet("ExportSoundExchangeData")]
        public async Task<IActionResult> ExportSoundExchangeData(
        DateTime startDate,
        DateTime endDate,
        string searchType,
        string? searchValues,
        CancellationToken cancellationToken)
        {
            try
            {
                var response = await _generalService.GetSoundExchangeData(
                    startDate,
                    endDate,
                    searchType,
                    searchValues,
                    cancellationToken);

                if (response.StatusCode != 200 || response.Entity == null)
                    return StatusCode(response.StatusCode, response.Message);

                var json = JsonConvert.SerializeObject(response.Entity);
                var list = JsonConvert.DeserializeObject<List<dynamic>>(json) ?? new List<dynamic>();

                if (!list.Any())
                    return Ok("No records found");

                var csv = new StringBuilder();

                // Header row
                csv.AppendLine("Mount Point,Artist,Track,Start Time,End Time,Listeners,Duration (sec),TLH,Raw Meta");

                // Escape function for safe CSV
                string EscapeCsvExact(object value)
                {
                    string text = value?.ToString() ?? "";
                    text = text.Replace("\"", "\"\""); // escape quotes
                    return $"\"\t{text}\""; // tab prefix keeps Excel from auto-formatting
                }

                // Data rows
                foreach (var item in list)
                {
                    csv.AppendLine(string.Join(",", new[]
                    {
                        EscapeCsvExact(item.mountPoint),
                        EscapeCsvExact(item.artist),
                        EscapeCsvExact(item.track),
                        EscapeCsvExact(item.startTime),
                        EscapeCsvExact(item.endTime),
                        EscapeCsvExact(item.listeners),
                        EscapeCsvExact(item.duration),
                        EscapeCsvExact(item.tlh),
                        EscapeCsvExact(item.rawMeta)
                    }));
                }

                // Summary calculations
                int totalListeners = list.Sum(x => (int?)x.listeners ?? 0);
                long totalDurationSeconds = list.Sum(x => (long?)x.duration ?? 0);
                double totalTLH = list.Sum(x => (double?)x.tlh ?? 0);

                // Summary row
                csv.AppendLine($",Summary,,,,{totalListeners},{totalDurationSeconds},{totalTLH},");
                
                // Determine filename based on mount points
                var distinctMounts = list
                    .Select(x => (string)x.mountPoint)
                    .Where(mp => !string.IsNullOrWhiteSpace(mp))
                    .Distinct()
                    .ToList();

                string mountPart = distinctMounts.Count switch
                {
                    0 => "NoMount",
                    1 => SanitizeFileName(distinctMounts.First()),
                    _ => "AllMounts"
                };

                string fileName = $"SoundExchangeReport_{mountPart}_{DateTime.Now:yyyyMMdd_HHmmss}.csv";
                var bytes = Encoding.UTF8.GetBytes(csv.ToString());
                return File(bytes, "text/csv", fileName);
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Error generating CSV: {ex.Message}");
            }
            static string SanitizeFileName(string name)
            {
                foreach (char c in Path.GetInvalidFileNameChars())
                    name = name.Replace(c, '_');
                return name;
            }
        }


    }
}