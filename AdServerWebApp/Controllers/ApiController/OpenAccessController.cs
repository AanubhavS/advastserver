using Application.Interface;
using Application.Wrappers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AdServerWebApp.Controllers.ApiController
{
    [AllowAnonymous]
    [Route("api/[controller]")]
    [ApiController]
    public class OpenAccessController : ControllerBase
    {
        private readonly IGeneralService _generalService;
        private readonly IVastXmlGeneratorService _vastXmlGeneratorService;
        private readonly IGroupServices _groupServices;

        public OpenAccessController(IGeneralService generalService, IVastXmlGeneratorService vastXmlGeneratorService, IGroupServices groupServices)
        {
            _generalService = generalService;
            _vastXmlGeneratorService = vastXmlGeneratorService;
            _groupServices = groupServices;
        }
        [HttpGet("GetGeoLocationFromIp")]
        public async Task<IActionResult> GetGeoLocationFromIp(string? ip, CancellationToken cancellationToken)
        {
            try
            {
                var ipAddress = ip ?? "8.8.8.8";
                var response = await _generalService.GetGeoLocationFromIpAsync(ipAddress, cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpGet("GenerateVastXmlAccordingVersion")]
        public async Task<IActionResult> GenerateVastXmlAccordingVersion(string Version, bool IsAudio, CancellationToken cancellationToken)
        {
            try
            {
                string scheme = HttpContext.Request.Scheme;
                string host = HttpContext.Request.Host.Value;
                string hostedUrl = $"{scheme}://{host}";

                string fileName = "explore_asia.mp4";

                if (IsAudio)
                    fileName = "champions_league.mp3";

                string filePath = $"/Music/{fileName}";

                var response = await _vastXmlGeneratorService.GenerateVastXmlAccordingVersionAsync(hostedUrl, IsAudio, filePath, Version, cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new VastResponse { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }

        [HttpGet("GetStreamServerListForAdmin")]
        public async Task<IActionResult> GetStreamServerListForAdmin(CancellationToken cancellationToken)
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

    }
}