namespace Domain.Entities
{
    public class TimeRange
    {
        public int Id { get; set; }
        public string? LabelName { get; set; }
        public TimeSpan FromTime { get; set; }
        public TimeSpan ToTime { get; set; }
        public DateTime CreatedAt { get; set; }
        public bool IsActive { get; set; }
    }
}