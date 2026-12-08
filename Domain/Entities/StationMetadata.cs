using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities
{
    public class StationMetadata
    {
        public Guid Id { get; set; }
        public string MountPoint { get; set; }
        public string RawMeta { get; set; }
        public int? Listeners { get; set; }
        public DateTime? StartTime { get; set; }
        public DateTime? EndTime { get; set; }
        public long? DurationSeconds { get; set; }
        public double? TLH { get; set; }
        public DateTime? CreatedAt { get; set; }
        public DateTime? LastCheckedAt { get; set; }
    }
}
