using AdServerWebApp.Model;
using Application.DTOs;
using Application.Interface;
using Application.Wrappers;
using Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Cors;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using System.Text;
using System.Xml.Linq;
using static System.Runtime.InteropServices.JavaScript.JSType;

namespace AdServerWebApp.Controllers.ApiController
{
    [AllowAnonymous]
    [Route("api/[controller]")]
    [ApiController]
    public class VastApiController : ControllerBase
    {
        private readonly IVastService _vastService;
        private readonly IConfiguration _configuration;
        private readonly IWebHostEnvironment _webHostEnvironment;
        private readonly IAdServerDbContext _context;
        private readonly ItrukastappsServerDbContext _contextTrukast;
        public VastApiController(IVastService vastService, IWebHostEnvironment webHostEnvironment, IConfiguration configuration, IAdServerDbContext context, ItrukastappsServerDbContext contextTrukast)
        {
            _vastService = vastService;
            _webHostEnvironment = webHostEnvironment;
            _configuration = configuration;
            _context = context;
            _contextTrukast = contextTrukast;
        }
        //[HttpGet("GetPlayerXmlContent")]
        //public async Task<IActionResult> GetPlayerXmlContent([FromQuery] int publisherId, [FromQuery] int campaignId, [FromQuery] string vastVersion, [FromQuery] int timeRange)
        //{
        //    try
        //    {
        //        string scheme = HttpContext.Request.Scheme;
        //        string host = HttpContext.Request.Host.Value;
        //        string hostedUrl = $"{scheme}://{host}";

