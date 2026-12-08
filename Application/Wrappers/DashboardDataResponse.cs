using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Wrappers
{
    public class DashboardDataResponse
    {
        public ActiveSessionData ActiveSessions { get; set; }
        public object ConnectionHistory { get; set; }
        public object SessionStartsAllStream { get; set; }
        public object ServiceInfo { get; set; }
        public ListenerMetricsData ListenerMetrics { get; set; }
        public TopStationSummaryData TopStationSummary { get; set; }
    }

    public class ActiveSessionData
    {
        public int activeSessions { get; set; }
        public List<object> topMediaServices { get; set; }
    }

    public class ListenerMetricsData
    {
        public string totalListeningHours { get; set; }
        public string averageTimeSpentListening { get; set; }
        public double bounceRate { get; set; }
    }

    public class TopStationSummaryData
    {
        public List<object> services { get; set; }
    }

}
