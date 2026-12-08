using AdServerWebApp.Model;
using Application.DTOs;
using Application.Interface;
using Application.Wrappers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;
using Persistence.SharedServices;
using MediaInfo.DotNetWrapper.Enumerations;

namespace AdServerWebApp.Controllers.ApiController
{
    [Authorize(Policy = "OnlyAdminRoles")]
    [Route("api/[controller]")]
    [ApiController]
    public class CampaignController : ControllerBase
    {
        public readonly IRoleService _roleService;
        public readonly IUserService _userService;
        private readonly ICampaignService _campaignService;
        private readonly IWebHostEnvironment _webHostEnvironment;
        public CampaignController(IRoleService roleService, IUserService userService, ICampaignService generalService, IWebHostEnvironment webHostEnvironment)
        {
            _roleService = roleService;
            _userService = userService;
            _campaignService = generalService;
            _webHostEnvironment = webHostEnvironment;
        }
        [HttpPost("add")]
        public async Task<IActionResult> AddCampaign([FromBody] AddCampaignRequest request, CancellationToken cancellationToken)
        {
            var response = await _campaignService.AddCampaignAsync(request, cancellationToken);

            if (response.StatusCode == 200)
            {
                return Ok(response);
            }
            else if (response.StatusCode == 404)
            {
                return NotFound(new { message = response.Message });
            }
            else if (response.StatusCode == 409)
            {
                return Conflict(new { message = response.Message });
            }
            else
            {
                return StatusCode(500, new { message = "An unexpected error occurred." });
            }
        }
        [HttpPost("SaveClient")]
        public async Task<IActionResult> SaveClient([FromBody] AddClientRequest request, CancellationToken cancellationToken)
        {
            var result = await _campaignService.AddClientAsync(request, cancellationToken);

            if (result.StatusCode == 200)
                return Ok(result);
            else if (result.StatusCode == 404)
                return NotFound(new { message = result.Message });
            else if (result.StatusCode == 409)
                return Conflict(new { message = result.Message });
            else
                return StatusCode(500, new { message = result.Message });
        }
        [HttpPost("CreateSpotStep1")]
        public async Task<IActionResult> CreateSpotStep1([FromBody] CreateSpotStep1Request request, CancellationToken cancellationToken)
        {
            var result = await _campaignService.CreateSpotStep1Async(request, cancellationToken);

            if (result.StatusCode == 200)
                return Ok(result);
            else if (result.StatusCode == 404)
                return NotFound(new { message = result.Message });
            else if (result.StatusCode == 409)
                return Conflict(new { message = result.Message });
            else
                return StatusCode(500, new { message = result.Message });
        }

        [HttpPost("SaveSpotDetails")]
        public async Task<IActionResult> SaveSpotDetails([FromForm] IFormFile[] audioFiles, [FromForm] string request, CancellationToken cancellationToken)
        {
            SaveSpotDetailsRequest model;

            try
            {
                model = JsonConvert.DeserializeObject<SaveSpotDetailsRequest>(request);
            }
            catch
            {
                return BadRequest(new ResponseData { StatusCode = 400, Message = "Invalid JSON request format." });
            }

            model.AudioFiles = new List<AudioFileDto>();

            // First add existing files
            if (model.ExistingAudioFiles != null)
            {
                model.AudioFiles.AddRange(model.ExistingAudioFiles);
            }

            // Prepare upload folder
            var uploadsFolder = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "Campain Audio Content");

            if (!Directory.Exists(uploadsFolder))
                Directory.CreateDirectory(uploadsFolder);

            // Keep track of files to upload AFTER DB save
            List<(IFormFile File, string UniqueName)> filesToUpload = new();

            foreach (var file in audioFiles)
            {
                if (file != null && file.Length > 0)
                {
                    var originalName = Path.GetFileName(file.FileName);
                    var uniqueName = Guid.NewGuid() + "_" + originalName;
                    var tempFilePath = Path.Combine(uploadsFolder, uniqueName);

                    // Save temporarily to extract duration
                    using (var stream = new FileStream(tempFilePath, FileMode.Create))
                    {
                        await file.CopyToAsync(stream, cancellationToken);
                    }

                    // Extract Size
                    decimal sizeInMB = Math.Round((decimal)file.Length / (1024 * 1024), 2);

                    // Single method → Get duration
                    string durationString = GetMediaDuration(tempFilePath, file.ContentType);

                    // Extract Type
                    string type = file.ContentType.StartsWith("audio") ? "audio" :
                                  file.ContentType.StartsWith("video") ? "video" : "unknown";

                    // Add to model → this is what goes to DB
                    model.AudioFiles.Add(new AudioFileDto
                    {
                        FileName = originalName,
                        FilePath = "/Campain Audio Content/" + uniqueName,
                        Size = sizeInMB,
                        Duration = durationString,
                        Type = type
                    });

                    // Keep for upload after DB save
                    filesToUpload.Add((file, uniqueName));
                }
            }

