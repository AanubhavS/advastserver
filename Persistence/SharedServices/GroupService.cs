using Application.DTOs;
using Application.Interface;
using Application.Wrappers;
using Domain.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Persistence.SharedServices
{
    public class GroupService : IGroupServices
    {
        private readonly IAdServerDbContext _context;
        public GroupService(IAdServerDbContext context)
        {
            _context = context;
        }
        public async Task<ResponseData> GetGroupListAsync(CancellationToken cancellationToken)
        {
            var response = new ResponseData
            {
                StatusCode = 201,
                Message = "Group list not found"
            };

            // Load users and their subscriptions in one go
            var group = _context.UserGroup.Where(UserGroup => UserGroup.IsActive == true).ToList();
            var groupList = new List<GroupListResponse>();
            if (group != null && group.Count > 0)
            {
                groupList = group.Select(group => new GroupListResponse
                {
                    Id = group.Id,
                    Name = group.Name,
                    AdManagement = group.AllowInternalAdManagement == true ? "Yes" : "No",
                }).ToList();
                response.StatusCode = 200;
                response.Message = "Group list found";
                response.Entity = groupList;
            }


            return response;
        }
        public async Task<ResponseData> GetGroupDetailsByIdAsync(Guid GroupId)
        {
            var responseData = new ResponseData();
            responseData.StatusCode = 201;
            responseData.Message = "User not found";
            var GroupDetails = await _context.UserGroup.Where(x => x.Id == GroupId).FirstOrDefaultAsync();
            if (GroupDetails != null)
            {

                responseData.Id = GroupDetails.Id.ToString();
                responseData.StatusCode = 200;
                responseData.Message = "User details retrieved successfully";
                responseData.Entity = GroupDetails;
            }
            return responseData;
        }
        public async Task<ResponseData> AddUpdateGroup(GroupRoleRequest request)
        {
            var responseData = new ResponseData();
            responseData.StatusCode = 201;
            responseData.Message = "Group not found";
            try
            {
                UserGroup ExGroupDetails = await _context.UserGroup.Where(x => x.Name.ToLower() == request.Name.ToLower()).FirstOrDefaultAsync();
                if(ExGroupDetails != null && ExGroupDetails.Id != request.Id)
                {
                    responseData.Message = "Group with the name already exist";
                    return responseData;
                }
                if (request.Id == null)
                {
                    var Group = new UserGroup
                    {
                        Name = request.Name,
                        AllowInternalAdManagement = request.AllowInternalAdManagement,
                        AllowPodcast = request.AllowPodcast,
                        AllowStream = request.AllowStream,
                        IsActive = true,
                    };
                    await _context.UserGroup.AddAsync(Group);
                    await _context.SaveChangesAsync();
                    responseData.StatusCode = 200;
                    responseData.Message = "Group added successfully";
                }
                else
                {

                    var GroupDetails = await _context.UserGroup.Where(x => x.Id == request.Id).FirstOrDefaultAsync();
                    if (GroupDetails != null)
                    {
                        GroupDetails.Name = request.Name;
                        GroupDetails.AllowInternalAdManagement = request.AllowInternalAdManagement;
                        GroupDetails.AllowPodcast = request.AllowPodcast;
                        GroupDetails.AllowStream = request.AllowStream;
                        GroupDetails.IsActive = true;
                        _context.UserGroup.Update(GroupDetails);
                        await _context.SaveChangesAsync();
                        responseData.StatusCode = 200;
                        responseData.Message = "Group updated successfully";
                    }
                }
            }
            catch (Exception Ex)
            {
                responseData.Message = Ex.Message;
                responseData.StatusCode = 500;

                //throw;
            }
            return responseData;
        }
        public async Task<ResponseData> DeleteGroup(Guid GroupId)
        {
            var responseData = new ResponseData();
            responseData.StatusCode = 201;
            responseData.Message = "Group not found";
            var GroupDetails = await _context.UserGroup.Where(x => x.Id == GroupId).FirstOrDefaultAsync();
            if (GroupDetails != null)
            {
                GroupDetails.IsActive = false;
                _context.UserGroup.Update(GroupDetails);
                await _context.SaveChangesAsync();
                responseData.StatusCode = 200;
                responseData.Message = "Group deleted successfully";
            }
            return responseData;
        }
        
    }
}