using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities
{
	public class ListenerHistory
	{
		public Guid Id { get; set; }
		public string MountPoint { get; set; }
		public string ListenerId { get; set; }
		public DateTime LoginTime { get; set; }
		public DateTime? LogoutTime { get; set; }
		public long ConnectedSecond { get; set; }
		public string? UserAgent { get; set; }
		public string IpAddress { get; set; }
	}
}
