using Application.DTOs;
using Application.Interface;
using Application.Wrappers;
using Domain.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Persistence.IdentityModel;

namespace Persistence.SharedServices
{
    public class UserService : IUserService
    {
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly RoleManager<ApplicationRole> _roleManager;
        private readonly IAdServerDbContext _context;
        public UserService(UserManager<ApplicationUser> userManager, RoleManager<ApplicationRole> roleManager, IAdServerDbContext context)
        {
            _userManager = userManager;
            _roleManager = roleManager;
            _context = context;
        }
        public async Task<ResponseData> GetUserSettingsListAsync(string userName, CancellationToken cancellationToken)
        {
            var response = new ResponseData
            {
                StatusCode = 200,
                Message = "User list not found"
            };

            // Get logged-in user and their role
            var currentUser = await _userManager.FindByNameAsync(userName);
            var currentUserId = currentUser.Id;
            var currentUserRole = (await _userManager.GetRolesAsync(currentUser)).FirstOrDefault();

            // Get StationIds assigned to current user (if Group/Station Admin)
            var currentUserStationIds = await _context.AspNetUsersStation
                .Where(s => s.UserId == currentUserId && s.IsActive)
                .Select(s => s.StationId)
                .ToListAsync(cancellationToken);

            // Fetch all active users except current user
            var users = await _userManager.Users
                .Where(u => u.IsActive && u.Id != currentUserId)
                .ToListAsync(cancellationToken);

            var result = new List<UserListResponse>();

            foreach (var user in users)
            {
                var roles = await _userManager.GetRolesAsync(user);
                var userRole = roles.FirstOrDefault() ?? "";

                // Skip Admins globally
                if (userRole.Equals("Admin", StringComparison.OrdinalIgnoreCase))
                    continue;

                // If Station Admin is logged in, skip users who are Station/Group Admins
                if (currentUserRole == "Station Admin" &&
                   (userRole.Equals("Group Admin", StringComparison.OrdinalIgnoreCase) ||
                    userRole.Equals("Station Admin", StringComparison.OrdinalIgnoreCase)))
                    continue;

                // Admin can see all (except Admins) — no station check
                if (currentUserRole == "Admin")
                {
                    result.Add(new UserListResponse
                    {
                        Id = user.Id,
                        Email = user.Email,
                        UserName = user.UserName,
                        PhoneNumber = user.PhoneNumber,
                        Role = userRole
                    });
                }
                else // Group Admin or Station Admin — match assigned stations
                {
                    var hasCommonStation = await _context.AspNetUsersStation
                        .AnyAsync(s => s.UserId == user.Id && s.IsActive && currentUserStationIds.Contains(s.StationId), cancellationToken);

                    if (hasCommonStation)
                    {
                        result.Add(new UserListResponse
                        {
                            Id = user.Id,
                            Email = user.Email,
                            UserName = user.UserName,
                            PhoneNumber = user.PhoneNumber,
                            Role = userRole
                        });
                    }
                }
            }

            response.Entity = result.OrderBy(u => u.UserName).ToList();
            if (result.Any())
                response.Message = "User list";

            return response;
        }

