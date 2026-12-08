using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;

namespace Application.Interface
{
    public interface ItrukastappsServerDbContext
    {
        DbSet<StationStats> StationStats { get; set; }
        DbSet<StationDetails> StationDetails { get; set; }
        DbSet<StationListenerHistory> StationListenerHistory { get; set; }
        DbSet<StationNowStatus> StationNowStatus { get; set; }
		DbSet<StationLog> StationLog { get; set; }
		DbSet<ListenerHistory> ListenerHistory { get; set; }
        DbSet<VastAdLog> VastAdLogs { get; set; }
        DbSet<VastTrackingLog> VastTrackingLog { get; set; }
        DbSet<StationMetadata> StationMetadata { get; set; }
        DatabaseFacade Database { get; }
        Task<int> SaveChangesAsync();
    }
}
