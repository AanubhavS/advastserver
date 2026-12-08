using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities
{
    public class SpotRestrictedLocation
    {
        public int Id { get; set; }
        public int SpotId { get; set; }
        public string LocationType { get; set; }
        public string AddressOrZip { get; set; }
        public decimal? DistanceInMiles { get; set; }
        // Add Latitude and Longitude
        public decimal? Latitude { get; set; }
        public decimal? Longitude { get; set; }
        public DateTime CreatedDate { get; set; } = DateTime.Now;
        public DateTime? UpdatedDate { get; set; }
    }
}
