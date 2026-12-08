using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.DTOs
{
    public class VastRequestModel
    {
        public string VastVersion { get; set; }
        public string AdSystem { get; set; }
        public string AdTitle { get; set; }
        public string ErrorUrl { get; set; }
        public string ImpressionUrl { get; set; }
        public string TrackingStartUrl { get; set; }
        public string? SkipOffset { get; set; }
        public string? Advertiser { get; set; }

        // NEW: A list of ads instead of single ad fields
        public List<VastAdModel> Ads { get; set; } = new List<VastAdModel>();
    }

    public class VastAdModel
    {
        public string Duration { get; set; }
        public string MediaFileUrl { get; set; }
        public string MediaType { get; set; }
        public string MediaWidth { get; set; }
        public string MediaHeight { get; set; }
    }
}

