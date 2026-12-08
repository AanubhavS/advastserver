

namespace Application.DTOs
{
    public class UpdateScheduleShowRequest
    {
        public int Id { get; set; }
        public int ShowId { get; set; }
        public int ChannelId { get; set; }
        public TimeSpan StartTime { get; set; }
        public TimeSpan EndTime { get; set; }
        public int ScheduleDay { get; set; }
        public string ScheduleDayName { get; set; }
        public string ScheduleColor { get; set; }
    }
}
