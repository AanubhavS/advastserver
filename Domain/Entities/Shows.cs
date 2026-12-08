namespace Domain.Entities
{
    public class Shows
    {
        public int Id { get; set; }
        public string ShowName { get; set; }
        public int ShowTypeId { get; set; }
        public Guid UserGroupId { get; set; }
        public int PublisherId { get; set; }
        public int StationId { get; set; }
        public string ShowBanner { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.Now;
        public DateTime? UpdatedAt { get; set; }
    }
}
