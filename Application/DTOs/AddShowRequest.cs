namespace Application.DTOs
{
    public class AddShowRequest
    {
        public int ShowId { get; set; }
        public string ShowName { get; set; }
        public int ShowType { get; set; }
        public Guid ShowGroup { get; set; }
        public int Publisher { get; set; }
        public int Station { get; set; }
        public string ImageUrl { get; set; }
    }
}