using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AdServerWebApp.Controllers.ApiController
{
    [Authorize]
    [Route("api/[controller]")]
    [ApiController]
    public class AuthOnlyApiController : ControllerBase
    {
        public AuthOnlyApiController() { }
        [HttpGet("TestAuthOnlyApiController")]
        public async Task<IActionResult> TestAuthOnlyApiController(CancellationToken cancellationToken)
        {
            return Ok();
        }
    }
}