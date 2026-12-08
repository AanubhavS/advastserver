using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.DTOs
{
	public class StationCumulativeData
	{
		public double TotalListeningHoursCumulative { get; set; }
		public double AverageListeningMinutes { get; set; }
		public int SessionStarts { get; set; }
		public double BounceRate { get; set; }
		public int ActiveSessions { get; set; }
	}
}
