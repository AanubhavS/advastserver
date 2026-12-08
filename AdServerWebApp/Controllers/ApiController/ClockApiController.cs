 using Application.DTOs;
using Application.Interface;
using Application.Wrappers;
using Azure.Core;
using Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Persistence.SharedServices;
using System.Net.Http.Headers;
using System.Text.Json;

namespace AdServerWebApp.Controllers.ApiController
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class ClockApiController : ControllerBase
    {
        private readonly IClockServices _clockServices;
		private readonly IConfiguration _configuration;
        private readonly IGeoLocatorService _geoLocatorService;
        private readonly ItrukastappsServerDbContext _contextTrukast;

        public ClockApiController(IClockServices clockServices, IConfiguration configuration, IGeoLocatorService geoLocatorService, ItrukastappsServerDbContext contextTrukast)
		{
			_clockServices = clockServices;
			_configuration = configuration;
			_geoLocatorService = geoLocatorService;
            _contextTrukast = contextTrukast;
        }
        [HttpPost("SaveClockSettings")]
        public async Task<IActionResult> SaveClockSettings([FromForm] SaveClockSettingRequest request, CancellationToken cancellationToken)
        {
            if (request == null)
            {
                return BadRequest("Invalid request data.");
            }
            try
            {
                var response = await _clockServices.SaveClockSettingsAsync(request, cancellationToken);
                return Ok(response);
            }
          catch(Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }
        [HttpGet("GetSaveClockSetting")]
        public async Task<IActionResult> GetSaveClockSetting(string userId, CancellationToken cancellationToken)
        {
           
            try
            {
                var response = await _clockServices.GetSaveClockSettingAync(userId, cancellationToken);
                return Ok(response);
            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }
        [HttpPost("ResetClockSettings")]
        public async Task<IActionResult> ResetClockSettings( string UserId , CancellationToken cancellationToken)
        {
            if (UserId == null)
            {
                return BadRequest("Invalid request data.");
            }
            try
            {
                var response = await _clockServices.ResetClockSettingsAsync(UserId, cancellationToken);
                return Ok(response);
            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }
        [HttpGet("GetInformationType")]
        public async Task<IActionResult> GetInformationType( CancellationToken cancellationToken)
        {
            try
            {
                var response = await _clockServices.GetInformationTypeAsync( cancellationToken);
                return Ok(response);
            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }
		[HttpGet("GetConnection")]
		public async Task<IActionResult> GetConnection([FromQuery] string channelName, CancellationToken cancellationToken)
		{
			try
			{
				ResponseData response = new ResponseData();
				response.StatusCode = 201;
				response.Message = "No result fount";
				List<ListenerHistory> apiList= await _clockServices.GetConnectionAsync(channelName, cancellationToken);
				var enrichedConnections = new List<object>();
				if (apiList != null && apiList.Count>0)
                {
                    foreach (var conn in apiList)
                    {
						var geoResult = await _geoLocatorService.GetLocationAsync(conn.IpAddress, cancellationToken);

						enrichedConnections.Add(new
						{
							Country = geoResult.Country,
							IP = conn.IpAddress,
							Agent = conn.UserAgent,
							Connected = conn.LoginTime.ToString(),
							Geo = geoResult // Includes City, Region, Country, Latitude, Longitude
						});
					}

					response.StatusCode = 200;
					response.Message = "Success";
					response.Entity = enrichedConnections;
					response.Id = apiList.Count.ToString();
                }
				return StatusCode(response.StatusCode, response);
			}
			catch (Exception ex)
			{
				return StatusCode(500, ex.Message);
			}
			//var hostname = _configuration["StreamingApi:Host"];
			//var port = _configuration["StreamingApi:Port"];
			//var serverId = _configuration["StreamingApi:ServerId"];
			//var bearerToken = _configuration["StreamingApi:BearerToken"];
			//var serviceInfoUrl = $"https://{hostname}:{port}/api/{serverId}/media-service/connections";

			//using var httpClient = new HttpClient();
			//httpClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", bearerToken);

			//try
			//{
			//	var serviceInfoResponse = await httpClient.GetAsync(serviceInfoUrl, cancellationToken);
			//	serviceInfoResponse.EnsureSuccessStatusCode();
			//	var serviceInfoJson = await serviceInfoResponse.Content.ReadAsStringAsync(cancellationToken);

			//	var root = JsonDocument.Parse(serviceInfoJson);
			//	var connections = root.RootElement.GetProperty("data").EnumerateArray();

			//	var enrichedConnections = new List<object>();

			//	foreach (var conn in connections)
			//	{
			//		var ip = conn.GetProperty("hostname").GetString();
			//		var geoResult = await _geoLocatorService.GetLocationAsync(ip, cancellationToken);

			//		enrichedConnections.Add(new
			//		{
			//			Country = conn.GetProperty("country_name").GetString(),
			//			IP = ip,
			//			Agent = conn.GetProperty("agent").GetString(),
			//			Connected = conn.GetProperty("connecttime").GetString(),
			//			Geo = geoResult // Includes City, Region, Country, Latitude, Longitude
			//		});
			//	}

			//	return Ok(new
			//	{
			//		Total = enrichedConnections.Count,
			//		Data = enrichedConnections
			//	});
			//}
			//catch (Exception ex)
			//{
			//	return StatusCode(500, new { error = ex.Message });
			//}
		}

        [HttpPost("StationClockDataFromDb")]
        public async Task<IActionResult> StationClockDataFromDb([FromBody] ClockDataRequest request)
        {
            try
            {
                // Dictionary: key = stationName, value = mountPoint
                var requestStationMap = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);

                if (request?.StationNames != null && request?.MountPoints != null)
                {
                    for (int i = 0; i < request.StationNames.Count; i++)
                    {
                        var stationName = request.StationNames[i]?.Trim();
                        var mountPoint = i < request.MountPoints.Count ? request.MountPoints[i]?.Trim() : null;

                        if (!string.IsNullOrWhiteSpace(stationName))
                        {
                            requestStationMap[stationName.ToLowerInvariant()] = mountPoint ?? "";
                        }
                    }
                }
                var now = DateTime.Now;
                var targetTimeYesterday = now.AddDays(-1);
                // Fetch raw data first
                var rawStations = await _contextTrukast.StationDetails
                    .Where(s =>
                        request.StationNames.Contains(s.StationName) ||
                        request.MountPoints.Contains(s.StationName))
                    .Select(s => new
                    {
                        s.StationName,
                        CurrentListenerCount = s.Listenter,
                        PeakListenerCount = s.PeakListenter,
                        EncoderStatus = _contextTrukast.StationLog
                            .Where(l => l.MountPoint == s.StationName)
                            .OrderByDescending(l => l.StartTime)
                            .ThenByDescending(l => l.LastChecked)
                            .Select(l => l.IsActive)
                            .FirstOrDefault(),
                        MetaStatus = _contextTrukast.StationLog
                            .Where(l => l.MountPoint == s.StationName)
                            .OrderByDescending(l => l.StartTime)
                            .ThenByDescending(l => l.LastChecked)
                            .Select(l => l.HasMetadata)
                            .FirstOrDefault(),
                        ListenersYesterdaySameTime = _contextTrukast.ListenerHistory
                            .Where(h =>
                            h.MountPoint == s.StationName &&
                            h.LoginTime <= targetTimeYesterday &&
                            (h.LogoutTime == null || h.LogoutTime >= targetTimeYesterday))
                            .Count()
                    })
                    .ToListAsync();

                // Apply mapping after query (client-side)
                var stationStatuses = rawStations.Select(s =>
                {
                    var match = requestStationMap
                        .FirstOrDefault(kvp =>
                            kvp.Key.Equals(s.StationName, StringComparison.OrdinalIgnoreCase) ||
                            kvp.Value.Equals(s.StationName, StringComparison.OrdinalIgnoreCase));

                    string channelName = !string.IsNullOrEmpty(match.Key) ? match.Key : s.StationName;

                    return new
                    {
                        ChannelName = channelName,
                        s.EncoderStatus,
                        s.MetaStatus,
                        s.CurrentListenerCount,
                        s.PeakListenerCount,
                        s.ListenersYesterdaySameTime
                    };
                }).ToList();

                return Ok(new { StatusCode = 200, Details = stationStatuses });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { StatusCode = 500, Message = ex.Message });
            }
        }

    }
}
