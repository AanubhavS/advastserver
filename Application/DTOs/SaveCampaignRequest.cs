using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Text.Json.Serialization;
using System.Threading.Tasks;

namespace Application.DTOs
{
    
    public class AddCampaignRequest
    {
        public int CampaignId { get; set; }  // For update scenario
        public string CampaignName { get; set; }
        public string CostType { get; set; }  // CPM or CPC
        public decimal CostValue { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public bool NoExpiration { get; set; }
        public int MaxImpressions { get; set; }
        public int? StationId { get; set; }
        [JsonPropertyName("isPreRoll")]
        public bool IsPreRoll { get; set; }

        [JsonPropertyName("isMidRoll")]
        public bool IsMidRoll { get; set; }
    }
    public class AddClientRequest
    {
        public int ClientId { get; set; } // 0 for add, >0 for update
        public int CampaignId { get; set; }
        public string ClientName { get; set; }
        public string ContactName { get; set; }
        public string Email { get; set; }
        public string Phone { get; set; }
        public string Address { get; set; }
    }
    public class CreateSpotStep1Request
    {
        public int CampaignId { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public List<AddSpotEventRequest> Events { get; set; }
    }
    public class AddSpotEventRequest
    {
        public DateTime EventDate { get; set; }
        public string TimeSlot { get; set; }
        //public string? Title { get; set; }
    }
    public class SaveSpotDetailsRequest
    {
        public string SpotId { get; set; }
        public List<LocationDto> AllowedLocations { get; set; }
        public List<LocationDto> RestrictedLocations { get; set; }
        public List<AudioFileDto> AudioFiles { get; set; } = new();
        public List<AudioFileDto> ExistingAudioFiles { get; set; } = new(); // populate this from the frontend for existing
    }
    public class SaveAdditionalOptionsRequest
    {
        public int OptionId { get; set; }
        public int CampaignId { get; set; }
        public string DestinationUrl { get; set; }
        public bool ActiveType { get; set; } // 1 = Enabled, 0 = Disabled
    }
    public class AddSpotRequest
    {
        public int CampaignId { get; set; }
        public int SpotId { get; set; } // 0 for new spot, > 0 for updating an existing spot
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public List<AddSpotEventRequest> Events { get; set; }
        public List<AddSpotLocationRequest> AllowedLocations { get; set; }
        public List<AddSpotLocationRequest> RestrictedLocations { get; set; }
        public List<AddSpotAudioFileRequest> AudioFiles { get; set; }
    }
    public class AddSpotLocationRequest
    {
        public string LocationType { get; set; } // Allowed or Restricted
        public string AddressOrZip { get; set; }
        public decimal? DistanceInMiles { get; set; } // Only for centerPoint location type
    }
    public class AddSpotAudioFileRequest
    {
        public string FileName { get; set; }
        public string FilePath { get; set; }
    }
    
    //For fetching details of campaign
    public class CampaignDetailsDto
    {
        public CampaignDto Campaign { get; set; }
        public CampaignClientDto Client { get; set; }
        public CampaignOptionDto Option { get; set; }
        public List<SpotDto> Spots { get; set; }
    }
    public class CampaignDto
    {
        public int id { get; set; }
        public string CampaignName { get; set; }
        public string CostType { get; set; }
        public decimal CostValue { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public bool NoExpiration { get; set; }
        public int? MaxImpressions { get; set; }
        public int? StationId { get; set; }
        public bool IsPreRoll { get; set; } 
        public bool IsMidRoll { get; set; } 
    }
    public class CampaignClientDto
    {
        public int id { get; set; }
        public string ClientName { get; set; }
        public string ContactName { get; set; }
        public string Email { get; set; }
        public string PhoneNumber { get; set; }
        public string Address { get; set; }
    }
    public class CampaignOptionDto
    {
        public int id { get; set; }
        public string DestinationUrl { get; set; }
        public bool IsActive { get; set; }
    }
    public class SpotDto
    {
        public int SpotId { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public List<SpotEventDto> Events { get; set; } = new();
        public List<LocationDto> AllowedLocations { get; set; } = new();
        public List<LocationDto> RestrictedLocations { get; set; } = new();
        public List<AudioFileDto> AudioFiles { get; set; } = new();
    }
    public class SpotEventDto
    {
        public int id { get; set; }
        public DateTime EventDate { get; set; }
        public string TimeSlot { get; set; }
        public string Title { get; set; }
    }
    public class LocationDto
    {
        public int? id { get; set; }
        public string LocationType { get; set; }
        public string AddressOrZip { get; set; }
        public double? DistanceInMiles { get; set; }
        // Add Latitude and Longitude
        public decimal? Latitude { get; set; }
        public decimal? Longitude { get; set; }
    }
    public class AudioFileDto
    {
        public int? id { get; set; }
        public string FileName { get; set; }
        public string FilePath { get; set; }
        public string? Duration { get; set; }
        public decimal? Size { get; set; }
        public string? Type { get; set; }

    }
}
