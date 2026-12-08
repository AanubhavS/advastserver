using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities
{
    public class MountPoints
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string ServerName { get; set; }
        public string MountPoint { get; set; }
        public string Port { get; set; }
        public int Listeners { get; set; }
        public string Password { get; set; }
        public string Cid { get; set; }
        public bool IsActive { get; set; } = true;
        public DateTime CreatedAt { get; set; } = DateTime.Now;
        public DateTime UpdatedAt { get; set; } = DateTime.Now;
    }
}
