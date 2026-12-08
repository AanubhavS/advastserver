using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Wrappers
{
    public class MonetizeReportResponse
    {
        public decimal RevenueTotal { get; set; }
        public int InventoryTotal { get; set; }
        public double FillRateTotal { get; set; }
        public int ImpressionsTotal { get; set; }

        public List<string> Labels { get; set; }
        public List<decimal> Revenue { get; set; }
        public List<int> Inventory { get; set; }
        public List<double> FillRate { get; set; }
        public List<int> Impressions { get; set; }
    }

}
