using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities
{
    public class SpotAudioFile
    {
        public int Id { get; set; }
        public int SpotId { get; set; }
        public string FileName { get; set; }
        public string FilePath { get; set; }
        public string? Duration { get; set; }
        public decimal? Size { get; set; }
        public string? Type { get; set; }
        public DateTime CreatedDate { get; set; } = DateTime.Now;
        public DateTime? UpdatedDate { get; set; }
    }
}
