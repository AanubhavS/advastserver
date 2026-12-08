using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Wrappers
{
    public class MountPointModel
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string? ServerName { get; set; }
        public string? Port { get; set; }
        public string MountPoint { get; set; } = "";
        public int Listeners { get; set; }
        public string? Password { get; set; }
        public string? Cid { get; set; }
        public bool IsActive { get; set; } = true;
        public DateTime CreatedAt { get; set; } = DateTime.Now;
        public DateTime UpdatedAt { get; set; } = DateTime.Now;
    }

    public class MountPointApiDto
    {
        public string Cid { get; set; }
        public int Listeners { get; set; }
        public string Mount { get; set; }
        public string Password { get; set; }
        public object Port { get; set; }
    }
}
