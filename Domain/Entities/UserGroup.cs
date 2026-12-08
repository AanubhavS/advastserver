namespace Domain.Entities
{
    public class UserGroup
    {
        public Guid Id { get; set; }
        public string Name { get; set; }
        public bool AllowPodcast { get; set; }
        public bool AllowStream { get; set; }
        public bool AllowInternalAdManagement { get; set; }
        public bool IsActive { get; set; } = true;
    }
}
