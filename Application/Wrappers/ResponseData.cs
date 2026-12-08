namespace Application.Wrappers
{
    public class ResponseData
    {
        public int StatusCode { get; set; }
        public string Id { get; set; } = string.Empty;
        public string Message { get; set; } = string.Empty;
        public object Entity { get; set; } = string.Empty;
        public string Token { get; set; } = string.Empty;
    }
    public class VastResponse
    {
        public bool IsSuccess { get; set; } = false;
        public string Message { get; set; } = string.Empty;
        public int StatusCode { get; set; } = 201;
        public string XmlContent { get; set; } = "";
        public string VastVersion { get; set; } = "4.2";
    }
    public class SpotResponseData
    {
        public int StatusCode { get; set; }
        public string Message { get; set; } = string.Empty;
        public object Entity { get; set; } = string.Empty;

    }
    public class VastBatchResponse
    {
        public bool IsSuccess { get; set; }
        public int StatusCode { get; set; }
        public string Message { get; set; } = "";
        public List<string> MediaUrls { get; set; } = new();
        public string? Xml_Text { get; set; }
        public List<CampaignVastResult> CampaignResults { get; set; } = new();
    }
	public class VastBatchResponse1
	{
		public bool IsSuccess { get; set; }
		public int StatusCode { get; set; }
		public string Message { get; set; } = "";
		public List<string> MediaUrls { get; set; } = new();
	}
    public class VastBatchResponse2
    {
        public bool IsSuccess { get; set; }
        public int StatusCode { get; set; }
        public string Message { get; set; } = string.Empty;
        public List<string> MediaUrls { get; set; } = new();

        // New fields
        public int status_code => StatusCode; // alias for clarity
        public string? text { get; set; }
    }

    public class CampaignVastResult
    {
        public int CampaignId { get; set; }
        public bool IsSuccess { get; set; }
        public int StatusCode { get; set; }
        public string Message { get; set; } = "";
    }
}