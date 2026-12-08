using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;

namespace Application.DTOs
{
    public class AddMonetize
    {
        public Guid? Id { get; set; }
        [Required]
        public string MonetizeName { get; set; }
        [Required]
        public int AdvertiserID { get; set; }
        public bool GenerateReport { get; set; }
        [Required]
        public int ImpressionsID { get; set; }
        [Required]
        public string ECPM { get; set; }
        [Required]
        public int PacingId { get; set; }
        [Required]
        public int ShowId { get; set; }
        [Required]
        public string PositionId { get; set; }
        [Required]
        public string DevicesId { get; set; }
        public IFormFile? MonetizeFile { get; set; }
        public List<AddSchedules> AddSchedules { get; set; }
    }
    public class AddSchedules
    {
        public string? Title { get; set; }
        public DateTime ScheduleDateTime { get; set; }
    }
}
