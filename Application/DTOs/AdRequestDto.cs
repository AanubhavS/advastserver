namespace Application.DTOs
{
    public class AdRequestDto
    {
        public string PublisherId { get; set; } = string.Empty;
        public string ContentId { get; set; } = string.Empty;
        public string Position { get; set; } = string.Empty;
        public string UserAgent { get; set; } = string.Empty;
        public string IP { get; set; } = string.Empty;
        public string PlayerSize { get; set; } = string.Empty;
    }
	public class GeoDto
	{
		public double Lat { get; set; }
		public double Long { get; set; }
		public double CenterLat{ get; set; }
		public double CenterLong { get; set; }
		public double Distance { get; set; } 
		
	}
}