        //        var response = await _vastService.GenerateVastXmlAsync(hostedUrl, publisherId, campaignId, vastVersion, timeRange);
        //        return StatusCode(response.StatusCode, response);
        //    }
        //    catch (Exception ex)
        //    {
        //        return StatusCode(500, new { Message = $"Internal Server Error: {ex.Message}" });
        //    }
        //}
        [AllowAnonymous]
        [HttpGet("GetPlayerXmlContent")]
        public async Task<IActionResult> GetPlayerXmlContent(
          [FromQuery] int campaignId,
          [FromQuery] decimal? lat,
          [FromQuery] decimal? lon,
          [FromQuery] string vastVersion,
          CancellationToken cancellationToken,
          [FromQuery] bool @default = false,
          [FromQuery] int? index = null,
          [FromQuery] bool vmap = false)
        {
            if (campaignId <= 0)
                return BadRequest("CampaignId is required.");

            if (!@default && (lat == null || lon == null))
                return BadRequest("Latitude and Longitude are required.");

            try
            {
                string scheme = HttpContext.Request.Scheme;
                string host = HttpContext.Request.Host.Value;
                string hostedUrl = $"{scheme}://{host}";
                string xsdFolderPath = Path.Combine(_webHostEnvironment.WebRootPath, "Vast_xsd");

                var response = await _vastService.GenerateVastXmlAsync(hostedUrl, campaignId, lat.Value, lon.Value, vastVersion, @default, xsdFolderPath, cancellationToken);

                if (response.IsSuccess && !string.IsNullOrEmpty(response.XmlContent))
                {
                    if (vmap)
                    {
                        var doc = XDocument.Parse(response.XmlContent);
                        XNamespace ns = doc.Root?.Name.Namespace ?? "";
                        var ads = doc.Descendants(ns + "Ad").ToList();
                        if (!ads.Any())
                            return StatusCode(204, "No ads available");

                        var settings = _configuration.GetSection("VmapAdSettings");
                        bool enablePreRoll = settings.GetValue<bool>("EnablePreRoll");
                        bool enablePostRoll = settings.GetValue<bool>("EnablePostRoll");
                        bool enableMidRoll = settings.GetValue<bool>("EnableMidRoll");
                        int intervalInSeconds = settings.GetValue<int>("MidRollIntervalInSeconds");
                        int maxDurationSeconds = settings.GetValue<int>("MidRollMaxDurationInSeconds");
                        int? maxBreaks = settings.GetValue<int?>("MidRollMaxBreaks");
                        string preRollOffset = settings.GetValue<string>("PreRollOffset", "start");
                        string postRollOffset = settings.GetValue<string>("PostRollOffset", "end");
                        string midRollOffsetsConfig = settings.GetValue<string>("MidRollOffsets");

                        var vmapBuilder = new StringBuilder();
                        vmapBuilder.AppendLine(@"<?xml version=""1.0"" encoding=""UTF-8""?>");
                        vmapBuilder.AppendLine(@"<vmap:VMAP xmlns:vmap=""http://www.iab.net/videosuite/vmap"" version=""1.0"">");

                        int breakId = 1;
                                                                                        
                        // Helper to add AdBreak with our multiple-ads endpoint
                        void AddAdBreak(string timeOffset, bool shuffle)
                        {
                            string adTagUrl = $"{hostedUrl}/api/VastApi/GetMultipleAdsXml?campaignId={campaignId}&lat={lat}&lon={lon}&vastVersion={vastVersion}&default={@default}&shuffle={shuffle.ToString().ToLower()}";

                            vmapBuilder.AppendLine($@"
                            <vmap:AdBreak timeOffset=""{timeOffset}"" breakType=""linear"" breakId=""ad{breakId}"">
                              <vmap:AdSource id=""adsrc{breakId}"" allowMultipleAds=""true"" followRedirects=""true"">
                                <vmap:AdTagURI templateType=""vast3""><![CDATA[{adTagUrl}]]></vmap:AdTagURI>
                              </vmap:AdSource>
                            </vmap:AdBreak>");
                            breakId++;
                        }

                        // Pre-roll
                        if (enablePreRoll && ads.Count > 0)
                            AddAdBreak(preRollOffset, shuffle: false);

                        // Post-roll
                        if (enablePostRoll && ads.Count > 0)
                            AddAdBreak(postRollOffset, shuffle: false);

                        // Mid-rolls
                        List<string> midOffsets = new List<string>();

                        if (enableMidRoll && ads.Count > 0)
                        {
                            var nowLocal = DateTime.Now;
                            var todayLocal = nowLocal.Date;
                            var nowLocalTimeOfDay = nowLocal.TimeOfDay;
                            var eventOffsets = new List<TimeSpan>();

                            // Helper to parse config offsets
                            List<TimeSpan> ParseConfigOffsets(string config)
                            {
                                var result = new List<TimeSpan>();
                                if (!string.IsNullOrWhiteSpace(config))
                                {
                                    foreach (var part in config.Split(',', StringSplitOptions.RemoveEmptyEntries))
                                    {
                                        if (TimeSpan.TryParse(part.Trim(), out var ts))
                                            result.Add(ts);
                                    }
                                }
                                return result;
                            }

                            // Load today's spot events
                            var spotEvents = await (
                                from se in _context.SpotEvents
                                join s in _context.Spots on se.SpotId equals s.Id
                                where s.CampaignId == campaignId && se.EventDate == todayLocal
                                select se
                            ).ToListAsync(cancellationToken);

                            if (spotEvents.Any())
                            {
                                var providedOffsets = ParseConfigOffsets(midRollOffsetsConfig);

                                foreach (var evt in spotEvents)
                                {
                                    if (!TimeSpan.TryParse(evt.TimeSlot, out var scheduledTime))
                                        continue;

                                    // Only consider *this hour or future hours*
                                    if (scheduledTime.Hours < nowLocalTimeOfDay.Hours)
                                        continue;

                                    if (providedOffsets != null && providedOffsets.Any())
                                    {
                                        // CONFIG MODE
                                        foreach (var configOffset in providedOffsets)
                                        {
                                            DateTime spotBaseTime;

                                            if (scheduledTime.Hours == nowLocalTimeOfDay.Hours)
                                            {
                                                // Current hour: base is NOW
                                                spotBaseTime = nowLocal;
                                            }
                                            else
                                            {
                                                // Future hour: base is start of that hour
                                                spotBaseTime = new DateTime(
                                                    nowLocal.Year,
                                                    nowLocal.Month,
                                                    nowLocal.Day,
                                                    scheduledTime.Hours,
                                                    0,
                                                    0
                                                );
                                            }

                                            // Ad fires at base + offset
                                            var adTime = spotBaseTime + configOffset;
                                            var offsetFromNow = adTime - nowLocal;

                                            if (offsetFromNow.TotalSeconds >= 10)
                                            {
                                                eventOffsets.Add(offsetFromNow);
                                            }
                                        }
                                    }
                                    else
                                    {
                                        // NO CONFIG → fallback to window splitting
                                        TimeSpan windowStart = (scheduledTime.Hours == nowLocalTimeOfDay.Hours)
                                            ? nowLocalTimeOfDay
                                            : new TimeSpan(scheduledTime.Hours, 0, 0);

                                        TimeSpan windowEnd = new TimeSpan(scheduledTime.Hours, 59, 59);
                                        if (windowEnd <= windowStart)
                                            continue;

                                        var windowDuration = windowEnd - windowStart;

                                        int numBreaks = Math.Min(
                                            (int)(windowDuration.TotalSeconds / intervalInSeconds),
                                            maxBreaks ?? int.MaxValue
                                        );

                                        if (numBreaks <= 0)
                                            continue;

                                        for (int i = 1; i <= numBreaks; i++)
                                        {
                                            var fraction = i / (double)(numBreaks + 1);
                                            var offsetInWindow = windowStart + TimeSpan.FromSeconds(windowDuration.TotalSeconds * fraction);
                                            var offsetFromNow = offsetInWindow - nowLocalTimeOfDay;

                                            if (offsetFromNow.TotalSeconds >= 10)
                                            {
                                                eventOffsets.Add(offsetFromNow);
                                            }
                                        }
                                    }
                                }

                                midOffsets = eventOffsets
                                    .Distinct()
                                    .OrderBy(t => t)
                                    .Select(t => t.ToString(@"hh\:mm\:ss"))
                                    .ToList();
                            }

                            // Fallback if nothing usable
                            //if (!midOffsets.Any())
                            //{
                            //    midOffsets = Enumerable.Range(1, int.MaxValue)
                            //        .Select(i => TimeSpan.FromSeconds(i * intervalInSeconds))
                            //        .TakeWhile(t => t.TotalSeconds < maxDurationSeconds)
                            //        .Take(maxBreaks ?? int.MaxValue)
                            //        .Select(t => t.ToString(@"hh\:mm\:ss"))
                            //        .ToList();
                            //}

                            // Add to VMAP
                            foreach (var offset in midOffsets)
                            {
                                AddAdBreak(offset, shuffle: true);
                            }
                        }

                        vmapBuilder.AppendLine("</vmap:VMAP>");
                        return Content(vmapBuilder.ToString(), "application/xml");
                    }

                    // Default non-VMAP
                    //return Content(response.XmlContent, "application/xml");
                }

                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { Message = $"Internal Server Error: {ex.Message}" });
            }
        }

