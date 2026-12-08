namespace Application.Wrappers
{
    public class GroupListResponse
    {
        public Guid Id { get; set; }
        public string Name { get; set; }
        public string AdManagement { get; set; }
        public int Streams { get; set; } = 0;
        public int Podcasts { get; set; } = 0;
    }
}
