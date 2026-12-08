using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;

namespace Application.Wrappers
{
    public class MonetizeResponse
    {
        public Guid Id { get; set; }
        public string Name { get; set; }
        public string Advertiser { get; set; }
        public string Audience { get; set; }
        public string Budgets { get; set; }
        public int? AdvertiserID { get; set; }
        public bool? GenerateReport { get; set; }
        public int? ImpressionsID { get; set; }
      
        public string? ECPM { get; set; }
       
        public int? PacingId { get; set; }
      
        public int? ShowId { get; set; }
       
        public string? PositionId { get; set; }
       
        public string? DevicesId { get; set; }
        public string? MonetizeFile { get; set; }
        public List<AddMonetizeSchedules> AddSchedulesList { get; set; }
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
    }
    public class AddMonetizeSchedules
    {
        public string Title { get; set; }
        public DateTime ScheduleDateTime { get; set; }
    }
}
