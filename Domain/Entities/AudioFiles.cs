using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities
{
    public class AudioFiles
    {
        public Guid Id { get; set; }
        public string AudioName { get; set; }
        public string Size { get; set; }
        public string? Type { get; set; }
        public DateTime CreatedAt { get; set; }
        public string AudioUrl { get; set; }
        public string Duration { get; set; }
    }
}
