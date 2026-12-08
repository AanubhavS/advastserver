using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.DTOs
{
    public class EpisodeWithMediaDto
    {
        public int EpisodeId { get; set; }
        public int ShowId { get; set; }
        public string FileName { get; set; }
        public string Title { get; set; }
        public string Description { get; set; }
        public int? SeasonNumber { get; set; }
        public int? EpisodeNumber { get; set; }
        public int? EpisodeTypeId { get; set; }
        public int? ContentTypeId { get; set; }
        public string? EpisodeLink { get; set; }
        public bool IsDraft { get; set; }
        public bool IsPublished { get; set; }
        public bool IsScheduled { get; set; }
        public DateTime? ScheduledDate { get; set; }
        public string ImagePath { get; set; }

        public DateTime CreatedDate { get; set; }
        public DateTime? UpdatedDate { get; set; }

        public Guid MediaId { get; set; } // <- Add this
    }

}
