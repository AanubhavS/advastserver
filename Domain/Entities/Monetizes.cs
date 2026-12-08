using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities
{
    public class Monetizes
    {
        [Key]
        public Guid Id { get; set; } = Guid.NewGuid();

        public string MonetizeName { get; set; }

        public int AdvertiserId { get; set; }

        public bool GenerateReport { get; set; }

        public int ImpressionsId { get; set; }


        public string ECPM { get; set; }

        public int PacingId { get; set; }

        public int ShowId { get; set; }
        public string PositionId { get; set; }


        public string DevicesId { get; set; }

        public string MonetizeFileName { get; set; }


        public DateTime CreatedAt { get; set; } = DateTime.Now;
    }
}
