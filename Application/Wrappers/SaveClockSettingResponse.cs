namespace Application.Wrappers
{
    public class SaveClockSettingResponse
    {
        public Guid? Id { get; set; }
        public string UserId { get; set; }
        public int ClockType { get; set; }
        public int? InfoType1 { get; set; }
        public int? InfoType2 { get; set; }
        public int? InfoType3 { get; set; }
        public int? InfoType4 { get; set; }
        public int? InfoType5 { get; set; }

        public string? HeadingColor { get; set; }
        public string? ValueFieldColor { get; set; }

        public bool? AudioMeter { get; set; } = false;
        public int? ThemeType { get; set; }

        public string? AnalogPageBackgroundColor { get; set; }
        public string? AnalogHoursMinutesHandColor { get; set; }
        public string? AnalogDialBgcolor { get; set; }
        public string? AnalogSecondColor { get; set; }
        public bool AnalogShowBezel { get; set; } = false;
        public string? AnalogBezelColor { get; set; }

        public string? DigitalPageBackgroundColor { get; set; }
        public string? DigitalDigitColor { get; set; }
        public bool DigitalShowInactiveSegment { get; set; } = false;
        public string? DigitalBezelColor { get; set; }
        public string? StationSettingBoxColor { get; set; }
        public List<SaveClockStationSetting>? SaveStationSetting { get; set; }
    }
    public class SaveClockStationSetting
    {
        public int clickedId { get; set; }
        public string? stationName { get; set; }
        public string? stationImage { get; set; }
        public bool detailView { get; set; }
        public bool audioMeter { get; set; }
    }
}
