using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities
{
    public class MonetizeReport
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public DateTime CreatedAt { get; set; } = DateTime.Now;

        public string Channel { get; set; }
        public int Impressions { get; set; }
        public string LTR { get; set; }
        public int PaidImpressions { get; set; }
        public int AdInventory { get; set; }
        public int AdsRequested { get; set; }
        public string FillRate { get; set; }
        public string SellThroughRate { get; set; }
        public int AdBreaks { get; set; }
        public int AdsServed { get; set; }
        public decimal PublisherRevenue { get; set; }
        public decimal AdsRequestedeCPM { get; set; }
        public decimal eCPM { get; set; }
        public int? SourceFileId { get; set; }
    }

}
