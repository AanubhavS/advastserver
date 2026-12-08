using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities
{
    public class StreamServer
    {
        public int Id { get; set; }
        public string? ServerType { get; set; }
        public string ServerName { get; set; }
        public string? AudioQuality { get; set; }
        public int PortNumber { get; set; }
        public string? MountPoint { get; set; }
        public string? Password { get; set; }
        public bool IsActive { get; set; }
        public bool IsDeleted { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.Now;
        public DateTime? UpdatedAt { get; set; }
    }
}
