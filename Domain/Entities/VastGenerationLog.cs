using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities
{
    public class VastGenerationLog
    {
        public Guid Id { get; set; }
        public string ClientIp { get; set; } = string.Empty;
        public string MountPoint { get; set; } = string.Empty;
        public int? StationId { get; set; }
        public int? CampaignId { get; set; }
        public bool IsDefault { get; set; }
        public bool IsSuccess { get; set; }
        public string? Message { get; set; }
        public string? XmlContent { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.Now;
    }
}
