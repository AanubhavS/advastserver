using Microsoft.AspNetCore.Identity;

namespace Persistence.IdentityModel
{
    public class ApplicationRoleClaim : IdentityRoleClaim<string>
    {
        public bool IsActive { get; set; } = false;
        public bool IsCreate { get; set; } = false;
        public bool IsRead { get; set; } = true;
        public bool IsUpdate { get; set; } = false;
        public bool IsDelete { get; set; } = false;
        public bool IsAccessAll { get; set; } = false;
        public ApplicationRole ApplicationRole { get; set; }
    }
}
