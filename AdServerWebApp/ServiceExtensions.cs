using System.Security.Claims;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using System.Text;

namespace AdServerWebApp
{
    public static class ServiceExtensions
    {
        public static void AddAdServerWebApp(this IServiceCollection services, IConfiguration configuration)
        {
            #region For Naming Property
            services.AddControllers().AddJsonOptions(options =>
            {
                options.JsonSerializerOptions.PropertyNamingPolicy = null;
            });
            #endregion For Naming Property
            #region for authrize specific role only
            services.AddAuthorization(options =>
            {
                options.AddPolicy("ExcludeAdminRoles", policy =>
                {
                    policy.RequireAssertion(context =>
                    {
                        var userRoles = context.User.FindAll(ClaimTypes.Role).Select(roleClaim => roleClaim.Value);
                        return !userRoles.Contains("Admin") &&
                               !userRoles.Contains("FolderManager") &&
                               !userRoles.Contains("TrafficUser") &&
                               !userRoles.Contains("Contributor");
                    });
                });
            });
            services.AddAuthorization(options =>
            {
                options.AddPolicy("OnlyAdminRoles", policy =>
                {
                    policy.RequireAssertion(context =>
                    {
                        var userRoles = context.User.FindAll(ClaimTypes.Role).Select(roleClaim => roleClaim.Value);
                        return userRoles.Contains("Admin") ||
                               userRoles.Contains("FolderManager") ||
                               userRoles.Contains("TrafficUser") ||
                               userRoles.Contains("Contributor");
                    });
                });
            });
            #endregion for authrize specific role only
            #region Jwt Token
            services.AddControllersWithViews();
            var jwtSettings = configuration.GetSection("Jwt");
            var key = Encoding.ASCII.GetBytes(jwtSettings["Key"]);
            services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidateLifetime = true,
                    ValidIssuer = jwtSettings["Issuer"],
                    ValidAudience = jwtSettings["Audience"],
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(Convert.FromBase64String(jwtSettings["Key"])),
                    TokenDecryptionKey = new SymmetricSecurityKey(Convert.FromBase64String(jwtSettings["EncryptionKey"])),
                };
            });
            services.AddSwaggerGen(options =>
            {
                options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
                {
                    In = ParameterLocation.Header,
                    Description = "Please Insert Token",
                    Name = "Authorization",
                    Type = SecuritySchemeType.Http,
                    BearerFormat = "JWT",
                    Scheme = "bearer"
                });
                options.AddSecurityRequirement(new OpenApiSecurityRequirement
                {
                    {
                        new OpenApiSecurityScheme
                        {
                            Reference = new OpenApiReference
                            {
                                Type = ReferenceType.SecurityScheme,
                                Id = "Bearer"
                            }
                        },
                        new string[] { }
                    }
                });
            });
            #endregion Jwt Token
        }
    }
}