            // Call service → save to DB with full details
            var result = await _campaignService.SaveSpotDetailsAsync(model, cancellationToken);

            if (result.StatusCode != 200)
            {
                // Optional: delete temp files if needed
                return StatusCode(result.StatusCode, result);
            }

            // Now upload files (final write to disk)
            foreach (var item in filesToUpload)
            {
                var filePath = Path.Combine(uploadsFolder, item.UniqueName);

                using (var stream = new FileStream(filePath, FileMode.Create))
                {
                    await item.File.CopyToAsync(stream, cancellationToken);
                }
            }

            // Step 4: Return response from service
            return Ok(result);
        }
        private string GetMediaDuration(string filePath, string contentType)
        {
            try
            {
                if (contentType.StartsWith("audio"))
                {
                    using var audioFileReader = new NAudio.Wave.AudioFileReader(filePath);
                    var duration = audioFileReader.TotalTime;
                    return $"{duration.Minutes:D2}:{duration.Seconds:D2}";
                }
                else if (contentType.StartsWith("video"))
                {
                    using var mediaInfo = new MediaInfo.DotNetWrapper.MediaInfo();
                    mediaInfo.Open(filePath);

                    string durationStr = mediaInfo.Get(StreamKind.General, 0, "Duration");
                    mediaInfo.Close();

                    if (long.TryParse(durationStr, out long durationMs))
                    {
                        var duration = TimeSpan.FromMilliseconds(durationMs);
                        return $"{(int)duration.TotalMinutes:D2}:{duration.Seconds:D2}";
                    }
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error getting media duration: {ex.Message}");
            }

            return "00:00";
        }


        [HttpPost("SaveAdditionalOptions")]
        public async Task<IActionResult> SaveAdditionalOptions([FromBody] SaveAdditionalOptionsRequest request, CancellationToken cancellationToken)
        {
            var result = await _campaignService.SaveAdditionalOptionsAsync(request, cancellationToken);

            if (result.StatusCode == 200)
                return Ok(result);
            else if (result.StatusCode == 404)
                return NotFound(new { message = result.Message });
            else if (result.StatusCode == 409)
                return Conflict(new { message = result.Message });
            else
                return StatusCode(500, new { message = result.Message });
        }
        [HttpPost("GetAll")]
        public async Task<IActionResult> GetAllCampaigns([FromBody]List<int>? stationid, CancellationToken cancellationToken)
        {
            try
            {
                string scheme = HttpContext.Request.Scheme;
                string host = HttpContext.Request.Host.Value;
                string hostedUrl = $"{scheme}://{host}";

                var response = await _campaignService.GetAllCampaignsAsync(stationid,hostedUrl, cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }

        [HttpPost("DeleteCampaign")]
        public async Task<IActionResult> DeleteCampaign([FromQuery] int id, CancellationToken cancellationToken)
        {
            try
            {
                // Get the hosted URL (if your service needs it)
                string scheme = HttpContext.Request.Scheme;
                string host = HttpContext.Request.Host.Value;
                string hostedUrl = $"{scheme}://{host}";

                // Call the service layer
                var response = await _campaignService.DeleteCampaignAsync(id, hostedUrl, cancellationToken);

                // Return whatever status code your service produced
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var errorResponse = new ResponseData
                {
                    StatusCode = 500,
                    Message = $"An error occurred: {ex.Message}"
                };
                return StatusCode(errorResponse.StatusCode, errorResponse);
            }
        }

        [HttpGet("GetCampaignById")]
        public async Task<IActionResult> GetCampaignById(int id)
        {
            var result = await _campaignService.GetCampaignByIdAsync(id);
            if (result == null) return NotFound("Campaign not found");
            return Ok(result);
        }
        [HttpPost("GetSpotDataAsync")]
        public async Task<IActionResult> GetSpotDataAsync([FromForm] GeoDto geoDto)
        {
            var result = await _campaignService.GetSpotDataAsync(geoDto.CenterLat, geoDto.CenterLong, geoDto.Lat, geoDto.Long, geoDto.Distance);
            if (result == null) return NotFound("Campaign not found");
            return Ok(result);
        }
        [HttpGet("GetCampaignsStatus")]
        public async Task<IActionResult> GetCampaignsStatus([FromQuery] string stationIds, CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(stationIds))
                return BadRequest("StationIds are required.");

            var ids = stationIds
                .Split(',', StringSplitOptions.RemoveEmptyEntries)
                .Select(id => int.TryParse(id, out var parsed) ? parsed : (int?)null)
                .Where(id => id.HasValue)
                .Select(id => id.Value)
                .ToList();

            var result = await _campaignService.GetCampaignsStatus(ids, cancellationToken);
            return Ok(result);
        }

        [HttpGet("GetSelectedStation")]
        public async Task<IActionResult> GetSelectedStation(string userId, CancellationToken cancellationToken)
        {
            var result = await _campaignService.GetSelectedStationAsync(userId, cancellationToken);
            return Ok(result);
        }
    }

}
