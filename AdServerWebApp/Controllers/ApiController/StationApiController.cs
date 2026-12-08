using Application.DTOs;
using Application.Interface;
using Application.Wrappers;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace AdServerWebApp.Controllers.ApiController
{
	[Route("api/[controller]")]
	[ApiController]
	public class StationApiController : ControllerBase
	{
		private readonly IAccountService _accountService;
		private readonly IUserService _userService;
		private readonly IGroupServices _groupServices;
		private readonly IStationService _stationService;
		public StationApiController(IAccountService accountService, IUserService userService, IGroupServices groupServices, IStationService stationService)
		{
			_accountService = accountService;
			_userService = userService;
			_groupServices = groupServices;
			_stationService = stationService;
		}
		[HttpPost("GetGroupDetailsById")]
		public async Task<IActionResult> GetGroupDetailsById([FromQuery] Guid? GroupId, [FromQuery] int StationId)
		{
			try
			{
				ResponseData rEntity = new ResponseData();
				rEntity = await _userService.GetGroupDetailsByIdAsync(GroupId, StationId);
				return StatusCode(rEntity.StatusCode, rEntity);
			}
			catch (Exception ex)
			{
				var response = new ResponseData { StatusCode = 500, Message = ex.Message };
				return StatusCode(response.StatusCode, response);
			}
		}
        [HttpPost("GetServerDetails")]
        public async Task<IActionResult> GetServerDetails([FromQuery] int StationId)
        {
            try
            {
                ResponseData rEntity = new ResponseData();
                rEntity = await _stationService.GetServerDetails(StationId);
                return StatusCode(rEntity.StatusCode, rEntity);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpPost("MapServerToStation")]
        public async Task<IActionResult> MapServerToStation([FromForm] ServerMapDTO model)
        {
            try
            {
                ResponseData rEntity = new ResponseData();
                rEntity = await _stationService.MapServerToStation(model);
                return StatusCode(rEntity.StatusCode, rEntity);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
    }
}
