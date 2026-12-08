namespace AdServerWebApp.Model
{
    public class AddEpisodeModel
    {
        public int? EpisodeId { get; set; } // Nullable: null for add, value for update
        public int ShowId { get; set; }
        public string FileName { get; set; }
        public string Title { get; set; }
        public string Description { get; set; }

        public int? SeasonNumber { get; set; }
        public int? EpisodeNumber { get; set; }

        public int? EpisodeTypeId { get; set; }
        public int? ContentTypeId { get; set; }

        public string? EpisodeLink { get; set; }

        public bool IsDraft { get; set; } = true;
        public bool IsPublished { get; set; } = false;
        public bool IsScheduled { get; set; } = false;
        public DateTime? ScheduledDate { get; set; }
        public Guid MediaId { get; set; }

        public IFormFile? Image { get; set; }  // For image upload
    }

}
