using Application.DTOs;
using Application.Interface;
using Application.Wrappers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AdServerWebApp.Controllers.ApiController
{
    [AllowAnonymous]
    [Route("api/[controller]")]
    [ApiController]
    public class AuthApiController : ControllerBase
    {
        private readonly IAccountService _accountService;
        private readonly ITokenRevocationConfig _tokenRevocationConfig;
        public AuthApiController(IAccountService accountService, ITokenRevocationConfig tokenRevocationConfig)
        {
            _accountService = accountService;
            _tokenRevocationConfig = tokenRevocationConfig;
        }
        [HttpPost("AuthenticateAdmin")]
        public async Task<IActionResult> AuthenticateAdmin([FromForm] AuthenticationRequest registerModel)
        {
            try
            {
                ResponseData rEntity = new ResponseData();
                rEntity = await _accountService.AuthenticateAdminAsync(registerModel);
                return StatusCode(rEntity.StatusCode, rEntity);
            }
            catch (Exception ex) { var response = new ResponseData { StatusCode = 500, Message = ex.Message }; return StatusCode(response.StatusCode, response); }
        }
        [HttpPost("AuthenticateUser")]
        public async Task<IActionResult> AuthenticateUser([FromForm] AuthenticationRequest registerModel)
        {
            try
            {
                ResponseData rEntity = new ResponseData();
                rEntity = await _accountService.AuthenticateUserAsync(registerModel);
                return StatusCode(rEntity.StatusCode, rEntity);
            }
            catch (Exception ex) { var response = new ResponseData { StatusCode = 500, Message = ex.Message }; return StatusCode(response.StatusCode, response); }
        }
        [HttpGet("logout")]
        public async Task<IActionResult> Logout()
        {
            try
            {
                ResponseData rEntity = new ResponseData();
                rEntity.StatusCode = 201;
                rEntity.Message = "Token is missing";
                var token = Request.Headers["Authorization"].ToString().Replace("Bearer ", "");
                if (!string.IsNullOrEmpty(token))
                {
                    var isRevoked = await _tokenRevocationConfig.RevokeToken(token);
                    rEntity.Message = "Token revocation failed";
                    if (isRevoked)
                    {
                        rEntity.StatusCode = 200;
                        rEntity.Message = "Logged out successfully";
                    }
                }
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