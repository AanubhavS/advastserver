using Application.DTOs;
using Application.Interface;
using Application.Wrappers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace AdServerWebApp.Controllers.ApiController
{
    [Authorize]
    [Route("api/[controller]")]
    [ApiController]
    public class PublisherApiController : ControllerBase
    {
        private readonly IPublisherService _publisherService;
        public PublisherApiController(IPublisherService publisherService)
        {
            _publisherService = publisherService;
        }
        [HttpGet("GetAllPublisher")]
        public async Task<IActionResult> GetAllPublisher(CancellationToken cancellationToken)
        {
            try
            {
                var response = await _publisherService.GetAllPublisherAsync(cancellationToken);
                if (response.StatusCode == 200)
                {
                    return Ok(response);
                }
                else
                {
                    return NotFound(response);
                }
            }
            catch (Exception ex)
            {
                return StatusCode(StatusCodes.Status500InternalServerError, new { Message = ex.Message });
            }
        }
        [HttpGet("GetAllInitializationType")]
        public async Task<IActionResult> GetAllInitializationType(CancellationToken cancellationToken)
        {
            try
            {
                var response = await _publisherService.GetAllInitializationTypeAsync(cancellationToken);
                if (response.StatusCode == 200)
                {
                    return Ok(response);
                }
                else
                {
                    return NotFound(response);
                }
            }
            catch (Exception ex)
            {
                return StatusCode(StatusCodes.Status500InternalServerError, new { Message = ex.Message });
            }
        }
        [HttpGet("GetTimeUnits")]
        public async Task<IActionResult> GetTimeUnits(CancellationToken cancellationToken)
        {
            try
            {
                var response = await _publisherService.GetTimeUnitsAsync(cancellationToken);
                if (response.StatusCode == 200)
                {
                    return Ok(response);
                }
                else
                {
                    return NotFound(response);
                }
            }
            catch (Exception ex)
            {
                return StatusCode(StatusCodes.Status500InternalServerError, new { Message = ex.Message });
            }
        }
        [HttpPost("EnableDisablePublisher")]
        public async Task<IActionResult> EnableDisablePublisher([FromForm] EnableDisablePublisherRequestDto request, CancellationToken cancellationToken)
        {
            try
            {
                var response = await _publisherService.EnableDisablePublisherAsync(request, cancellationToken);
                if (response.StatusCode == 200)
                {
                    return Ok(response);
                }
                else
                {
                    return NotFound(response);
                }
            }
            catch (Exception ex)
            {
                return StatusCode(StatusCodes.Status500InternalServerError, new { Message = ex.Message });
            }
        }

        [HttpPost("CreateOrUpdateInsertionConfiguration")]
        public async Task<IActionResult> CreateOrUpdateInsertionConfiguration([FromForm] AdInsertionConfigurationRequestDto request, CancellationToken cancellationToken)
        {
            try
            {
                var response = await _publisherService.CreateOrUpdateInsertionConfigurationAsync(request, cancellationToken);
                if (response.StatusCode == 200)
                {
                    return Ok(response);
                }
                else
                {
                    return NotFound(response);
                }
            }
            catch (Exception ex)
            {
                return StatusCode(StatusCodes.Status500InternalServerError, new { Message = ex.Message });
            }
        }
        [HttpGet("GetAdInsertionConfiguration")]
        public async Task<IActionResult> GetAdInsertionConfiguration([FromQuery]int StationId, CancellationToken cancellationToken)
        {
            try
            {
                var response = await _publisherService.GetAdInsertionConfigurationAsync(StationId, cancellationToken);
                if (response.StatusCode == 200)
                {
                    return Ok(response);
                }
                else
                {
                    return NotFound(response);
                }
            }
            catch (Exception ex)
            {
                return StatusCode(StatusCodes.Status500InternalServerError, new { Message = ex.Message });
            }
        }
        [HttpPost("EditPublisher")]
        public async Task<IActionResult> EditPublisher([FromForm] EditPublisherRequestDto request, CancellationToken cancellationToken)
        {
            try
            {
                var response = await _publisherService.EditPublisherAsync(request, cancellationToken);

                return Ok(response);

            }
            catch (Exception ex)
            {
                return StatusCode(StatusCodes.Status500InternalServerError, new { Message = ex.Message });
            }
        }
        [HttpPost("GetPublisherById")]
        public async Task<IActionResult> GetPublisherById([FromForm] int id, [FromForm] int StationId, CancellationToken cancellationToken)
        {
            try
            {
                var response = await _publisherService.GetPublisherByIdAsync(id, StationId, cancellationToken);
                return Ok(response);
            }
            catch (Exception ex)
            {
                return StatusCode(StatusCodes.Status500InternalServerError, new { Message = ex.Message });
            }
        }
        [HttpPost("UpdatePublisherOrder")]
        public async Task<IActionResult> UpdatePublisherOrder([FromForm] PublisherOrderListForm request, CancellationToken cancellationToken)
        {
            try
            {
                var response = await _publisherService.UpdatePublisherOrderAsync(request.Publishers, cancellationToken);
                if (response.StatusCode == 200)
                {
                    return Ok(response);
                }
                else
                {
                    return NotFound(response);
                }
            }
            catch (Exception ex)
            {
                return StatusCode(StatusCodes.Status500InternalServerError, new { Message = ex.Message });
            }
        }
        [HttpPost("AddNewPublisher")]
        public async Task<IActionResult> AddNewPublisher([FromForm] string name, [FromForm] int stationId, CancellationToken cancellationToken)
        {
            try
            {
                ResponseData response = new();
                if (stationId < 0)
                {
                    response.StatusCode = 201;
                    response.Message = "Station not found";
                    return StatusCode(response.StatusCode, response);
                }
                response = await _publisherService.AddNewPublisherAsync(name, stationId, cancellationToken);
                if (response.StatusCode == 200)
                {
                    return Ok(response);
                }
                else
                {
                    return NotFound(response);
                }
            }
            catch (Exception ex)
            {
                return StatusCode(StatusCodes.Status500InternalServerError, new { Message = ex.Message });
            }
        }
    }
}
