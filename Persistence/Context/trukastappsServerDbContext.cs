using Application.Interface;
using Domain.Entities;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Persistence.IdentityModel;
namespace Persistence.Context
{
    public class trukastappsServerDbContext : DbContext, ItrukastappsServerDbContext

    //public class trukastappsServerDbContext : IdentityDbContext<ApplicationUser, ApplicationRole,string>, ItrukastappsServerDbContext
    {
        public trukastappsServerDbContext(DbContextOptions<trukastappsServerDbContext> options)
            : base(options)
        {
        }
        public DbSet<StationStats> StationStats { get; set; }
        public DbSet<StationDetails> StationDetails { get; set; }
        public DbSet<StationListenerHistory> StationListenerHistory { get; set; }
        public DbSet<StationNowStatus> StationNowStatus { get; set; }
		public DbSet<StationLog> StationLog { get; set; }
		public DbSet<ListenerHistory> ListenerHistory { get; set; }
        public DbSet<VastAdLog> VastAdLogs { get; set; }
        public DbSet<VastTrackingLog> VastTrackingLog { get; set; }
        public DbSet<StationMetadata> StationMetadata { get; set; }
        public DatabaseFacade Database => base.Database;
        public async Task<int> SaveChangesAsync()
        {
            return await base.SaveChangesAsync();
        }
    }
}
