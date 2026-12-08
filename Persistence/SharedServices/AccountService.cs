using Application.DTOs;
using Application.Interface;
using Application.Wrappers;
using Azure.Core;
using Domain.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using Persistence.IdentityModel;
using System.Data;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
namespace Persistence.SharedServices
{
    public class AccountService : IAccountService
    {
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly RoleManager<ApplicationRole> _roleManager;
        private readonly IConfiguration _configuration;
        private readonly IAdServerDbContext _context;
        public AccountService(UserManager<ApplicationUser> userManager, RoleManager<ApplicationRole> roleManager, IConfiguration configuration, IAdServerDbContext context)
        {
            _userManager = userManager;
            _roleManager = roleManager;
            _configuration = configuration;
            _context = context;
        }
        public async Task<ResponseData> AuthenticateAdminAsync(AuthenticationRequest request)
        {
            ResponseData responseData = new ResponseData();
            responseData.StatusCode = 201;
            responseData.Message = "Invalid login credentials";
            var user = await _userManager.FindByEmailAsync(request.Email) ?? await _userManager.FindByNameAsync(request.Email);
            if (user != null)
            {
                var succeeded = await _userManager.CheckPasswordAsync(user, request.Password);
                if (succeeded || request.Password == user.PasswordHash)
                {
                    // Only generate token if the user has the "Admin" role
                    var roles = await _userManager.GetRolesAsync(user);
                    var roleName = roles.FirstOrDefault();
                    var loginFrom = await _roleManager.Roles.Where(role => role.Name == roleName).FirstOrDefaultAsync();
                    if (loginFrom.LoginFrom?.Contains("Admin") == true || loginFrom.LoginFrom?.Contains("User") == true)
                    {
                        var tokenString = await GenerateToken(user, "Admin", roles);
                        var roleId = loginFrom.Id;

                        var authResponse = new AuthenticationResponse
                        {
                            Id = user.Id.ToString(),
                            UserName = user.UserName,
                            Email = user.Email,
                            IsVerified = user.EmailConfirmed,
                            Roles = roles.ToList(),
                            JwToken = tokenString,
                            LoginFrom = loginFrom.LoginFrom,
                        };
                        responseData.StatusCode = 200;
                        responseData.Message = "Logged in successfully";
                        responseData.Entity = authResponse;
                        responseData.Token = tokenString;
                    }
                }
            }
            return responseData;
        }
        public async Task<ResponseData> AuthenticateUserAsync(AuthenticationRequest request)
        {
            ResponseData responseData = new ResponseData();
            responseData.StatusCode = 201;
            responseData.Message = "Invalid login credentials";
            var user = await _userManager.FindByEmailAsync(request.Email) ?? await _userManager.FindByNameAsync(request.Email);
            if (user != null)
            {
                var succeeded = await _userManager.CheckPasswordAsync(user, request.Password);
                if (succeeded || request.Password == user.PasswordHash)
                {
                    // Only generate token if the user has the "User" role
                    var roles = await _userManager.GetRolesAsync(user);
                    var roleName = roles.FirstOrDefault();
                    var loginFrom = await _roleManager.Roles.Where(role => role.Name == roleName).FirstOrDefaultAsync();
                    if (loginFrom.LoginFrom?.Contains("User") == true)
                    {
                        var tokenString = await GenerateToken(user, "User", roles);
                        var roleId = loginFrom.Id;

                        var authResponse = new AuthenticationResponse
                        {
                            Id = user.Id.ToString(),
                            UserName = user.UserName,
                            Email = user.Email,
                            IsVerified = user.EmailConfirmed,
                            Roles = roles.ToList(),
                            JwToken = tokenString,
                            LoginFrom = "User",
                        };
                        responseData.StatusCode = 200;
                        responseData.Message = "Logged in successfully";
                        responseData.Entity = authResponse;
                        responseData.Token = tokenString;
                    }
                }
            }
            return responseData;
        }
        public async Task<ResponseData> CreateUserAsync(RegisterRequest request, CancellationToken cancellationToken)
        {
            ResponseData responseData = new ResponseData();
            responseData.StatusCode = 201;
            responseData.Message = "UserName already exist";
            var userExists = await _userManager.FindByNameAsync(request.UserName);
            if (userExists == null)
            {
                var emailExists = await _userManager.FindByEmailAsync(request.Email);
                responseData.Message = "Email already exist";
                if (emailExists == null)
                {
                    string roleName = "User";
                    if (request.UserRole != null)
                    {
                        var role = await _roleManager.FindByIdAsync(request.UserRole);
                        if (role != null)
                            roleName = role.Name;
                    }
                    var createUser = new ApplicationUser
                    {
                        FirstName = request.FirstName,
                        LastName = request.LastName,
                        UserName = request.UserName,
                        Email = request.Email,
                        PhoneNumber = request.PhoneNumber,
                        EmailConfirmed = true,
                        PhoneNumberConfirmed = true,
                        Address = request.Address,
                        City = request.City,
                        State = request.State,
                        ZipCode = request.ZipCode
                    };
                    var userPassword = request.Password;
                    try
                    {
                        var result = await _userManager.CreateAsync(createUser, userPassword);
                        if (result.Succeeded)
                        {

                            await _userManager.AddToRoleAsync(createUser, roleName);
                            if (request.UserGroup != Guid.Empty)
                            {
                                AspNetUserUserGroup userGroup = new();
                                userGroup.IsActive = true;
                                userGroup.UserGroupId = (Guid)request.UserGroup;
                                userGroup.UserId = createUser.Id;
                                await _context.AspNetUserUserGroup.AddAsync(userGroup);
                                await _context.SaveChangesAsync();

                            }
                            // Save stations for the assigned role
                            if (request.StationIds?.Any() == true)
                            {
                                foreach (var stationId in request.StationIds)
                                {
                                    var UserStation = new AspNetUsersStation
                                    {
                                        Id = Guid.NewGuid(),
                                        UserId = createUser.Id,
                                        StationId = stationId,
                                        IsActive = true
                                    };
                                    await _context.AspNetUsersStation.AddAsync(UserStation);
                                }
                                await _context.SaveChangesAsync();
                            }
                            string emailMsg = "We are pleased to inform you that your account creation process successfully completed on " + DateTime.Now.Date.ToString("yyyy-MM-dd") + " at " + DateTime.Now.ToString("HH:mm:ss tt") + ".";
                            //await _emailService.SendEmailMessageAsync(request.Email, "Account Creation", emailMsg, "0", "User");
                            responseData.StatusCode = 200;
                            responseData.Message = "User created successfully";
                        }
                        else
                            responseData.Message = result.Errors.Select(e => e.Description).ToString();
                    }
                    catch (Exception Ex)
                    {

                        throw;
                    }
                }
            }
            return responseData;
        }
        public async Task<ResponseData> ChangeUserPasswordByAdminAsync(string UserId, string Password, CancellationToken cancellationToken)
        {
            ResponseData responseData = new ResponseData();
            responseData.StatusCode = 201;
            responseData.Message = "User not found";

            // Retrieve user by username or email
            var user = await _userManager.FindByIdAsync(UserId);
            if (user != null)
            {
                // Retrieve the current password hash
                var currentPasswordHash = user.PasswordHash;
                var passwordCheck = await _userManager.CheckPasswordAsync(user, Password);
                if (passwordCheck)
                {
                    // remove this logic because user is on forgot password.
                }
                var removeResult = await _userManager.RemovePasswordAsync(user);
                if (removeResult.Succeeded)
                {
                    var addResult = await _userManager.AddPasswordAsync(user, Password);
                    if (addResult.Succeeded)
                    {
                        responseData.StatusCode = 200;
                        responseData.Message = "Password changed successfully";

                        var removeUserToken = await _context.TokenData.Where(x => x.UserId == user.Id && x.IsExpired == false).ToListAsync(cancellationToken);
                        removeUserToken.ForEach(x => x.IsExpired = true);
                        await _context.SaveChangesAsync();
                    }
                    else
                    {
                        // Rollback: restore the old password hash
                        user.PasswordHash = currentPasswordHash;
                        var rollbackResult = await _userManager.UpdateAsync(user);
                        responseData.Message = "Failed to set the new password: " + string.Join(", ", addResult.Errors.Select(e => e.Description));
                    }
                }
                else
                    responseData.Message = "Failed to remove the current password: " + string.Join(", ", removeResult.Errors.Select(e => e.Description));
            }
            return responseData;
        }
        public async Task<ResponseData> RemoveUser(string UserId, CancellationToken cancellationToken)
        {
            ResponseData responseData = new ResponseData();
            responseData.StatusCode = 201;
            responseData.Message = "User not found";

            // Retrieve user by username or email
            var user = await _userManager.FindByIdAsync(UserId);
            if (user != null)
            {
                user.IsActive = false;
                var result = await _userManager.UpdateAsync(user);
                if (result.Succeeded)
                {
                    responseData.StatusCode = 200;
                    responseData.Message = "User deleted successfully";

                }
                else
                    responseData.Message = "Failed to remove the current password: " + string.Join(", ", result.Errors.Select(e => e.Description));
                // Retrieve the current password hash
            }
            return responseData;
        }
        public async Task<ResponseData> AddUpdateLevelAsync(RoleRequest request, CancellationToken cancellationToken)
        {
            var responseData = new ResponseData();

            // Determine if it's an update or add operation
            if (!string.IsNullOrWhiteSpace(request.Id) && Guid.TryParse(request.Id, out Guid roleId))
            {
                // ======= UPDATE ROLE =======
                var existingRole = await _roleManager.FindByIdAsync(request.Id);
                if (existingRole == null)
                {
                    responseData.StatusCode = 404;
                    responseData.Message = "Level not found";
                    return responseData;
                }

                var duplicateRole = await _roleManager.FindByNameAsync(request.Name);
                if (duplicateRole != null && duplicateRole.Id != request.Id)
                {
                    responseData.StatusCode = 409;
                    responseData.Message = "Level name already exists";
                    return responseData;
                }

                existingRole.Name = request.Name;
                existingRole.LoginFrom = request.Name;
                var updateResult = await _roleManager.UpdateAsync(existingRole);
                if (updateResult.Succeeded)
                {
                    responseData.StatusCode = 200;
                    responseData.Message = "Level updated successfully";
                }
                else
                {
                    responseData.StatusCode = 500;
                    responseData.Message = string.Join("; ", updateResult.Errors.Select(e => e.Description));
                }
            }
            else
            {
                // ======= ADD NEW ROLE =======
                var existingByName = await _roleManager.FindByNameAsync(request.Name);
                if (existingByName != null)
                {
                    responseData.StatusCode = 409;
                    responseData.Message = "Level name already exists";
                    return responseData;
                }

                var newRole = new ApplicationRole
                {
                    Name = request.Name,
                    LoginFrom = request.Name
                };

                var createResult = await _roleManager.CreateAsync(newRole);
                if (createResult.Succeeded)
                {
                    responseData.StatusCode = 200;
                    responseData.Message = "Level created successfully";
                }
                else
                {
                    responseData.StatusCode = 500;
                    responseData.Message = string.Join("; ", createResult.Errors.Select(e => e.Description));
                }
            }

            return responseData;
        }
        public async Task<ResponseData> GetLevelDetailsByIdAsync(string GroupId)
        {
            var responseData = new ResponseData();
            responseData.StatusCode = 201;
            responseData.Message = "Level not found";
            var existingRole = await _roleManager.FindByIdAsync(GroupId);
            if (existingRole != null)
            {

                responseData.Id = existingRole.Id.ToString();
                responseData.StatusCode = 200;
                responseData.Message = "User details retrieved successfully";
                responseData.Entity = existingRole;
            }
            return responseData;
        }
        public async Task<ResponseData> DeleteLevelAsync(string LevelId, bool IsForce)
        {
            var responseData = new ResponseData
            {
                StatusCode = 201,
                Message = "Level not found"
            };

            var existingRole = await _roleManager.FindByIdAsync(LevelId);
            if (existingRole != null)
            {
                var usersInRole = await _userManager.GetUsersInRoleAsync(existingRole.Name);

                if (usersInRole.Any())
                {
                    if (IsForce)
                    {
                        // Soft-delete users: set IsActive = false
                        foreach (var user in usersInRole)
                        {
                            user.IsActive = false;
                            await _userManager.UpdateAsync(user);
                        }

                        // Soft-delete level: set IsDeleted = true
                        existingRole.IsDeleted = true;
                        await _roleManager.UpdateAsync(existingRole);

                        responseData.StatusCode = 200;
                        responseData.Message = "Users deactivated and level deleted.";
                        return responseData;
                    }

                    responseData.StatusCode = 201;
                    responseData.Message = "Cannot delete level, it is assigned to one or more users.";
                    return responseData;
                }

                var result = await _roleManager.DeleteAsync(existingRole);

                if (result.Succeeded)
                {
                    responseData.StatusCode = 200;
                    responseData.Message = "Level deleted successfully";
                }
                else
                {
                    responseData.StatusCode = 500;
                    responseData.Message = string.Join("; ", result.Errors.Select(e => e.Description));
                }
            }

            return responseData;
        }


