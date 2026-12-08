using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities
{
    public class VastTrackingLog
    {   
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid AdId { get; set; }         
        public string? EventName { get; set; }
        public string? ClientIp { get; set; }
        public string? UserAgent { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.Now;
    }

}
