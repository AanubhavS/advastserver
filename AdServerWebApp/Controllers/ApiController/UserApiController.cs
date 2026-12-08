using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AdServerWebApp.Controllers.ApiController
{
    [Authorize(Policy = "ExcludeAdminRoles")]
    [Route("api/[controller]")]
    [ApiController]
    public class UserApiController : ControllerBase
    {
        public UserApiController() { }
        [HttpGet("TestUserApiController")]
        public async Task<IActionResult> TestUserApiController(CancellationToken cancellationToken)
        {
            return Ok();
        }
    }
}
