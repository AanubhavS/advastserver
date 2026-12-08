using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities
{
	public class StreamStationsMapping
	{
		public int Id { get; set; }
		public int StationId { get; set; }
		public int ServerId { get; set; }
		public bool IsActive { get; set; } = true;
	}
}
