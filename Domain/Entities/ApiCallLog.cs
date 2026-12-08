using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities
{
    public class ApiCallLog
    {
        public int Id { get; set; }
        public string ApiName { get; set; }
        public string HttpMethod { get; set; }
        public string RequestUrl { get; set; }
        public string RequestQueryParams { get; set; }
        public string RequestBody { get; set; }
        public string ResponseBody { get; set; }
        public int StatusCode { get; set; }
        public DateTime RequestDateTime { get; set; }
        public DateTime ResponseDateTime { get; set; }
        public int ExecutionTimeMs { get; set; }
        public string? VastVersion { get; set; }
        public bool IsValid { get; set; } = true;
        public DateTime CreatedDate { get; set; } = DateTime.UtcNow;
    }
}
