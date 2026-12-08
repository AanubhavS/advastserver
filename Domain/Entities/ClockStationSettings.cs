namespace Domain.Entities
{
    public class ClockStationSettings
    {
        public int Id { get; set; }

        public Guid ClockSettingId { get; set; }

        public int StationId { get; set; }

        public bool DetailView { get; set; } = false;

        public bool AudioMeter { get; set; } = false;

        public bool IsActive { get; set; } = true;
    }
}
