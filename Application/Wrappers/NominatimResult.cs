namespace Application.Wrappers
{
    using System.Text.Json.Serialization;
    public class NominatimResult
    {
        [JsonPropertyName("display_name")]
        public string DisplayName { get; set; }

        [JsonPropertyName("lat")]
        public string Lat { get; set; }

        [JsonPropertyName("lon")]
        public string Lon { get; set; }

        [JsonPropertyName("address")]
        public Address Address { get; set; }
    }
    public class Address
    {
        [JsonPropertyName("state")]
        public string State { get; set; }

        [JsonPropertyName("country")]
        public string Country { get; set; }
    }
}
