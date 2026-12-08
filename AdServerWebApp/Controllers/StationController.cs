using Microsoft.AspNetCore.Mvc;

namespace AdServerWebApp.Controllers
{
    public class StationController : Controller
    {
        public IActionResult StationManagement()
        {
            return View();
        }
        public IActionResult AddStation()
        {
            return View();
        }
		public IActionResult EditStation()
		{
			return View();
		}
	}
}