        public async Task<ResponseData> GetUserDetailsByIdAsync(string userId)
        {
            var responseData = new ResponseData();
            responseData.StatusCode = 201;
            responseData.Message = "User not found";
            var user = await _userManager.FindByIdAsync(userId);
            if (user != null)
            {
                var roles = await _userManager.GetRolesAsync(user);
                var role = await _roleManager.FindByNameAsync(roles.First());
                Guid GroupID = Guid.Empty;
                var userGroup = await _context.AspNetUserUserGroup.FirstOrDefaultAsync(x => x.UserId == userId);
                if (userGroup != null)
                    GroupID = userGroup.UserGroupId;
                var userStations = await _context.AspNetUsersStation.Where(x => x.UserId == userId).ToListAsync();


                var userDetails = new UserDetailsResponse
                {
                    Id = user.Id.ToString(),
                    FirstName = user.FirstName,
                    LastName = user.LastName,
                    UserName = user.UserName,
                    Email = user.Email,
                    PhoneNumber = user.PhoneNumber,
                    IsEmailConfirmed = user.EmailConfirmed,
                    IsPhoneNumberConfirmed = user.PhoneNumberConfirmed,
                    RoleId = role.Id,
                    Address = user.Address,
                    City = user.City,
                    State = user.State,
                    ZipCode = user.ZipCode,
                    GroupId = GroupID,
                    // ✅ Include assigned station IDs
                    StationIds = userStations.Select(s => s.StationId ?? 0).ToList()
                };
                responseData.Id = user.Id.ToString();
                responseData.StatusCode = 200;
                responseData.Message = "User details retrieved successfully";
                responseData.Entity = userDetails;
            }
            return responseData;
        }
        public async Task<ResponseData> UpdateUserDetailsByIdAsync(EditUserRequest request, CancellationToken cancellationToken)
        {
            var responseData = new ResponseData();
            responseData.StatusCode = 201;
            responseData.Message = "User not found";
            try
            {
                var user = await _userManager.FindByIdAsync(request.Id);
                if (user != null)
                {
                    var findUserByEmail = await _userManager.FindByEmailAsync(request.EmailAddress);
                    if (findUserByEmail != null && findUserByEmail.Id != request.Id)
                    {
                        responseData.Message = "Email already exist";
                        return responseData;
                    }
                    var findUserByName = await _userManager.FindByNameAsync(request.UserName);
                    if (findUserByName != null && findUserByName.Id != request.Id)
                    {
                        responseData.Message = "UserName already exist";
                        return responseData;
                    }
                    var currentRoles = await _userManager.GetRolesAsync(user);
                    string roleName = "User";
                    if (request.UserRole != null)
                    {
                        var role = await _roleManager.FindByIdAsync(request.UserRole);
                        if (role != null)
                            roleName = role.Name;
                    }
                    if (currentRoles[0].ToLower() != roleName.ToLower())
                    {
                        var removeResult = await _userManager.RemoveFromRolesAsync(user, currentRoles);
                        var addResult = await _userManager.AddToRoleAsync(user, roleName);
                        if (addResult.Succeeded)
                        {

                        }
                        else
                        {
                            responseData.Message = string.Join(", ", addResult.Errors.Select(e => e.Description));
                            return responseData;
                        }
                    }

                    //user.Email = request.EmailAddress;
                    user.PhoneNumber = request.PhoneNumber;

                    if (user is ApplicationUser appUser)
                    {
                        appUser.UserName = request.UserName;
                        appUser.Email = request.EmailAddress;
                        appUser.FirstName = request.FirstName;
                        appUser.LastName = request.LastName;
                        appUser.Address = request.Address;
                        appUser.City = request.City;
                        appUser.ZipCode = request.ZipCode;
                        appUser.State = request.State;
                    }
                    var result = await _userManager.UpdateAsync(user);

                    if (result.Succeeded)
                    {
                        if (request.UserGroup != Guid.Empty)
                        {
                            List<AspNetUserUserGroup> userGroups = await _context.AspNetUserUserGroup.Where(x => x.UserId == request.Id).ToListAsync();
                            if (userGroups != null && userGroups.Count > 0)
                            {
                                _context.AspNetUserUserGroup.RemoveRange(userGroups);
                                await _context.SaveChangesAsync();
                            }
                            AspNetUserUserGroup userGroup = new();
                            userGroup.IsActive = true;
                            userGroup.UserGroupId = (Guid)request.UserGroup;
                            userGroup.UserId = request.Id;
                            await _context.AspNetUserUserGroup.AddAsync(userGroup);
                            await _context.SaveChangesAsync();
                        }
                        // Update Assigned Stations
                        if (request.StationIds != null && request.StationIds.Any())
                        {
                            var existingStations = await _context.AspNetUsersStation
                                .Where(x => x.UserId == request.Id)
                                .ToListAsync();

                            if (existingStations.Any())
                            {
                                _context.AspNetUsersStation.RemoveRange(existingStations);
                                await _context.SaveChangesAsync();
                            }

                            foreach (var stationId in request.StationIds)
                            {
                                var userStation = new AspNetUsersStation
                                {
                                    UserId = request.Id,
                                    StationId = stationId,
                                    IsActive = true
                                };

                                await _context.AspNetUsersStation.AddAsync(userStation);
                            }

                            await _context.SaveChangesAsync();
                        }

                        responseData.StatusCode = 200;
                        responseData.Message = "User details updated successfully";
                    }
                    else
                        responseData.Message = string.Join(", ", result.Errors.Select(e => e.Description));

                }
            }
            catch (Exception Ex)
            {

                responseData.Message = Ex.Message;
                responseData.StatusCode = 500;

            }
            return responseData;
        }
		public async Task<ResponseData> GetGroupDetailsByIdAsync(Guid? groupId, int StationId)
		{
			var responseData = new ResponseData();
			responseData.StatusCode = 201;
			responseData.Message = "Details not found";
            var count = await _context.StreamStationsMapping.Where(x => x.StationId == StationId && x.IsActive == true).CountAsync();
            if (groupId != null)
            {
                var groupDetails = await _context.UserGroup.FirstOrDefaultAsync(x => x.Id == groupId);

                if (groupDetails != null)
                {

                    responseData.Id = count.ToString();
                    responseData.StatusCode = 200;
                    responseData.Message = "Station details retrieved successfully";
                    responseData.Entity = groupDetails;
                }
            }
            else
            {
                UserGroup groupDetails = new UserGroup();
                groupDetails.Name = "N/A";
                responseData.Id = count.ToString();
                responseData.StatusCode = 200;
                responseData.Message = "Station details retrieved successfully";
                responseData.Entity = groupDetails;
            }
			return responseData;
		}
	}
}