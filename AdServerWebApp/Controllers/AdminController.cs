using Microsoft.AspNetCore.Mvc;

namespace AdServerWebApp.Controllers
{
    public class AdminController : Controller
    {
        public IActionResult Login()
        {
            return View();
        }
    }
}
