using Application.Interface;
using Application.Wrappers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AdServerWebApp.Controllers.ApiController
{
    [Authorize(Policy = "OnlyAdminRoles")]
    [ApiController]
    [Route("api/[controller]")]
    public class GeoLocatorController : ControllerBase
    {
        private readonly IGeoLocatorService _geoLocatorService;

        public GeoLocatorController(IGeoLocatorService geoLocatorService)
        {
            _geoLocatorService = geoLocatorService;
        }

        [HttpGet("locate")]
        public async Task<IActionResult> Locate([FromQuery] string input, CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(input))
                return BadRequest("Input is required.");

            try
            {
                var result = await _geoLocatorService.GetLocationAsync(input, cancellationToken);

                if (result == null)
                    return NotFound("Location data not found.");

                return Ok(result);
            }
            catch (Exception)
            {
                return StatusCode(500, "An unexpected error occurred while processing the location.");
            }
        }

        [HttpGet("reverse-locate")]
        public async Task<IActionResult> ReverseLocate([FromQuery] double lat, [FromQuery] double lon, CancellationToken cancellationToken)
        {
            if (lat == 0 || lon == 0)
                return BadRequest("Latitude and Longitude are required.");

            try
            {
                var result = await _geoLocatorService.GetLocationByLatLongAsync(lat, lon, cancellationToken);

                if (result == null)
                    return NotFound("Location data not found for provided coordinates.");

                return Ok(result);
            }
            catch (Exception)
            {
                return StatusCode(500, "An unexpected error occurred while processing the location.");
            }
        }
        
        [HttpGet("getspot")]
        public async Task<IActionResult> GetSpot([FromQuery] int campaignId, [FromQuery] decimal? lat, [FromQuery] decimal? lon, CancellationToken cancellationToken)
        {
            if (campaignId <= 0)
                return BadRequest("CampaignId is required.");

            if (lat == null || lon == null)
                return BadRequest("Latitude and Longitude are required.");

            try
            {
                var result = await _geoLocatorService.GetSpotByLocationAsync(campaignId, lat.Value, lon.Value, cancellationToken);

                if (result == null)
                    return NotFound("No spot found for the given data.");

                return Ok(result);
            }
            catch (Exception)
            {
                return StatusCode(500, "An unexpected error occurred while processing the request.");
            }
        }
        

    }
}
