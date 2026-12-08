using Microsoft.AspNetCore.Mvc;

namespace AdServerWebApp.Controllers
{
    public class MediaManagerController : Controller
    {
        public IActionResult AddShow()
        {
            return View();
        }
        public IActionResult MediaManager()
        {
            return View();
        }
        public IActionResult AddMediaFiles()
        {
            return View();
        }
		public IActionResult Monetize()
		{
			return View();
		}
        public IActionResult MonetizeSettings()
        {
            return View();
        }
        public IActionResult MonetizeReport()
        {
            return View();
        }
        public IActionResult SoundExchangeReport()
        {
            return View();
        }
    }
}