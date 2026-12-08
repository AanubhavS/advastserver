using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities
{
    public class Campaigns
    {
        public int Id { get; set; }

        public int PublisherId { get; set; }

        public string CampaignName { get; set; }

        public DateTime? StartDate { get; set; }

        public DateTime? EndDate { get; set; }

        public string SchemaDefinition { get; set; } = "vast4.2";

        public bool IsActive { get; set; } = true;
		public int? StationId { get; set; }


	}

}