        [HttpGet("GetMultipleAdsXml")]
        public async Task<IActionResult> GetMultipleAdsXml(
        [FromQuery] int campaignId,
        [FromQuery] decimal? lat,
        [FromQuery] decimal? lon,
        [FromQuery] string vastVersion,
        [FromQuery] bool @default = false,
        [FromQuery] bool shuffle = false,
        CancellationToken cancellationToken = default)
        {
            if (campaignId <= 0)
                return BadRequest("CampaignId is required.");

            if (!@default && (lat == null || lon == null))
                return BadRequest("Latitude and Longitude are required.");

            try
            {
                string hostedUrl = $"{HttpContext.Request.Scheme}://{HttpContext.Request.Host}";
                string xsdFolderPath = Path.Combine(_webHostEnvironment.WebRootPath, "Vast_xsd");

                var response = await _vastService.GenerateVastXmlAsync(
                    hostedUrl, campaignId, lat.Value, lon.Value,
                    vastVersion, @default, xsdFolderPath, cancellationToken);

                if (!response.IsSuccess || string.IsNullOrWhiteSpace(response.XmlContent))
                    return NotFound("VAST response not found.");

                var doc = XDocument.Parse(response.XmlContent);
                XNamespace ns = doc.Root?.Name.Namespace ?? "";
                var ads = doc.Descendants(ns + "Ad").ToList();

                if (!ads.Any())
                    return NotFound("No ads found.");

                if (shuffle)
                {
                    var rng = new Random();
                    ads = ads.OrderBy(_ => rng.Next()).ToList();
                }

                var vast = new XElement(ns + "VAST", new XAttribute("version", vastVersion));
                foreach (var ad in ads)
                {
                    vast.Add(new XElement(ad));
                }

                return Content(new XDocument(vast).ToString(SaveOptions.DisableFormatting), "application/xml");
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { Message = $"Internal Server Error: {ex.Message}" });
            }
        }
        [HttpGet("GetSingleAdXml")]
        public async Task<IActionResult> GetSingleAdXml(
        [FromQuery] int campaignId,
        [FromQuery] decimal? lat,
        [FromQuery] decimal? lon,
        [FromQuery] string vastVersion,
        CancellationToken cancellationToken,
        [FromQuery] bool @default = false,
        [FromQuery] int adIndex = 0)
        {
            if (campaignId <= 0)
                return BadRequest("CampaignId is required.");

            if (!@default && (lat == null || lon == null))
                return BadRequest("Latitude and Longitude are required.");

            try
            {
                string hostedUrl = $"{HttpContext.Request.Scheme}://{HttpContext.Request.Host}";
                string xsdFolderPath = Path.Combine(_webHostEnvironment.WebRootPath, "Vast_xsd");

                var response = await _vastService.GenerateVastXmlAsync(
                    hostedUrl, campaignId, lat.Value, lon.Value,
                    vastVersion, @default, xsdFolderPath, cancellationToken);

                if (!response.IsSuccess || string.IsNullOrWhiteSpace(response.XmlContent))
                    return NotFound("VAST response not found.");

                var doc = XDocument.Parse(response.XmlContent);

                // Fix: Respect XML namespace
                XNamespace ns = doc.Root?.Name.Namespace ?? "";
                var ads = doc.Descendants(ns + "Ad").ToList();

                if (adIndex < 0 || adIndex >= ads.Count)
                    return NotFound("Ad index out of range.");

                var selectedAd = ads[adIndex];

                var vastResponse = new XDocument(
                    new XElement(ns + "VAST",
                        new XAttribute("version", vastVersion),
                        selectedAd
                    )
                );

                return Content(vastResponse.ToString(SaveOptions.DisableFormatting), "application/xml");
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { Message = $"Internal Server Error: {ex.Message}" });
            }
        }


        [HttpGet("GetPublishers")]
        public async Task<IActionResult> GetPublishers()
        {
            var publishers = await _vastService.GetActivePublishersAsync();
            return Ok(publishers);
        }

        [HttpGet("GetCampaignsByPublisher")]
        public async Task<IActionResult> GetCampaignsByPublisher([FromQuery] int publisherId)
        {
            var campaigns = await _vastService.GetCampaignsByPublisherAsync(publisherId);
            return Ok(campaigns);
        }
        [HttpGet("GetCampaigns")]
        public async Task<IActionResult> GetCampaigns()
        {
            var campaigns = await _vastService.GetCampaigns();
            return Ok(campaigns);
        }

        [HttpGet("GetAllVastApiLogs")]
        public async Task<IActionResult> GetAllVastApiLogs([FromQuery] DateTime? date)
        {
            try
            {
                var logs = await _vastService.GetAllVastApiLogs(date);
                return Ok(new { Status = true, Entity = logs });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { Status = false, Message = "Error retrieving logs", Details = ex.Message });
            }
        }
        //[HttpPost("UploadXmlFile")]
        //public async Task<IActionResult> UploadXmlFile([FromForm] SingleFileRequest file)
        //{
        //    var response = new ResponseData();

        //    if (file == null || file.file == null || file.file.Length == 0)
        //    {
        //        response.StatusCode = 400;
        //        response.Message = "No file uploaded.";
        //        return BadRequest(response);
        //    }

        //    if (!Path.GetExtension(file.file.FileName).Equals(".xml", StringComparison.OrdinalIgnoreCase))
        //    {
        //        response.StatusCode = 400;
        //        response.Message = "Only XML files are allowed.";
        //        return BadRequest(response);
        //    }

        //    try
        //    {
        //        string uploadsFolder = Path.Combine(_webHostEnvironment.WebRootPath, "ValidationXmlFile");

        //        if (!Directory.Exists(uploadsFolder))
        //            Directory.CreateDirectory(uploadsFolder);

        //        string fileName = Guid.NewGuid() + Path.GetExtension(file.file.FileName);
        //        string filePath = Path.Combine(uploadsFolder, fileName);

        //        using (var stream = new FileStream(filePath, FileMode.Create))
        //        {
        //            await file.file.CopyToAsync(stream);
        //        }

        //        response.StatusCode = 200;
        //        response.Id = Guid.NewGuid().ToString();
        //        response.Message = "File uploaded successfully.";
        //        response.Entity = new { FileName = fileName, Path = filePath };

        //        return Ok(response);
        //    }
        //    catch (Exception ex)
        //    {
        //        response.StatusCode = 500;
        //        response.Message = "An error occurred while uploading the file.";
        //        response.Entity = ex.Message;
        //        return StatusCode(500, response);
        //    }
        //}

        [HttpPost("ValidateXmlFile")]
        public async Task<IActionResult> ValidateXmlFile([FromBody] XmlStringRequest request)
        {
            var response = new ResponseData();

            try
            {
                response = await _vastService.ValidateXmlFromStringAsync(request.XmlContent);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { Status = false, Message = "Error validating XML", Details = ex.Message });
            }
        }

        [HttpPost("GenerateVastXml")]
        public async Task<IActionResult> GenerateVastXml([FromBody] VastRequestModel model)
        {
            try
            {
                var xml = await _vastService.BuildVastXmlAsync(model);
                return Ok(new { Status = true, Xml = xml}); // return AdId
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { Status = false, Message = "Error generating VAST XML", Details = ex.Message });
            }
        }
        [HttpGet("GetHostURLs")]
        public async Task<IActionResult> GetHostURLs()
        {
            try
            {
                // Fetch both tables
                var hostUrls = await _contextTrukast.StationDetails.ToListAsync();
                var spotEvents = await _context.SpotEvents.ToListAsync();

                if ((hostUrls == null || !hostUrls.Any()) && (spotEvents == null || !spotEvents.Any()))
                {
                    return Ok("No data found in the HostURL or SpotEvents tables.");
                }
                
                return Ok(new
                {
                    HostUrls = hostUrls,
                    SpotEvents = spotEvents
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"An error occurred: {ex.Message}");
            }
        }

        [HttpPost("InsertHostURL")]
        public async Task<IActionResult> InsertHostURL([FromForm] StationDetails url)
        {
            try
            {
                if (url==null )
                {
                    return BadRequest("Url cannot be empty.");
                }

               

                _contextTrukast.StationDetails.Add(url);
                await _contextTrukast.SaveChangesAsync();

                return Ok(new { message = "HostURL inserted successfully", id = url.Id });
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"An error occurred: {ex.Message}");
            }
        }

        //[HttpGet("GetVastByMountPoint")]
        //public async Task<IActionResult> GetVastByMountPoint(
        // [FromQuery] string mountPoint,
        // [FromQuery] string clientIp,
        // [FromQuery] string vastVersion = "4.2",
        // [FromQuery] bool isDefault = false,
        // CancellationToken cancellationToken = default)
        //{
        //    if (string.IsNullOrWhiteSpace(mountPoint) || string.IsNullOrWhiteSpace(clientIp))
        //        return BadRequest("MountPoint and Client IP are required.");

        //    try
        //    {
        //        var hostedUrl = $"{Request.Scheme}://{Request.Host}";
        //        var vastPath = Path.Combine(_webHostEnvironment.WebRootPath, "VAST_XSD");

        //        var response = await _vastService.GenerateVastByMountAsync(
        //            mountPoint, clientIp, vastVersion, isDefault, hostedUrl, vastPath, cancellationToken);

        //        if (!response.IsSuccess || string.IsNullOrEmpty(response.XmlContent))
        //            return StatusCode(response.StatusCode, response);

        //        return Content(response.XmlContent, "application/xml");
        //    }
        //    catch (Exception ex)
        //    {
        //        return StatusCode(500, new { Message = $"Internal Error: {ex.Message}" });
        //    }
        //}
        [HttpGet("GetVastByMountPoint")]
        public async Task<IActionResult> GetVastByMountPoint(
        [FromQuery] string mountPoint,
        [FromQuery] string clientIp,
        [FromQuery] string vastVersion = "4.2",
        [FromQuery] bool isDefault = false,
        CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(mountPoint) || string.IsNullOrWhiteSpace(clientIp))
                return BadRequest("MountPoint and Client IP are required.");

            try
            {
                var hostedUrl = $"{Request.Scheme}://{Request.Host}";
                var vastPath = Path.Combine(_webHostEnvironment.WebRootPath, "VAST_XSD");

                VastBatchResponse response = await _vastService.GenerateVastByMountAsync(
                    mountPoint, clientIp, vastVersion, isDefault, hostedUrl, vastPath, cancellationToken);

                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new
                {
                    IsSuccess = false,
                    StatusCode = 500,
                    Message = $"Internal Error: {ex.Message}"
                });
            }
        }
        [HttpGet("GenerateVastByMountNoFtp")]
        public async Task<IActionResult> GenerateVastByMountNoFtp(
        [FromQuery] string mountPoint,
        [FromQuery] string clientIp,
        [FromQuery] string vastVersion = "4.2",
        [FromQuery] bool isDefault = false,
        CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(mountPoint) || string.IsNullOrWhiteSpace(clientIp))
                return BadRequest("MountPoint and Client IP are required.");

            try
            {
                var hostedUrl = $"{Request.Scheme}://{Request.Host}";
                var vastPath = Path.Combine(_webHostEnvironment.WebRootPath, "VAST_XSD");

                VastBatchResponse1 response = await _vastService.GenerateVastByMountNoFtpAsync(
                    mountPoint, clientIp, vastVersion, isDefault, hostedUrl, vastPath, cancellationToken);

                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new
                {
                    IsSuccess = false,
                    StatusCode = 500,
                    Message = $"Internal Error: {ex.Message}"
                });
            }
        }
        [HttpGet("GenerateVastByMountLite")]
        public async Task<IActionResult> GenerateVastByMountLite(
        [FromQuery] string mountPoint,
        [FromQuery] string clientIp,
        [FromQuery] string vastVersion = "4.2",
        CancellationToken cancellationToken = default)
        {
            if (string.IsNullOrWhiteSpace(mountPoint) || string.IsNullOrWhiteSpace(clientIp))
                return BadRequest("MountPoint and Client IP are required.");

            try
            {
                var hostedUrl = $"{Request.Scheme}://{Request.Host}";
                var vastPath = Path.Combine(_webHostEnvironment.WebRootPath, "VAST_XSD");

                VastBatchResponse2 response = await _vastService.GenerateVastByMountNoFtpLiteAsync(
                    mountPoint, clientIp, vastVersion, hostedUrl, vastPath, cancellationToken);

                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new
                {
                    IsSuccess = false,
                    StatusCode = 500,
                    Message = $"Internal Error: {ex.Message}"
                });
            }
        }

        [HttpGet("track")]
        public async Task<IActionResult> TrackEvent([FromQuery] string ad, [FromQuery] string ev)
        {
            if (string.IsNullOrEmpty(ad))
                return BadRequest("Missing ad parameter");

            // Decode Base64
            string decoded;
            try
            {
                decoded = Encoding.UTF8.GetString(Convert.FromBase64String(ad));
            }
            catch
            {
                return BadRequest("Invalid ad parameter");
            }

            // Split into AdId and IP
            var parts = decoded.Split('_');
            if (parts.Length != 2 || !Guid.TryParse(parts[0], out var adId))
                return BadRequest("Invalid ad format");

            var ipFromToken = parts[1]; // IP embedded when VAST was generated

            // Get current request IP
            var requestIp = ipFromToken;

            var userAgent = Request.Headers["User-Agent"].ToString();

            // Save to EF
            var log = new VastTrackingLog
            {
                AdId = adId,
                EventName = ev,
                ClientIp = requestIp,   
                UserAgent = userAgent
            };

            _contextTrukast.VastTrackingLog.Add(log);
            await _contextTrukast.SaveChangesAsync();

            return Ok(new
            {
                success = true,
                AdId = adId,
                Event = ev,
                RequestIp = requestIp,
                EncodedIp = ipFromToken
            });
        }

        [HttpGet("GetStreamUrlFromMobileApi")]
        public async Task<IActionResult> GetStreamUrlFromMobileApi([FromQuery] string mountPoint)
        {
            if (string.IsNullOrWhiteSpace(mountPoint))
            {
                return BadRequest("MountPoint is required.");
            }

            // get current host
            var hostedUrl = HttpContext.Request.Host.Value;

            // map environments to Mobile API base URL
            string mobileApi = hostedUrl.ToLower() switch
            {
                string h when h.Contains("localhost") || h.Contains("127.0.0.1")
                    => "https://localhost:7022/",
                    //=> "https://trukastapps.augursapps.com/",
                string h when h.Contains("trukaststreams.augursapps.com")
                    => "https://trukastapps.augursapps.com/",
                string h when h.Contains("pro.streamkast.co")
                    => "https://api.trucastserver.com/",
                _ => "https://trukastapps.augursapps.com/"
            };

            string url = $"{mobileApi}api/OpenAccess/GetStreamUrlForMount?mountPoint={mountPoint}";

            using var httpClient = new HttpClient();
            var response = await httpClient.GetAsync(url);

            if (!response.IsSuccessStatusCode)
            {
                return StatusCode((int)response.StatusCode, await response.Content.ReadAsStringAsync());
            }

            var json = await response.Content.ReadAsStringAsync();
            return Content(json, "application/json");
        }

    }
}