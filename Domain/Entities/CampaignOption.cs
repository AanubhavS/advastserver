using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities
{
    public class CampaignOption
    {
        public int Id { get; set; }
        public int CampaignId { get; set; }
        public string DestinationUrl { get; set; }
        public bool IsActive { get; set; } = true;
        public DateTime CreatedDate { get; set; } = DateTime.Now;
        public DateTime? UpdatedDate { get; set; }
    }


    

    public class StationStats
    {
        public int Id { get; set; }
        public int StationDetailsId { get; set; }
        //public Guid Id { get; set; }  // Changed from int to Guid
        //public Guid StationDetailsId { get; set; }  // Changed from int to Guid
        public int? StationId { get; set; }
        public string? ActiveSessions { get; set; }
        public string? SessionStarts { get; set; }
        public string? TotalListeningHour { get; set; }
        public string? BounceRate { get; set; }
        public string? AverageTimeSpentListening { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class StationListenerHistory
    {
        public int Id { get; set; }
        public int StationDetailsId { get; set; }
        //public Guid Id { get; set; }  // Changed from int to Guid
        //public Guid StationDetailsId { get; set; }  // Changed from int to Guid
        public int? StationId { get; set; }
        public string? ListenerLabel { get; set; }
        public string? ListenerData { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class StationNowStatus
    {
        public int Id { get; set; }
        public int StationDetailsId { get; set; }
        //public Guid Id { get; set; }  // Changed from int to Guid
        //public Guid StationDetailsId { get; set; }  // Changed from int to Guid
        public int? StationId { get; set; }
        public bool Status { get; set; }

        // Now Playing Info
        public string? Track { get; set; }
        public string? Artist { get; set; }
        public string? Cover { get; set; }

        // Broadcasting Info
        public bool IsBroadcasting { get; set; }

        public DateTime CreatedAt { get; set; }
    }

}
