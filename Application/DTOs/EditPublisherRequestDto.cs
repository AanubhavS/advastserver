namespace Application.DTOs
{
    public class EditPublisherRequestDto
    {
        public int Id { get; set; }
        public int? ChannelId { get; set; }
        public int? StationId { get; set; }
        public string? PublishersMetadata { get; set; }
    }
}
