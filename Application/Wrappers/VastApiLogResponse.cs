using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Wrappers
{
    public class VastApiLogResponse
    {
        public int Id { get; set; }
        public int StatusCode { get; set; }
        public DateTime? RequestDateTime { get; set; }
        public DateTime? ResponseDateTime { get; set; }
        public int ExecutionTimeMs { get; set; }
        public string? VastVersion { get; set; }  
        public bool IsValid { get; set; }       
    }

}
