
namespace Application.DTOs
{
    public class ShowListenerRequest
    {
        public int? ShowId { get; set; }
        public int? ChannelId { get; set; }
        public string ChannelMountPoint { get; set; }
        public DateTime? startDateTime { get; set; }
    }
}
