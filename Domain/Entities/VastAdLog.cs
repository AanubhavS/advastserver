using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities
{
    public class VastAdLog
    {
        public Guid Id { get; set; } = Guid.NewGuid(); 
        public Guid AdId { get; set; }               
        public int CampaignId { get; set; }          
        public string? AdTitle { get; set; }
        public string? Duration { get; set; }         
        public string? MediaType { get; set; }
        public string? FilePath { get; set; }
        public string? ClientIP { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.Now;
    }

}
