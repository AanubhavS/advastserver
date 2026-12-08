using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;

namespace Application.Interface
{
    public interface IAdServerDbContext
    {
        DbSet<TokenData> TokenData { get; set; }
        DbSet<AspNetUserUserGroup> AspNetUserUserGroup { get; set; }
        DbSet<UserGroup> UserGroup { get; set; }
        DbSet<Publishers> Publishers { get; set; }
        DbSet<Campaigns> Campaigns { get; set; }
        DbSet<Ads> Ads { get; set; }
        DbSet<ShowType> ShowType { get; set; }
        DbSet<Shows> Shows { get; set; }
        DbSet<Episode> Episodes { get; set; }
        DbSet<TimeRange> TimeRange { get; set; }
        DbSet<StreamStationsMapping> StreamStationsMapping { get; set; }
        DbSet<EpisodeMediaLink> EpisodeMediaLink { get; set; }
        #region disha
        DbSet<StreamServer> StreamServer { get; set; }
        DbSet<AudioFiles> AudioFiles { get; set; }
		DbSet<Monetizes> Monetizes { get; set; }
		DbSet<MonetizeSchedules> MonetizeSchedules { get; set; }
        DbSet<InitializationType> InitializationType { get; set; }
        DbSet<TimeUnits> TimeUnits { get; set; }
        DbSet<AdInsertionConfiguration> AdInsertionConfiguration { get; set; }
        DbSet<ScheduleShow> ScheduleShow { get; set; }
        #endregion disha
        public DbSet<Campaign> Campaign { get; set; }
        public DbSet<CampaignClient> CampaignClients { get; set; }
        public DbSet<CampaignOption> CampaignOptions { get; set; }

        public DbSet<Spot> Spots { get; set; }
        public DbSet<SpotEvent> SpotEvents { get; set; }
        public DbSet<SpotAllowedLocation> SpotAllowedLocations { get; set; }
        public DbSet<SpotRestrictedLocation> SpotRestrictedLocations { get; set; }
        public DbSet<SpotAudioFile> SpotAudioFiles { get; set; }
        public DbSet<ApiCallLog> ApiCallLogs { get; set; }
        DbSet<ClockInformationType> ClockInformationType { get; set; }
        DbSet<ClockType> ClockType { get; set; }
        DbSet<ClockSettings> ClockSettings { get; set; }
        DbSet<ClockStationSettings> ClockStationSettings { get; set; }
        DbSet<PublisherStationAndChannel> PublisherStationAndChannel { get; set; }
        DbSet<AspNetUsersStation> AspNetUsersStation { get; set; }
        DbSet<MonetizeReport> MonetizeReport { get; set; }
        DbSet<MonetizeReportUploadLog> MonetizeReportUploadLog { get; set; }
        DbSet<VastGenerationLog> VastGenerationLog { get; set; }
        DbSet<MountPoints> MountPoints { get; set; }
        DatabaseFacade Database { get; }
        Task<int> SaveChangesAsync();
    }
}
