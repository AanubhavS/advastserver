namespace Domain.Entities
{
    public class Publishers
    {
        public int Id { get; set; }
        public string Name { get; set; }
        public string? Domain { get; set; }
        public int? PublisherOrder { get; set; } = 0;
        public bool IsActive { get; set; } = true;
    }
}