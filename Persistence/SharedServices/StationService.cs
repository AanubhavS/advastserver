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
	public class StationService : IStationService
	{
		private readonly UserManager<ApplicationUser> _userManager;
		private readonly RoleManager<ApplicationRole> _roleManager;
		private readonly IConfiguration _configuration;
		private readonly IAdServerDbContext _context;
		public StationService(UserManager<ApplicationUser> userManager, RoleManager<ApplicationRole> roleManager, IConfiguration configuration, IAdServerDbContext context)
		{
			_userManager = userManager;
			_roleManager = roleManager;
			_configuration = configuration;
			_context = context;
		}
		public async Task<ResponseData> GetServerDetails(int StationId)
		{
			ResponseData responseData = new ResponseData();
			responseData.StatusCode = 201;
			responseData.Message = "Something went wrong. Please try again later.";
			try
			{

				if (StationId <= 0)
				{
					responseData.Message = "Not a valid Station";
					return responseData;
				}
				var allServers = await _context.StreamServer
			.Where(s => s.IsActive == true && s.IsDeleted == false)
			.ToListAsync();

				// Get all mappings for the station where IsActive = 1
				var mappedServerTypes = await _context.StreamStationsMapping
					.Where(m => m.StationId == StationId && m.IsActive == true)
					.Select(m => m.ServerId)
					.ToListAsync();

				// Build the response
				var response = allServers.Select(s => new KeyValResponseChecked
				{
					Id = s.Id,
					Name = s.ServerName,
					Checked = mappedServerTypes.Contains(s.Id)
				}).ToList();

				responseData.StatusCode = 200;
				responseData.Message = "Stream server list found";
				responseData.Entity = response;
				return responseData;
			}
			catch (Exception ex)
			{
				responseData.Message = ex.Message;
				responseData.StatusCode = 500;
				return responseData;
			}
		}
        public async Task<ResponseData> MapServerToStation(ServerMapDTO model)
        {
            ResponseData responseData = new ResponseData();
            responseData.StatusCode = 201;
            responseData.Message = "Something went wrong. Please try again later.";
            try
            {
                if (model == null || model.StationId <= 0)
                {
                    responseData.StatusCode = 400;
                    responseData.Message = "Not a station";
                    return responseData;
                }

                List<StreamStationsMapping> lstMapping = new List<StreamStationsMapping>();
                lstMapping = await _context.StreamStationsMapping.Where(x => x.StationId == model.StationId).ToListAsync();
                if (lstMapping != null && lstMapping.Count > 0)
                {
                    foreach (var item in lstMapping)
                    {
                        item.IsActive = false;
                        _context.StreamStationsMapping.Update(item);
                        await _context.SaveChangesAsync();
                    }
                }
                foreach (var item in model.ServerId)
                {
                    StreamStationsMapping userChannelMapping = new();


                    userChannelMapping = await _context.StreamStationsMapping.FirstOrDefaultAsync(x => x.ServerId == item && x.StationId== model.StationId);
                    if (userChannelMapping != null)
                    {
                        userChannelMapping.IsActive = true;
                        _context.StreamStationsMapping.Update(userChannelMapping);
                        await _context.SaveChangesAsync();
                    }
                    else
                    {
                        userChannelMapping = new();
                        userChannelMapping.StationId = model.StationId;
                        userChannelMapping.ServerId = item;
                        userChannelMapping.IsActive = true;
                        await _context.StreamStationsMapping.AddAsync(userChannelMapping);
                        await _context.SaveChangesAsync();
                    }

                }

               
                responseData.StatusCode = 200;
                responseData.Message = "Station mapped successfully";
                return responseData;

            }
            catch (Exception ex)
            {
                responseData.Message = ex.Message;
                responseData.StatusCode = 500;
                return responseData;
            }
        }
    }
}
