namespace Application.DTOs
{
    public class ShowFilterRequestModel
    {
        public int? TypeId { get; set; }
        public Guid? GroupId { get; set; }
        public int? PublisherId { get; set; }
        public int? ShortBy { get; set; }
        public string? SearchText { get; set; }
    }
}