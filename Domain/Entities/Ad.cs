namespace Domain.Entities
{
    public class Ads
    {        public Guid Id { get; set; } = Guid.NewGuid();
        public int CampaignId { get; set; }
        public string Title { get; set; }
        public string MediaFileUrl { get; set; }
        public int DurationSeconds { get; set; }
        public string MimeType { get; set; } = "video/mp4";
        public string Delivery { get; set; } = "progressive";
        public bool IsActive { get; set; } = true;
        public int TimeRangeId { get; set; }
    }
}