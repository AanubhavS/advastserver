using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.DTOs
{
    public class AddScheduleShowRequest
    {
        public int ShowId { get; set; }
        public int ChannelId { get; set; }
        public TimeSpan StartTime { get; set; }
        public TimeSpan EndTime { get; set; }
        public int ScheduleDay { get; set; }
        public string ScheduleDayName { get; set; }
        public string ScheduleColor { get; set; }

    }
}
