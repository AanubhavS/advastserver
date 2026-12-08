using Application.Interface;
using Domain.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using Persistence.IdentityModel;

namespace Persistence.Seeds
{
    public static class SeedUsersAndRoles
    {
        public static async Task SeedUsersAndRolesAsync(IServiceProvider serviceProvider)
        {
            var roleManager = serviceProvider.GetRequiredService<RoleManager<ApplicationRole>>();
            var userManager = serviceProvider.GetRequiredService<UserManager<ApplicationUser>>();
			var dbContext = serviceProvider.GetRequiredService<IAdServerDbContext>();
			// Admin
			if (!await roleManager.RoleExistsAsync("Admin"))
            {
                var role = new ApplicationRole { Name = "Admin" };
                await roleManager.CreateAsync(role);
            }
			// Admin1
			if (!await roleManager.RoleExistsAsync("User"))
            {
                var role = new ApplicationRole { Name = "User" };
                await roleManager.CreateAsync(role);
            }
            // Folder Manager
            // Create Super Admin if not already created
            if (await userManager.FindByNameAsync("Admin@AdServer") == null)
            {
                var adminUser = new ApplicationUser
                {
                    UserName = "Admin@AdServer",
                    Email = "admin@gmail.com",
                    PhoneNumber = "9876543210",
                    FirstName = "Admin",
                    LastName = "AdServer",
                    EmailConfirmed = true,
                    PhoneNumberConfirmed = true,
                                    };
                var userPassword = "AdServer@1607";
                var chkUser = await userManager.CreateAsync(adminUser, userPassword);

                if (chkUser.Succeeded)
                {
                    await userManager.AddToRoleAsync(adminUser, "Admin");
                }
            }
            // Seed ShowType table
            if (!dbContext.ShowType.Any())
            {
                dbContext.ShowType.AddRange(new[]
                {
                    new ShowType { Type = "Audio", IsActive = true },
                    new ShowType { Type = "Video", IsActive = true }
                });
                await dbContext.SaveChangesAsync();
            }
            // Seed TimeRange table
            if (!dbContext.TimeRange.Any())
            {
                dbContext.TimeRange.AddRange(new[]
                {
                    new TimeRange { LabelName = "Midnight to Morning", FromTime = new TimeSpan(0, 0, 0), ToTime = new TimeSpan(6, 0, 0), CreatedAt = DateTime.Now, IsActive = true },
                    new TimeRange { LabelName = "Morning to Noon", FromTime = new TimeSpan(6, 0, 0), ToTime = new TimeSpan(12, 0, 0), CreatedAt = DateTime.Now, IsActive = true },
                    new TimeRange { LabelName = "Noon to Evening", FromTime = new TimeSpan(12, 0, 0), ToTime = new TimeSpan(18, 0, 0), CreatedAt = DateTime.Now, IsActive = true },
                    new TimeRange { LabelName = "Evening to Midnight", FromTime = new TimeSpan(18, 0, 0), ToTime = new TimeSpan(23, 59, 59), CreatedAt = DateTime.Now, IsActive = true }
                });
                await dbContext.SaveChangesAsync();
            }
        }
	}
}