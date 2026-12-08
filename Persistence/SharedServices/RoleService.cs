using Application.Interface;
using Application.Wrappers;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Persistence.IdentityModel;

namespace Persistence.SharedServices
{
    public class RoleService : IRoleService
    {
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly RoleManager<ApplicationRole> _roleManager;
        private readonly IConfiguration _configuration;
        private readonly IAdServerDbContext _context;
        public RoleService(UserManager<ApplicationUser> userManager, RoleManager<ApplicationRole> roleManager, IConfiguration configuration, IAdServerDbContext context)
        {
            _userManager = userManager;
            _roleManager = roleManager;
            _configuration = configuration;
            _context = context;
        }
        public async Task<ResponseData> GetRolesAsync(int flag,CancellationToken cancellationToken)
        {
            ResponseData response = new ResponseData();


            List<RolesResponse> rolesResponses = new List<RolesResponse>();


            var roles = await _roleManager.Roles.Where(x => x.IsDeleted == false).ToListAsync();
            if (flag==1)
            {
                rolesResponses = roles.Select(role => new RolesResponse
                {
                    Id = role.Id,
                    Name = role.Name,
                    IsProtected = role.IsProtected,
                    UserCount = 0,
                    UserMatch = false
                }).ToList();

            }
            else
            {
                rolesResponses = roles.Where(x=>x.Name=="User").Select(role => new RolesResponse
                {
                    Id = role.Id,
                    Name = role.Name,
                    IsProtected = role.IsProtected,
                    UserCount = 0,
                    UserMatch = false
                }).ToList();

            }
            response.Entity = rolesResponses;
            response.StatusCode = 200;

            return response;
        }
    }
}