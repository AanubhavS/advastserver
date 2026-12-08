using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations.Schema;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities
{
    public class MonetizeSchedules
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();

        public Guid MonetizeId { get; set; }

        public string Title { get; set; }

        public DateTime ScheduleDateTime { get; set; }

        public DateTime CreatedAt { get; set; }
    }
}
