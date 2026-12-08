using Microsoft.AspNetCore.Mvc;

namespace AdServerWebApp.Controllers
{
    public class PublisherController : Controller
    {
        public IActionResult PublisherSetting()
        {
            return View();
        }
    }
}
