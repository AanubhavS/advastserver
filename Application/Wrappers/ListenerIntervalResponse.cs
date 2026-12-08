
namespace Application.Wrappers
{
    public class ListenerIntervalResponse
    {
        public string TimeLabel { get; set; } 
        public int ListenerCount { get; set; }
        public string? BarColor { get; set; }
        public string? ShowName { get; set; }
    }
    public class ListenerIntervalResponse2
    {
        public string Date { get; set; }
        public List<ListenerIntervalResponse> Listeners { get; set; } = new List<ListenerIntervalResponse>();
    }
}