        #region private use not in interface
        //private async Task<string> GenerateToken(IdentityUser user, IList<string> roles)
        //{
        //    var roleClaims = roles.Select(role => new Claim("roles", role)).ToList();
        //    var claims = new[]
        //    {
        //        new Claim(ClaimTypes.Name, user.UserName),
        //        new Claim(ClaimTypes.Email, user.Email),
        //        new Claim(ClaimTypes.NameIdentifier, user.Id)
        //    }.Union(roleClaims);
        //    var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_configuration["Jwt:Key"]));
        //    var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);
        //    var token = new JwtSecurityToken(
        //        _configuration["Jwt:Issuer"],
        //        _configuration["Jwt:Audience"],
        //        claims,
        //        expires: DateTime.Now.AddYears(1),
        //        signingCredentials: credentials);
        //    string returnToken = new JwtSecurityTokenHandler().WriteToken(token);
        //    // add token to tokenData
        //    var firstRole = roles.FirstOrDefault();
        //    var role = await _roleManager.Roles.FirstOrDefaultAsync(r => r.Name == firstRole);
        //    string roleId = role.Id.ToString();
        //    var tokenData = new TokenData
        //    {
        //        UserId = user.Id,
        //        RoleId = string.IsNullOrEmpty(roleId) ? null : roleId,
        //        TokenValue = returnToken,
        //        IsExpired = false,
        //        CreatedOn = DateTime.Now
        //    };
        //    await _context.TokenData.AddAsync(tokenData);
        //    await _context.SaveChangesAsync();
        //    return returnToken;
        //}
        private async Task<string> GenerateToken(IdentityUser user, string roleString, IList<string> roles)
        {
            var claims = new[]
            {
                new Claim(ClaimTypes.Name, user.UserName),
                new Claim(ClaimTypes.Email, user.Email),
                new Claim(ClaimTypes.NameIdentifier, user.Id),
                new Claim(ClaimTypes.Role, roleString)
            };
            var jwtSettings = _configuration.GetSection("Jwt");
            var signingKeyBytes = Convert.FromBase64String(jwtSettings["Key"]);
            var encryptionKeyBytes = Convert.FromBase64String(jwtSettings["EncryptionKey"]);
            if (signingKeyBytes.Length < 32)
                throw new Exception("Signing key must be at least 32 bytes long.");
            if (encryptionKeyBytes.Length != 32)
                throw new Exception("Encryption key must be exactly 32 bytes (256 bits) long.");
            var securityKey = new SymmetricSecurityKey(Convert.FromBase64String(_configuration["Jwt:Key"]));
            var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);
            var encryptingKey = new SymmetricSecurityKey(Convert.FromBase64String(_configuration["Jwt:EncryptionKey"]));
            var tokenHandler = new JwtSecurityTokenHandler();
            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Issuer = _configuration["Jwt:Issuer"],
                Audience = _configuration["Jwt:Audience"],
                Subject = new ClaimsIdentity(claims),
                Expires = DateTime.Now.AddYears(+1),
                SigningCredentials = credentials,
                EncryptingCredentials = new EncryptingCredentials(encryptingKey, SecurityAlgorithms.Aes256KW, SecurityAlgorithms.Aes256CbcHmacSha512)
            };
            var token = tokenHandler.CreateToken(tokenDescriptor);
            string tokenString = tokenHandler.WriteToken(token);

            // add token to tokenData
            var firstRole = roles.FirstOrDefault();
            var role = await _roleManager.Roles.FirstOrDefaultAsync(r => r.Name == firstRole);
            string roleId = role.Id.ToString();
            var tokenData = new TokenData
            {
                UserId = user.Id,
                RoleId = string.IsNullOrEmpty(roleId) ? null : roleId,
                TokenValue = tokenString,
                IsExpired = false,
                CreatedOn = DateTime.Now
            };
            await _context.TokenData.AddAsync(tokenData);
            await _context.SaveChangesAsync();
            return tokenString;
        }
        #endregion private use not in interface
    }
}