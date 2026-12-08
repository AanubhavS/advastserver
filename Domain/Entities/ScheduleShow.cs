
namespace Domain.Entities
{
    public class ScheduleShow
    {
       
        public int Id { get; set; }
       
        public int ShowId { get; set; }

        public int StationId { get; set; }

        public TimeSpan StartTime { get; set; }

        public TimeSpan EndTime { get; set; }

        public string ScheduleColour { get; set; }

        public int ScheduleDayId { get; set; }

        public string? ScheduleDayName { get; set; }
    }
}
