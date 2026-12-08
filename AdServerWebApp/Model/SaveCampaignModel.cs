namespace AdServerWebApp.Model
{
    public class CampaignModel
    {
        public string CampaignName { get; set; }
        public string CostType { get; set; }
        public decimal Cost { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public bool NoExpiration { get; set; }
        public int MaxImpressions { get; set; }
        public ICollection<CampaignClientModel> CampaignClients { get; set; }
        public ICollection<CampaignOptionModel> CampaignOptions { get; set; }
        public ICollection<SpotModel> Spots { get; set; }
    }

    public class CampaignClientModel
    {
        public string ClientName { get; set; }
        public string ContactName { get; set; }
        public string Email { get; set; }
        public string PhoneNumber { get; set; }
        public string Address { get; set; }
    }

    public class CampaignOptionModel
    {
        public string DestinationUrl { get; set; }
        public bool IsActive { get; set; }
    }

    public class SpotModel
    {
        public string SpotName { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public ICollection<SpotEventModel> SpotEvents { get; set; }
        public ICollection<SpotAllowedLocationModel> SpotAllowedLocations { get; set; }
        public ICollection<SpotRestrictedLocationModel> SpotRestrictedLocations { get; set; }
        public ICollection<SpotAudioFileModel> SpotAudioFiles { get; set; }
    }

    public class SpotEventModel
    {
        public DateTime EventDate { get; set; }
        public string TimeSlot { get; set; }
        public string Title { get; set; }
        public string AudioFileUrl { get; set; }
    }

    public class SpotAllowedLocationModel
    {
        public string LocationType { get; set; } // "centerPoint" or "zipCode"
        public string AddressOrZip { get; set; }
        public decimal? DistanceInMiles { get; set; }
    }

    public class SpotRestrictedLocationModel
    {
        public string LocationType { get; set; } // "resCenterPoint" or "resZipCode"
        public string AddressOrZip { get; set; }
        public decimal? DistanceInMiles { get; set; }
    }

    public class SpotAudioFileModel
    {
        public string FileName { get; set; }
        public string FilePath { get; set; }
        public decimal? FileSizeMB { get; set; }
    }

}
