using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities
{
	public class StationDetails
	{
		public int Id { get; set; }
		//public Guid Id { get; set; }  // Changed from int to Guid
		public string StationName { get; set; } = null!;
		public int? StationId { get; set; }
		public DateTime CreatedAt { get; set; }
		public long ConnectedSeconds { get; set; }
		public int Listenter { get; set; }
		public int PeakListenter { get; set; }

	}
}
