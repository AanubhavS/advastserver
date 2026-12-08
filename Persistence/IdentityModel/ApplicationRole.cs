using Microsoft.AspNetCore.Identity;

namespace Persistence.IdentityModel
{
    public class ApplicationRole : IdentityRole
    {
        public string? LoginFrom { get; set; }
        public bool IsDeleted { get; set; }
        public bool IsProtected { get; set; }
    }
}