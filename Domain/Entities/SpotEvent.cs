using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities
{
    public class SpotEvent
    {
        public int Id { get; set; }
        public int SpotId { get; set; }
        public DateTime EventDate { get; set; }
        public string TimeSlot { get; set; }
        public string? Title { get; set; }
        public DateTime CreatedDate { get; set; } = DateTime.Now;
        public DateTime? UpdatedDate { get; set; }
    }
}
