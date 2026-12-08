using Application.DTOs;
using Application.Interface;
using Application.Wrappers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Persistence.SharedServices;

namespace AdServerWebApp.Controllers.ApiController
{
    [Authorize(Policy = "OnlyAdminRoles")]
    [Route("api/[controller]")]
    [ApiController]
    public class MonetizeApiController : ControllerBase
    {
        private readonly IMonetizeService _monetizeService;
        private readonly IWebHostEnvironment _webHostEnvironment;
        public MonetizeApiController(IMonetizeService monetizeService, IWebHostEnvironment webHostEnvironment)
        {
            _monetizeService = monetizeService;
            _webHostEnvironment = webHostEnvironment;
        }
        [HttpGet("GetShows")]
        public async Task<IActionResult> GetShows(CancellationToken cancellationToken)
        {
            try
            {
                var result = await _monetizeService.GetShowsAsync(cancellationToken);
                return StatusCode(result.StatusCode, result);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpGet("GetPublishers")]
        public async Task<IActionResult> GetPublishers(CancellationToken cancellationToken)
        {
            try
            {
                var result = await _monetizeService.GetPublisherAsync(cancellationToken);
                return StatusCode(result.StatusCode, result);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpPost("AddMonetize")]
        public async Task<IActionResult> AddMonetize([FromForm] AddMonetize add, CancellationToken cancellationToken)
        {
            try
            {
                string wwwRootPath = _webHostEnvironment.WebRootPath;
                string folderPath = Path.Combine(wwwRootPath, "MonetizeFiles");
                if (!Directory.Exists(folderPath))
                {
                    Directory.CreateDirectory(folderPath);
                }
                var result = await _monetizeService.AddMonetizeAsync(add, folderPath, cancellationToken);
                return StatusCode(result.StatusCode, result);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpGet("GetMonetize")]
        public async Task<IActionResult> GetMonetize(CancellationToken cancellationToken)
        {
            try
            {
                var result = await _monetizeService.GetMonetizeAsync(cancellationToken);
                return StatusCode(result.StatusCode, result);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpPost("GetMonetizeById")]
        public async Task<IActionResult> GetMonetizeById([FromForm] Guid Id, CancellationToken cancellationToken)
        {
            try
            {
                var result = await _monetizeService.GetMonetizeByIdAsync(Id, cancellationToken);
                return StatusCode(result.StatusCode, result);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpPost("UploadCsv")]
        public async Task<IActionResult> UploadCsv([FromForm] UploadMonetizeCsvRequest request, CancellationToken cancellationToken)
        {
            try
            {
                var (success, exists, message) = await _monetizeService.UploadCsvAsync(request.File, request.OverrideExisting, cancellationToken);

                if (!success)
                    return StatusCode(500, new { Message = message });

                return Ok(new
                {
                    StatusCode = 200,
                    Message = message,
                    Exists = exists && !request.OverrideExisting
                });
            }
            catch (Exception ex)
            {
                // Optional: Log the exception
                return StatusCode(500, new
                {
                    StatusCode = 500,
                    Message = "An error occurred while uploading the CSV.",
                    Details = ex.Message
                });
            }
        }

        [HttpPost("GetMonetizeSummary")]
        public async Task<IActionResult> GetMonetizeSummary([FromBody] MonetizeSummaryRequest request)
        {
            try
            {
                var result = await _monetizeService.GetStationReportAsync(request.StationNames, request.StartDate, request.EndDate);
                return Ok(result);
            }
            catch (Exception ex)
            {
                // Optional: Log the exception
                return StatusCode(500, new
                {
                    StatusCode = 500,
                    Message = "An error occurred while fetching the monetize summary.",
                    Details = ex.Message
                });
            }
        }

    }
}