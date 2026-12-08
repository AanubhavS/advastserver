namespace Domain.Entities
{
    public class PublisherStationAndChannel
    {
        public int Id { get; set; }

        public int PublisherId { get; set; }

        public string PublishersMetadata { get; set; }

        public int StationId { get; set; }

        public int ChannelId { get; set; }
    }
}