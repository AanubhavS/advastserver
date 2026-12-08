using Application.Interface;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Persistence.Context;
using Persistence.IdentityModel;
using Persistence.Seeds;
using Persistence.SharedServices;

namespace Persistence
{
    public static class ServiceExtensions
    {
        public static void AddPersistence(this IServiceCollection services, IConfiguration configuration)
        {
            services.AddDbContext<AdServerDbContext>(option => option.UseSqlServer(configuration.GetConnectionString("DefaultConnection")));
            services.AddDbContext<trukastappsServerDbContext>(option => option.UseSqlServer(configuration.GetConnectionString("trukastappsConnection")));
            services.AddIdentityCore<ApplicationUser>().AddRoles<ApplicationRole>().AddEntityFrameworkStores<AdServerDbContext>();
            services.AddScoped<IAdServerDbContext, AdServerDbContext>();
            services.AddScoped<ItrukastappsServerDbContext, trukastappsServerDbContext>();
            services.AddScoped<ITokenRevocationConfig, TokenRevocationConfig>();
            services.AddScoped<IAccountService, AccountService>();
            services.AddScoped<GeoLocatorService>();
            services.AddScoped<IGeoLocatorService, GeoLocatorService>();
            services.AddScoped<IVastService, VastService>();
            services.AddScoped<IRoleService, RoleService>();
            services.AddScoped<IUserService, UserService>();
            services.AddScoped<IGroupServices, GroupService>();
            services.AddScoped<IVastXmlGeneratorService, VastXmlGeneratorService>();
			services.AddScoped<IStationService, StationService>();
			services.AddScoped<IMonetizeService, MonetizeService>();
            services.AddScoped<ICampaignService, CampaignService>();
            services.AddScoped<IClockServices, ClockServices>();
            services.AddScoped<IPublisherService, PublisherService>();

            //SeedRoles and Users
            SeedUsersAndRoles.SeedUsersAndRolesAsync(services.BuildServiceProvider()).Wait();
        }
    }
}