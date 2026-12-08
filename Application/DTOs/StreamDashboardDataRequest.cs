using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.DTOs
{
    public class StreamDashboardDataRequest
    {
        public List<string> StationNames { get; set; } = new List<string>();
        public List<string> MountPoints { get; set; } = new List<string>();
        public int ClientOffsetMinutes { get; set; }
    }
    public class MainDashboardRequest
    {
        public List<string>? StationNames { get; set; }
        public List<string>? MountPoints { get; set; }
        public int ClientOffsetMinutes { get; set; } = 0;
    }
    public class ClockDataRequest
    {
        public List<string> StationNames { get; set; } = new List<string>();
        public List<string> MountPoints { get; set; } = new List<string>();
    }
}
