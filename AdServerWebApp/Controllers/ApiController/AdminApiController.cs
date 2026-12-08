using Application.DTOs;
using Application.Interface;
using Application.Wrappers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AdServerWebApp.Controllers.ApiController
{
    [Authorize(Policy = "OnlyAdminRoles")]
    [Route("api/[controller]")]
    [ApiController]
    public class AdminApiController : ControllerBase
    {
        private readonly IAccountService _accountService;
        private readonly IUserService _userService;
        private readonly IGroupServices _groupServices;
        public AdminApiController(IAccountService accountService, IUserService userService, IGroupServices groupServices)
        {
            _accountService = accountService;
            _userService = userService;
            _groupServices = groupServices;
        }
        [HttpPost("CreateUser")]
        public async Task<IActionResult> CreateUser([FromForm] RegisterRequest registerRequest, CancellationToken cancellationToken)
        {
            try
            {
                ResponseData rEntity = new ResponseData();
                rEntity = await _accountService.CreateUserAsync(registerRequest, cancellationToken);
                return StatusCode(rEntity.StatusCode, rEntity);
            }
            catch (Exception ex) { var response = new ResponseData { StatusCode = 500, Message = ex.Message }; return StatusCode(response.StatusCode, response); }
        }
        [HttpPost("GetUserDetailsById")]
        public async Task<IActionResult> GetUserDetailsById([FromQuery] string UserId)
        {
            try
            {
                ResponseData rEntity = new ResponseData();
                rEntity = await _userService.GetUserDetailsByIdAsync(UserId);
                return StatusCode(rEntity.StatusCode, rEntity);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpPost("EditUser")]
        public async Task<IActionResult> EditUser([FromForm] EditUserRequest request, CancellationToken cancellationToken)
        {
            try
            {
                var response = await _userService.UpdateUserDetailsByIdAsync(request, cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpPost("ChangeUserPasswordByAdmin")]
        public async Task<IActionResult> ChangeUserPasswordByAdmin([FromForm] string UserId, [FromForm] string Password, CancellationToken cancellationToken)
        {
            try
            {
                var response = await _accountService.ChangeUserPasswordByAdminAsync(UserId, Password, cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpPost("RemoveUser")]
        public async Task<IActionResult> RemoveUser([FromQuery] string UserId, CancellationToken cancellationToken)
        {
            try
            {
                var response = await _accountService.RemoveUser(UserId, cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpGet("GetGroupList")]
        public async Task<IActionResult> GetGroupList(CancellationToken cancellationToken)
        {
            try
            {
                var response = await _groupServices.GetGroupListAsync(cancellationToken);
                return StatusCode(response.StatusCode, response);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
                //throw;
            }
        }
        [HttpPost("GetGroupDetailsById")]
        public async Task<IActionResult> GetGroupDetailsById([FromQuery] Guid GroupId)
        {
            try
            {
                ResponseData rEntity = new ResponseData();
                rEntity = await _groupServices.GetGroupDetailsByIdAsync(GroupId);
                return StatusCode(rEntity.StatusCode, rEntity);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }        
        [HttpPost("DeleteGroup")]
        public async Task<IActionResult> DeleteGroup([FromQuery] Guid GroupId)
        {
            try
            {
                ResponseData rEntity = new ResponseData();
                rEntity = await _groupServices.DeleteGroup(GroupId);
                return StatusCode(rEntity.StatusCode, rEntity);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpPost("AddUpdateGroup")]
        public async Task<IActionResult> AddUpdateGroup([FromForm] GroupRoleRequest request)
        {
            try
            {
                ResponseData rEntity = new ResponseData();
                rEntity = await _groupServices.AddUpdateGroup(request);
                return StatusCode(rEntity.StatusCode, rEntity);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpPost("GetLevelDetailsById")]
        public async Task<IActionResult> GetLevelDetailsById([FromQuery] string RoleId)
        {
            try
            {
                ResponseData rEntity = new ResponseData();
                rEntity = await _accountService.GetLevelDetailsByIdAsync(RoleId);
                return StatusCode(rEntity.StatusCode, rEntity);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpPost("DeleteLevel")]
        public async Task<IActionResult> DeleteLevel([FromQuery] string LevelId, [FromQuery] bool IsForce)
        {
            try
            {
                ResponseData rEntity = new ResponseData();
                rEntity = await _accountService.DeleteLevelAsync(LevelId, IsForce);
                return StatusCode(rEntity.StatusCode, rEntity);
            }
            catch (Exception ex)
            {
                var response = new ResponseData { StatusCode = 500, Message = ex.Message };
                return StatusCode(response.StatusCode, response);
            }
        }
        [HttpPost("AddUpdateLevel")]
        public async Task<IActionResult> AddUpdateLevel([FromForm] RoleRequest request, CancellationToken cancellationToken)
        {
            try
            {
                ResponseData rEntity = new ResponseData();
                rEntity = await _accountService.AddUpdateLevelAsync(request, cancellationToken);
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