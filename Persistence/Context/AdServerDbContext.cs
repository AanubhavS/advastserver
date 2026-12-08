using Application.Interface;
using Domain.Entities;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Persistence.IdentityModel;
namespace Persistence.Context
{
    public class AdServerDbContext : IdentityDbContext<ApplicationUser, ApplicationRole,string>, IAdServerDbContext
    {
        public AdServerDbContext(DbContextOptions<AdServerDbContext> options)
            : base(options)
        {
        }
        public virtual DbSet<TokenData> TokenData { get; set; }
        public virtual DbSet<AspNetUserUserGroup> AspNetUserUserGroup { get; set; }
        public virtual DbSet<UserGroup> UserGroup { get; set; }
        public virtual DbSet<Publishers> Publishers { get; set; }
        public virtual DbSet<Campaigns> Campaigns { get; set; }
        public virtual DbSet<Ads> Ads { get; set; }
        public virtual DbSet<ShowType> ShowType { get; set; }
        public virtual DbSet<Shows> Shows { get; set; }
        public virtual DbSet<Episode> Episodes { get; set; }
        public virtual DbSet<TimeRange> TimeRange { get; set; }
		public virtual DbSet<StreamStationsMapping> StreamStationsMapping { get; set; }
        public virtual DbSet<EpisodeMediaLink> EpisodeMediaLink { get; set; }
        #region Disha
        public virtual DbSet<StreamServer> StreamServer { get; set; }
        public virtual DbSet<AudioFiles> AudioFiles { get; set; }
		public virtual DbSet<Monetizes> Monetizes { get; set; }
		public virtual DbSet<MonetizeSchedules> MonetizeSchedules { get; set; }

        public virtual DbSet<InitializationType> InitializationType { get; set; }
        public virtual DbSet<TimeUnits> TimeUnits { get; set; }
        public virtual DbSet<AdInsertionConfiguration> AdInsertionConfiguration { get; set; }
        public  DbSet<ScheduleShow> ScheduleShow { get; set; }
        #endregion Disha
        public DbSet<Campaign> Campaign { get; set; }
        public DbSet<CampaignClient> CampaignClients { get; set; }
        public DbSet<CampaignOption> CampaignOptions { get; set; }

        public DbSet<Spot> Spots { get; set; }
        public DbSet<SpotEvent> SpotEvents { get; set; }
        public DbSet<SpotAllowedLocation> SpotAllowedLocations { get; set; }
        public DbSet<SpotRestrictedLocation> SpotRestrictedLocations { get; set; }
        public DbSet<SpotAudioFile> SpotAudioFiles { get; set; }
        public DbSet<ApiCallLog> ApiCallLogs { get; set; }
        public DbSet<ClockInformationType> ClockInformationType { get; set; }
        public DbSet<ClockType> ClockType { get; set; }
        public DbSet<ClockSettings> ClockSettings { get; set; }
        public DbSet<ClockStationSettings> ClockStationSettings { get; set; }
        public DbSet<PublisherStationAndChannel> PublisherStationAndChannel { get; set; }
        public DbSet<AspNetUsersStation> AspNetUsersStation { get; set; }
        public DbSet<MonetizeReport> MonetizeReport { get; set; }
        public DbSet<MonetizeReportUploadLog> MonetizeReportUploadLog { get; set; }
        public DbSet<VastGenerationLog> VastGenerationLog { get; set; }
        public DbSet<MountPoints> MountPoints { get; set; }
        public DatabaseFacade Database => base.Database;
        public async Task<int> SaveChangesAsync()
        {
            return await base.SaveChangesAsync();
        }
    }
}
