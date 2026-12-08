using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities
{
	public class StationLog
	{
		public Guid Id { get; set; } = Guid.NewGuid();

		public string MountPoint { get; set; }

		public DateTime StartTime { get; set; }

		public DateTime? EndTime { get; set; }

		public long? DurationSeconds { get; set; }

		public bool IsActive { get; set; } = true;

		public bool HasMetadata { get; set; } = false;

		public DateTime LastChecked { get; set; } = DateTime.Now;

		public DateTime CreatedAt { get; set; } = DateTime.Now;
	}
}
