using Application.DTOs;
using Application.Interface;
using Application.Wrappers;
using Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Persistence.Context;
using System.Net;
using System.Net.Http.Headers;
using System.Text.Json;
using static System.Collections.Specialized.BitVector32;

namespace AdServerWebApp.Controllers.ApiController
{
	[AllowAnonymous]
	[Route("api/[controller]")]
	[ApiController]
	public class StreamDashboardApiController : ControllerBase
	{
		private readonly IConfiguration _configuration;
		private readonly ItrukastappsServerDbContext _contextTrukast;
		private readonly IAdServerDbContext _context;

		public StreamDashboardApiController(IConfiguration configuration, ItrukastappsServerDbContext contextTrukast, IAdServerDbContext context)
		{
			_configuration = configuration;
			_contextTrukast = contextTrukast;
			_context = context;
		}
		[HttpGet("connectionHistory")]
		public async Task<IActionResult> GetConnectionHistory()
		{
			try
			{
				var hostname = _configuration["StreamingApi:Host"];
				var port = _configuration["StreamingApi:Port"];
				var serverId = _configuration["StreamingApi:ServerId"];
				var bearerToken = _configuration["StreamingApi:BearerToken"];

				var apiUrl = $"https://{hostname}:{port}/api/{serverId}/media-service/connectionHistory";

				using var httpClient = new HttpClient();
				httpClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", bearerToken);

				var response = await httpClient.GetAsync(apiUrl);
				response.EnsureSuccessStatusCode();

				var content = await response.Content.ReadAsStringAsync();
				return Content(content, "application/json");
			}
			catch (HttpRequestException httpEx)
			{
				return StatusCode(502, new { error = "Error calling the remote API", details = httpEx.Message });
			}
			catch (Exception ex)
			{
				return StatusCode(500, new { error = "Internal server error", details = ex.Message });
			}
		}

		[HttpGet("activeSessions")]
		public async Task<IActionResult> GetActiveSessions()
		{
			var hostname = _configuration["StreamingApi:Host"];
			var port = _configuration["StreamingApi:Port"];
			var serverId = _configuration["StreamingApi:ServerId"];
			var bearerToken = _configuration["StreamingApi:BearerToken"];

			var serviceInfoUrl = $"https://{hostname}:{port}/api/{serverId}/media-service/serviceInfo?extra=1";
			var statisticsUrl = $"https://{hostname}:{port}/api/0/Statistics";

			using var httpClient = new HttpClient();
			httpClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", bearerToken);

			try
			{
				// Call /media-service/serviceInfo for activeSessions
				var serviceInfoResponse = await httpClient.GetAsync(serviceInfoUrl);
				serviceInfoResponse.EnsureSuccessStatusCode();
				var serviceInfoJson = await serviceInfoResponse.Content.ReadAsStringAsync();
				using var serviceInfoDoc = JsonDocument.Parse(serviceInfoJson);
				int activeSessions = 0;
				if (serviceInfoDoc.RootElement.TryGetProperty("connections", out var connectionsProp))
				{
					if (connectionsProp.ValueKind == JsonValueKind.Number)
						activeSessions = connectionsProp.GetInt32();
					else if (connectionsProp.ValueKind == JsonValueKind.String && int.TryParse(connectionsProp.GetString(), out var parsed))
						activeSessions = parsed;
				}
				// Call /Statistics for topMediaServices
				var statisticsResponse = await httpClient.GetAsync(statisticsUrl);
				statisticsResponse.EnsureSuccessStatusCode();
				var statisticsJson = await statisticsResponse.Content.ReadAsStringAsync();
				using var statisticsDoc = JsonDocument.Parse(statisticsJson);

				var topServices = new List<object>();
				if (statisticsDoc.RootElement.TryGetProperty("topMediaServices", out var topMediaServicesProp) &&
					topMediaServicesProp.ValueKind == JsonValueKind.Array)
				{
					foreach (var item in topMediaServicesProp.EnumerateArray().Take(3))
					{
						var id = item.GetProperty("unique_id").GetString();
						var conns = item.GetProperty("connections").GetInt32();
						topServices.Add(new
						{
							unique_id = id,
							connections = conns
						});
					}
				}

				// Return combined result
				return Ok(new
				{
					activeSessions,
					topMediaServices = topServices
				});
			}
			catch (Exception ex)
			{
				return StatusCode(500, new { error = ex.Message });
			}
		}

		[HttpGet("SessionStartsAllStream")]
		public async Task<IActionResult> GetSessionStartsAllStream()
		{
			try
			{
				var hostname = _configuration["StreamingApi:Host"];
				var port = _configuration["StreamingApi:Port"];
				var bearerToken = _configuration["StreamingApi:BearerToken"];

				using var httpClient = new HttpClient();
				httpClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", bearerToken);

				// Step 1: Get top media services
				var statsUrl = $"https://{hostname}:{port}/api/0/Statistics";
				var statsResponse = await httpClient.GetAsync(statsUrl);
				statsResponse.EnsureSuccessStatusCode();
				var statsContent = await statsResponse.Content.ReadAsStringAsync();
				using var statsDoc = JsonDocument.Parse(statsContent);

				var topServices = statsDoc.RootElement
					.GetProperty("topMediaServices")
					.EnumerateArray()
					.Take(3)
					.Select(e => new
					{
						id = e.GetProperty("id").GetInt32(),
						unique_id = e.GetProperty("unique_id").GetString()
					})
					.ToList();

				var resultServices = new List<object>();

				foreach (var service in topServices)
				{
					var apiUrl = $"https://{hostname}:{port}/api/{service.id}/media-service/connectionHistory";
					var response = await httpClient.GetAsync(apiUrl);

					if (!response.IsSuccessStatusCode)
						continue;

					var content = await response.Content.ReadAsStringAsync();
					using var doc = JsonDocument.Parse(content);

					if (doc.RootElement.TryGetProperty("data", out var dataArray))
					{
						var totalSessions = dataArray.EnumerateArray()
							.Select(x => x.GetInt32())
							.Sum();

						resultServices.Add(new
						{
							unique_id = service.unique_id,
							sessions = totalSessions
						});
					}
				}

				return Ok(new
				{
					services = resultServices
				});
			}
			catch (HttpRequestException httpEx)
			{
				return StatusCode(502, new { error = "Error calling the remote API", details = httpEx.Message });
			}
			catch (Exception ex)
			{
				return StatusCode(500, new { error = "Internal server error", details = ex.Message });
			}
		}
		[HttpGet("serviceInfo")]
		public async Task<IActionResult> GetServiceInfo()
		{
			try
			{
				var hostname = _configuration["StreamingApi:Host"];
				var port = _configuration["StreamingApi:Port"];
				var serverId = _configuration["StreamingApi:ServerId"];
				var bearerToken = _configuration["StreamingApi:BearerToken"];

				var apiUrl = $"https://{hostname}:{port}/api/{serverId}/media-service/serviceInfo?extra=1";

				using var httpClient = new HttpClient();
				httpClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", bearerToken);

				var response = await httpClient.GetAsync(apiUrl);
				response.EnsureSuccessStatusCode();

				var content = await response.Content.ReadAsStringAsync();
				return Content(content, "application/json");
			}
			catch (HttpRequestException httpEx)
			{
				return StatusCode(502, new { error = "Error calling the remote API", details = httpEx.Message });
			}
			catch (Exception ex)
			{
				return StatusCode(500, new { error = "Internal server error", details = ex.Message });
			}
		}

		[HttpGet("ListenerMetrics")]
		public async Task<IActionResult> GetListenerMetrics()
		{
			var hostname = _configuration["StreamingApi:Host"];
			var port = _configuration["StreamingApi:Port"];
			var username = _configuration["StreamingApi:Username"];
			var password = _configuration["StreamingApi:Password"];
			var baseUrl = $"https://{hostname}:{port}";
			var summaryUrl = $"{baseUrl}/controller/Reporting/2/getSummaryListenersData";
			var sessionsUrl = $"{baseUrl}/controller/Reporting/2/getSessionsData";
			var bounceRateUrl = $"{baseUrl}/controller/Reporting/2/getSessionLengthsData";
			var handler = new HttpClientHandler
			{
				CookieContainer = new CookieContainer(),
				UseCookies = true,
				AllowAutoRedirect = true,
				ServerCertificateCustomValidationCallback = (sender, cert, chain, errors) => true
			};

			using var client = new HttpClient(handler);
			client.BaseAddress = new Uri(baseUrl);

			// Step 1: Login to MediaCP
			var loginContent = new FormUrlEncodedContent(new[]
			{
				new KeyValuePair<string, string>("username", username),
				new KeyValuePair<string, string>("user_password", password)
			});

			var loginResponse = await client.PostAsync("/", loginContent);
			var loginHtml = await loginResponse.Content.ReadAsStringAsync();

			if (!loginHtml.Contains("logout", StringComparison.OrdinalIgnoreCase))
				return Unauthorized("Login failed or session not established.");

			// Step 2: Prepare form data for API calls
			//string dateUtc = DateTime.UtcNow.Date.ToString("yyyy-MM-ddTHH:mm:ss.000Z");
			string dateUtc = DateTime.UtcNow.Date.AddDays(-1).ToString("yyyy-MM-dd'T'HH:mm:ss.000Z");
			//string dateUtc = "2025-07-19T18:30:00.000Z";

			var formData = new FormUrlEncodedContent(new[]
			{
				new KeyValuePair<string, string>("startDate", dateUtc),
				new KeyValuePair<string, string>("endDate", dateUtc),
				new KeyValuePair<string, string>("mountPoint", "") // or provide actual mount point
            });

			// Step 3: Call stats APIs
			var summaryResponse = await client.PostAsync(summaryUrl, formData);
			var sessionsResponse = await client.PostAsync(sessionsUrl, formData);
			var bounceRateResponse = await client.PostAsync(bounceRateUrl, formData);
			if (!summaryResponse.IsSuccessStatusCode || !sessionsResponse.IsSuccessStatusCode || !bounceRateResponse.IsSuccessStatusCode)
				return StatusCode(500, "Failed to fetch stats from server.");

			var summaryJson = await summaryResponse.Content.ReadAsStringAsync();
			var sessionsJson = await sessionsResponse.Content.ReadAsStringAsync();

			var summaryData = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(summaryJson);
			var sessionsData = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(sessionsJson);

			var bounceRateJson = await bounceRateResponse.Content.ReadAsStringAsync();
			var bounceRateData = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(bounceRateJson);
			var sessionBuckets = bounceRateData.TryGetValue("data", out var bucketArray) && bucketArray.ValueKind == JsonValueKind.Array
				? bucketArray.EnumerateArray().Select(x => int.TryParse(x.ToString(), out var val) ? val : 0).ToList()
				: new List<int>();
			int bounced = sessionBuckets.Count > 0 ? sessionBuckets[0] : 0;
			int totalSessions = sessionBuckets.Sum();

			double bounceRate = totalSessions > 0 ? (double)bounced / totalSessions * 100 : 0;
			var tlh = summaryData.TryGetValue("tlh", out var tlhVal) ? tlhVal.GetDouble().ToString("0.##") : "0";
			var avgSession = sessionsData.TryGetValue("avg_session_length", out var avgVal) ? avgVal.GetDouble().ToString("0.##") : "0";

			return Ok(new
			{
				totalListeningHours = tlh,
				averageTimeSpentListening = avgSession,
				bounceRate = Math.Round(bounceRate, 2)
			});

		}

		[HttpGet("TopStationSummary")]
		public async Task<IActionResult> GetTopStationSummary()
		{
			try
			{
				var hostname = _configuration["StreamingApi:Host"];
				var port = _configuration["StreamingApi:Port"];
				var bearerToken = _configuration["StreamingApi:BearerToken"];
				var username = _configuration["StreamingApi:Username"];
				var password = _configuration["StreamingApi:Password"];
				var baseUrl = $"https://{hostname}:{port}";
				using var httpClient = new HttpClient();
				httpClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", bearerToken);

				// Step 1: Get top 3 media services
				var statsUrl = $"https://{hostname}:{port}/api/0/Statistics";
				var statsResponse = await httpClient.GetAsync(statsUrl);
				statsResponse.EnsureSuccessStatusCode();

				var statsJson = await statsResponse.Content.ReadAsStringAsync();
				using var statsDoc = JsonDocument.Parse(statsJson);
				var topServices = statsDoc.RootElement
					.GetProperty("topMediaServices")
					.EnumerateArray()
					.Take(3)
					.Select(e => new
					{
						id = e.GetProperty("id").GetInt32(),
						unique_id = e.GetProperty("unique_id").GetString()
					})
					.ToList();

				// Step 2: Login once to MediaCP for scraping
				var loginUrl = $"{baseUrl}/";


				var handler = new HttpClientHandler
				{
					CookieContainer = new CookieContainer(),
					UseCookies = true,
					AllowAutoRedirect = true,
					ServerCertificateCustomValidationCallback = (_, _, _, _) => true
				};

				using var client = new HttpClient(handler) { BaseAddress = new Uri(baseUrl) };

				var loginContent = new FormUrlEncodedContent(new[]
				{
					new KeyValuePair<string, string>("username", username),
					new KeyValuePair<string, string>("user_password", password)
				});

				var loginResponse = await client.PostAsync("/", loginContent);
				var loginHtml = await loginResponse.Content.ReadAsStringAsync();

				if (!loginHtml.Contains("logout", StringComparison.OrdinalIgnoreCase))
					return Unauthorized("Login to MediaCP failed.");

				// Step 3: For each top station, fetch TLH and average session
				//var utcDate = DateTime.UtcNow.Date.ToString("yyyy-MM-ddTHH:mm:ss.000Z");
				string utcDate = DateTime.UtcNow.Date.AddDays(-1).ToString("yyyy-MM-dd'T'HH:mm:ss.000Z");

				var result = new List<object>();

				foreach (var station in topServices)
				{
					var formData = new FormUrlEncodedContent(new[]
					{
						new KeyValuePair<string, string>("startDate", utcDate),
						new KeyValuePair<string, string>("endDate", utcDate),
						new KeyValuePair<string, string>("mountPoint", station.unique_id)
					});
					var summaryUrl = $"{baseUrl}/controller/Reporting/{station.id}/getSummaryListenersData";
					var sessionsUrl = $"{baseUrl}/controller/Reporting/{station.id}/getSessionsData";
					var summaryRes = await client.PostAsync(summaryUrl, formData);
					var sessionsRes = await client.PostAsync(sessionsUrl, formData);

					if (!summaryRes.IsSuccessStatusCode || !sessionsRes.IsSuccessStatusCode)
						continue;

					var summaryJson = await summaryRes.Content.ReadAsStringAsync();
					var sessionsJson = await sessionsRes.Content.ReadAsStringAsync();

					var summaryData = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(summaryJson);
					var sessionsData = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(sessionsJson);

					double tlh = summaryData.TryGetValue("tlh", out var tlhVal) ? tlhVal.GetDouble() : 0;
					double avgSessionLength = sessionsData.TryGetValue("avg_session_length", out var avgVal) ? avgVal.GetDouble() : 0;
					double avgMinutes = Math.Round(avgSessionLength * 60);

					result.Add(new
					{
						name = station.unique_id,
						listeningHours = Math.Round(tlh, 2),
						averageListeningMinutes = avgMinutes
					});
				}

				return Ok(new { services = result });
			}
			catch (HttpRequestException httpEx)
			{
				return StatusCode(502, new { error = "Error contacting API", details = httpEx.Message });
			}
			catch (Exception ex)
			{
				return StatusCode(500, new { error = "Server error", details = ex.Message });
			}
		}

		[HttpGet("DashboardData")]
		public async Task<IActionResult> GetDashboardData()
		{
			var hostname = _configuration["StreamingApi:Host"];
			var port = _configuration["StreamingApi:Port"];
			var serverId = _configuration["StreamingApi:ServerId"];
			var bearerToken = _configuration["StreamingApi:BearerToken"];
			var username = _configuration["StreamingApi:Username"];
			var password = _configuration["StreamingApi:Password"];
			var baseUrl = $"https://{hostname}:{port}";

			using var httpClient = new HttpClient();
			httpClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", bearerToken);

			var responseData = new DashboardDataResponse();

			try
			{
				// -------------------- Connection History --------------------
				var connectionHistoryUrl = $"{baseUrl}/api/{serverId}/media-service/connectionHistory";
				var connHistoryRes = await httpClient.GetAsync(connectionHistoryUrl);
				responseData.ConnectionHistory = await connHistoryRes.Content.ReadAsStringAsync();

				// -------------------- Active Sessions & Top Media Services --------------------
				var serviceInfoUrl = $"{baseUrl}/api/{serverId}/media-service/serviceInfo?extra=1";
				var statisticsUrl = $"{baseUrl}/api/0/Statistics";

				var serviceInfoRes = await httpClient.GetAsync(serviceInfoUrl);
				var statisticsRes = await httpClient.GetAsync(statisticsUrl);

				var serviceInfoJson = await serviceInfoRes.Content.ReadAsStringAsync();
				var statisticsJson = await statisticsRes.Content.ReadAsStringAsync();

				using var serviceDoc = JsonDocument.Parse(serviceInfoJson);
				using var statsDoc = JsonDocument.Parse(statisticsJson);

				int active = serviceDoc.RootElement.TryGetProperty("connections", out var connProp)
					? (connProp.ValueKind == JsonValueKind.Number ? connProp.GetInt32() : int.TryParse(connProp.GetString(), out var v) ? v : 0)
					: 0;

				var topMedia = new List<object>();
				if (statsDoc.RootElement.TryGetProperty("topMediaServices", out var mediaArray))
				{
					foreach (var item in mediaArray.EnumerateArray().Take(3))
					{
						var id = item.GetProperty("unique_id").GetString();
						var conns = item.GetProperty("connections").GetInt32();
						topMedia.Add(new { unique_id = id, connections = conns });
					}
				}

				responseData.ActiveSessions = new ActiveSessionData
				{
					activeSessions = active,
					topMediaServices = topMedia
				};

				// -------------------- Session Starts All Stream --------------------
				var topMediaList = statsDoc.RootElement
					.GetProperty("topMediaServices")
					.EnumerateArray()
					.Take(3)
					.Select(e => new
					{
						id = e.GetProperty("id").GetInt32(),
						unique_id = e.GetProperty("unique_id").GetString()
					})
					.ToList();

				var sessionStarts = new List<object>();
				foreach (var s in topMediaList)
				{
					var url = $"{baseUrl}/api/{s.id}/media-service/connectionHistory";
					var res = await httpClient.GetAsync(url);
					if (!res.IsSuccessStatusCode) continue;
					var content = await res.Content.ReadAsStringAsync();
					using var doc = JsonDocument.Parse(content);
					if (doc.RootElement.TryGetProperty("data", out var dataArr))
					{
						var total1 = dataArr.EnumerateArray().Select(x => x.GetInt32()).Sum();
						sessionStarts.Add(new { unique_id = s.unique_id, sessions = total1 });
					}
				}
				responseData.SessionStartsAllStream = new { services = sessionStarts };

				// -------------------- Service Info (Raw JSON) --------------------
				responseData.ServiceInfo = serviceDoc.RootElement.Clone();

				// -------------------- Login Session for HTML Scraping APIs --------------------
				var handler = new HttpClientHandler
				{
					CookieContainer = new CookieContainer(),
					UseCookies = true,
					AllowAutoRedirect = true,
					ServerCertificateCustomValidationCallback = (_, _, _, _) => true
				};
				using var cookieClient = new HttpClient(handler) { BaseAddress = new Uri(baseUrl) };

				var loginForm = new FormUrlEncodedContent(new[]
				{
			new KeyValuePair<string, string>("username", username),
			new KeyValuePair<string, string>("user_password", password)
		});
				var loginRes = await cookieClient.PostAsync("/", loginForm);
				var loginHtml = await loginRes.Content.ReadAsStringAsync();
				if (!loginHtml.Contains("logout", StringComparison.OrdinalIgnoreCase))
					return Unauthorized("Login failed.");

				string utcDate = DateTime.UtcNow.Date.AddDays(-1).ToString("yyyy-MM-dd'T'HH:mm:ss.000Z");

				// -------------------- Listener Metrics --------------------
				var summaryUrl = $"{baseUrl}/controller/Reporting/2/getSummaryListenersData";
				var sessionsUrl = $"{baseUrl}/controller/Reporting/2/getSessionsData";
				var bounceRateUrl = $"{baseUrl}/controller/Reporting/2/getSessionLengthsData";
				var form = new FormUrlEncodedContent(new[]
				{
			new KeyValuePair<string, string>("startDate", utcDate),
			new KeyValuePair<string, string>("endDate", utcDate),
			new KeyValuePair<string, string>("mountPoint", "")
		});

				var sumRes = await cookieClient.PostAsync(summaryUrl, form);
				var sesRes = await cookieClient.PostAsync(sessionsUrl, form);
				var bounceRes = await cookieClient.PostAsync(bounceRateUrl, form);

				var sumJson = await sumRes.Content.ReadAsStringAsync();
				var sesJson = await sesRes.Content.ReadAsStringAsync();
				var bounceJson = await bounceRes.Content.ReadAsStringAsync();

				var sumData = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(sumJson);
				var sesData = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(sesJson);
				var bounceData = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(bounceJson);

				var buckets = bounceData.TryGetValue("data", out var arr) && arr.ValueKind == JsonValueKind.Array
					? arr.EnumerateArray().Select(x => int.TryParse(x.ToString(), out var val) ? val : 0).ToList()
					: new List<int>();
				int bounced = buckets.Count > 0 ? buckets[0] : 0;
				int total = buckets.Sum();
				double bounceRate = total > 0 ? (double)bounced / total * 100 : 0;

				responseData.ListenerMetrics = new ListenerMetricsData
				{
					totalListeningHours = sumData.TryGetValue("tlh", out var tlhVal) ? tlhVal.GetDouble().ToString("0.##") : "0",
					averageTimeSpentListening = sesData.TryGetValue("avg_session_length", out var avgVal) ? avgVal.GetDouble().ToString("0.##") : "0",
					bounceRate = Math.Round(bounceRate, 2)
				};

				// -------------------- Top Station Summary --------------------
				var topSummary = new List<object>();
				foreach (var s in topMediaList)
				{
					var stationForm = new FormUrlEncodedContent(new[]
					{
				new KeyValuePair<string, string>("startDate", utcDate),
				new KeyValuePair<string, string>("endDate", utcDate),
				new KeyValuePair<string, string>("mountPoint", s.unique_id)
			});

					var sumResS = await cookieClient.PostAsync($"{baseUrl}/controller/Reporting/{s.id}/getSummaryListenersData", stationForm);
					var sesResS = await cookieClient.PostAsync($"{baseUrl}/controller/Reporting/{s.id}/getSessionsData", stationForm);
					if (!sumResS.IsSuccessStatusCode || !sesResS.IsSuccessStatusCode) continue;

					var sumJsonS = await sumResS.Content.ReadAsStringAsync();
					var sesJsonS = await sesResS.Content.ReadAsStringAsync();

					var sumS = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(sumJsonS);
					var sesS = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(sesJsonS);

					double tlh = sumS.TryGetValue("tlh", out var tlhV) ? tlhV.GetDouble() : 0;
					double avgSession = sesS.TryGetValue("avg_session_length", out var avgV) ? avgV.GetDouble() : 0;

					topSummary.Add(new
					{
						id = s.id,
						name = s.unique_id,
						listeningHours = Math.Round(tlh, 2),
						averageListeningMinutes = Math.Round(avgSession * 60)
						//activeSessions = s.connections
					});
				}
				responseData.TopStationSummary = new TopStationSummaryData { services = topSummary };

				return Ok(responseData);
			}
			catch (Exception ex)
			{
				return StatusCode(500, new { error = "Server error", details = ex.Message });
			}
		}

        [HttpPost("DashboardDataFromDb")]
        public async Task<IActionResult> GetDashboardDataFromDb([FromBody] StreamDashboardDataRequest request)
        {
            try
            {
                if (request?.StationNames == null || !request.StationNames.Any())
                    return BadRequest(new { error = "No station name provided." });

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

                var stationNameList = (request.StationNames ?? new List<string>())
					.Select(x => x?.Trim().ToLowerInvariant())
					.Where(x => !string.IsNullOrEmpty(x)).ToList();

                var mountPointList = (request.MountPoints ?? new List<string>())
                    .Select(x => x?.Trim().ToLowerInvariant())
                    .Where(x => !string.IsNullOrEmpty(x)).ToList();

                var clientOffsetMinutes = request.ClientOffsetMinutes;

                // Fetch station details
                var latestStations = await _contextTrukast.StationDetails
				.Where(s => stationNameList.Contains(s.StationName.ToLower()) || mountPointList.Contains(s.StationName.ToLower())) 
				.ToListAsync();
					
                var stations = new List<object>();
                var connectionHistory = new List<object>();
                var stationsCumulative = new StationCumulativeData();
                object nowStatus = null;

                DateTime serverNow = DateTime.Now;
                DateTime endTime = serverNow;
                DateTime startTime = endTime.AddHours(-12);
                DateTime chartStartHour = serverNow.AddHours(-11).Date.AddHours(serverNow.AddHours(-11).Hour);

                // Fetch listener history for all stations
                //var listenerHistory = await _contextTrukast.ListenerHistory
                //    .Where(h => stationNameList.Contains(h.MountPoint) && h.LoginTime >= startTime && h.LoginTime <= endTime)
                //    .ToListAsync();
                var listenerHistory = await _contextTrukast.ListenerHistory
				.Where(h =>
					((stationNameList.Contains(h.MountPoint.ToLower())) || (mountPointList.Contains(h.MountPoint.ToLower())))
					&&
					(
						(h.LoginTime >= startTime && h.LoginTime <= endTime) ||
						(h.LoginTime < startTime && (h.LogoutTime == null || h.LogoutTime >= startTime))
					)
				)
				.ToListAsync();

                if (latestStations.Any())
                {
                    TimeSpan serverOffset = TimeZoneInfo.Local.GetUtcOffset(DateTime.Now);

                    // Build per-station connection history
                    foreach (var station in latestStations)
                    {
                        var mountPoint = station.StationName;
                        var history = new List<object>();

                        for (int i = 0; i < 12; i++)
                        {
                            var hourStart = chartStartHour.AddHours(i);
                            var hourEnd = hourStart.AddHours(1);

                            int listenerCount = listenerHistory.Count(l =>
                                l.MountPoint == mountPoint &&
                                l.LoginTime <= hourEnd &&
                                (l.LogoutTime == null || l.LogoutTime >= hourStart)
                            );

                            // Convert server-local time to UTC, then apply client offset
                            //DateTime labelTime = hourStart.ToUniversalTime().AddMinutes(clientOffsetMinutes);

                            // Proper timezone adjustment
                            DateTime labelTime = hourStart - serverOffset + TimeSpan.FromMinutes(clientOffsetMinutes);

                            history.Add(new
                            {
                                time = labelTime.ToString("hh tt"),
                                value = listenerCount
                            });
                        }

                        connectionHistory.Add(new
                        {
                            stationName = mountPoint,
                            history
                        });
                    }

                    // Cumulative Stats (across all stations)
                    int totalSessionsCumulative = listenerHistory.Count;
                    int activeSessionsCumulative = await _contextTrukast.ListenerHistory
					.CountAsync(h =>
						((stationNameList.Contains(h.MountPoint.ToLower())) || (mountPointList.Contains(h.MountPoint.ToLower())))
						&& h.LoginTime != null
						&& h.LogoutTime == null
					);

                    long totalConnectedSecondsCumulative = listenerHistory.Sum(h => h.ConnectedSecond);
                    double avgMinutesCumulative = totalSessionsCumulative > 0
                        ? totalConnectedSecondsCumulative / 60.0 / totalSessionsCumulative
                        : 0;

                    int bouncedCumulative = listenerHistory.Count(h => h.ConnectedSecond <= 10);
                    double bounceRateCumulative = totalSessionsCumulative > 0
                        ? bouncedCumulative * 100.0 / totalSessionsCumulative
                        : 0;

                    stationsCumulative.TotalListeningHoursCumulative = Math.Round(totalConnectedSecondsCumulative / 3600.0, 2);
                    stationsCumulative.AverageListeningMinutes = Math.Round(avgMinutesCumulative, 2);
                    stationsCumulative.SessionStarts = totalSessionsCumulative;
                    stationsCumulative.BounceRate = Math.Round(bounceRateCumulative, 2);
                    stationsCumulative.ActiveSessions = activeSessionsCumulative;

                    // Per-Station Stats
                    foreach (var station in latestStations)
                    {
                        var mountPoint = station.StationName;
                        string channelName = station.StationName;
                        // Check against dictionary
                        foreach (var kvp in requestStationMap)
                        {
                            if (station.StationName.Equals(kvp.Key, StringComparison.OrdinalIgnoreCase) ||
                                station.StationName.Equals(kvp.Value, StringComparison.OrdinalIgnoreCase))
                            {
                                channelName = kvp.Key; // always use the first value (stationName)
                                break;
                            }
                        }
                        var historyPerStation = listenerHistory.Where(h => h.MountPoint.ToLower() == mountPoint.ToLower()).ToList();

                        int totalSessions = historyPerStation.Count;
                        int activeSessions = historyPerStation.Count(h => h.LogoutTime == null);
                        long totalConnectedSeconds = historyPerStation.Sum(h => h.ConnectedSecond);
                        double avgMinutes = totalSessions > 0 ? totalConnectedSeconds / 60.0 / totalSessions : 0;

                        var latestStatus = await _contextTrukast.StationNowStatus
                            .Where(n => n.StationDetailsId == station.Id)
                            .OrderByDescending(n => n.CreatedAt)
                            .FirstOrDefaultAsync();

                        bool isOnline = latestStatus?.Status ?? false;
                        bool isBroadcasting = latestStatus?.IsBroadcasting ?? false;

                        stations.Add(new
                        {
                            channelName = channelName.ToUpper(),
                            stationName = station.StationName,
                            totalListeningHours = Math.Round(station.ConnectedSeconds / 3600.0, 2),
                            averageListeningMinutes = Math.Round(avgMinutes, 2),
                            sessionStarts = totalSessions,
                            activeSessions,
                            isOnline,
                            isBroadcasting
                        });

                        // Optional: only show detailed status for specific station
                        if (station.StationId == 2 && station.StationName == "KBYGFM" && latestStatus != null)
                        {
                            nowStatus = new
                            {
                                isOnline = latestStatus.Status,
                                isBroadcasting = latestStatus.IsBroadcasting,
                                track = latestStatus.Track,
                                artist = latestStatus.Artist,
                                cover = latestStatus.Cover
                            };
                        }
                    }
                }
                else
                {
                    // If station not found, return 12-hour dummy chart with adjusted client labels
                    var labels = Enumerable.Range(0, 12)
                        .Select(i => DateTime.Now.AddHours(-11 + i).AddMinutes(clientOffsetMinutes))
                        .Select(dt => dt.ToString("hh tt"))
                        .ToList();

					//var labels = Enumerable.Range(0, 12)
						//.Select(i => DateTime.UtcNow.AddHours(-11 + i).AddMinutes(clientOffsetMinutes))
						//.Select(dt => dt.ToString("hh tt"))
						//.ToList();

                    connectionHistory.Add(new
                    {
                        stationName = "N/A",
                        history = labels.Select(label => new { time = label, value = 0 }).ToList()
                    });
                }

                var result = new
                {
                    stationsCumulative,
                    stations,
                    connectionHistory,
                    nowStatus
                };

                return Ok(result);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Database error", details = ex.Message });
            }
        }

        [HttpGet("GetMappedStationsByUserId")]
		public IActionResult GetMappedStationsByUserId([FromQuery] string userId)
		{
			try
			{
				if (string.IsNullOrEmpty(userId))
					return BadRequest(new { StatusCode = 400, Message = "UserId is required." });

				var stationIds = _context.AspNetUsersStation
					.Where(x => x.UserId == userId && x.IsActive)
					.Select(x => x.StationId)
					.Distinct()
					.ToList();

				return Ok(new { StatusCode = 200, Entity = stationIds });
			}
			catch (Exception ex)
			{
				return StatusCode(500, new { StatusCode = 500, Message = "Error fetching mapped stations.", Error = ex.Message });
			}
		}
        [HttpPost("MainDashboardDataFromDb")]
        public async Task<IActionResult> GetMainDashboardDataFromDb([FromBody] MainDashboardRequest request)
        {
            try
            {
                var stationQuery = _contextTrukast.StationDetails.AsQueryable();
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

                // Normalize incoming lists for case-insensitive match
                var stationNamesNormalized = (request?.StationNames ?? new List<string>())
                    .Where(x => !string.IsNullOrWhiteSpace(x))
                    .Select(x => x.Trim().ToLowerInvariant())
                    .ToList();

                var mountPointsNormalized = (request?.MountPoints ?? new List<string>())
                    .Where(x => !string.IsNullOrWhiteSpace(x))
                    .Select(x => x.Trim().ToLowerInvariant())
                    .ToList();

                if (stationNamesNormalized.Any() || mountPointsNormalized.Any())
                {
                    // Filter by station name OR mount point (case-insensitive)
                    stationQuery = stationQuery.Where(s =>
                        (stationNamesNormalized.Contains((s.StationName ?? "").ToLower())) 
						|| (mountPointsNormalized.Contains((s.StationName ?? "").ToLower())));
                }
                else
                {
                    // Default fallback: top 3 stations by listening hours
                    stationQuery = stationQuery.OrderByDescending(s => s.ConnectedSeconds).Take(3);
                }

                var stationList = await stationQuery.ToListAsync();

                if (!stationList.Any())
                {
                    // Return default empty chart shape
                    var labels = Enumerable.Range(0, 12)
                        .Select(i => DateTime.Now.AddHours(-11 + i))
                        .Select(dt => dt.ToString("hh tt"))
                        .ToList();

                    return Ok(new
                    {
                        stations = new List<object>(),
                        connectionHistory = new List<object>
                {
                    new {
                        stationName = "N/A",
                        history = labels.Select(label => new { time = label, value = 0 }).ToList()
                    }
                },
                        nowStatus = new { isOnline = false, hasMetadata = false }
                    });
                }

                var stationResults = new List<object>();
                var connectionHistory = new List<object>();
                bool overallIsOnline = false;
                bool overallHasMetadata = false;

                DateTime endTime = DateTime.Now;
                DateTime startTime = endTime.AddHours(-12);
                DateTime chartStartHour = endTime.AddHours(-11).Date.AddHours(endTime.AddHours(-11).Hour);

                foreach (var station in stationList)
                {
                    // Use actual MountPoint value from StationDetails
                    var mountPoint = station.StationName ?? station.StationName ?? "";
                    string channelName = station.StationName;
                    // Check against dictionary
                    foreach (var kvp in requestStationMap)
                    {
                        if (station.StationName.Equals(kvp.Key, StringComparison.OrdinalIgnoreCase) ||
                            station.StationName.Equals(kvp.Value, StringComparison.OrdinalIgnoreCase))
                        {
                            channelName = kvp.Key; // always use the first value (stationName)
                            break;
                        }
                    }
                    // get listener history for this mountpoint in the last 12 hours (or overlapping sessions)
                    var listenerHistory = await _contextTrukast.ListenerHistory
                       .Where(h => h.MountPoint == mountPoint &&
                              (
                                  // Logged in within range
                                  (h.LoginTime >= startTime && h.LoginTime <= endTime)
                                  ||
                                  // OR logged in before but still connected within range
                                  (h.LoginTime < startTime &&
                                      (h.LogoutTime == null || h.LogoutTime >= startTime))
                              ))
                       .ToListAsync();

                    int totalSessions = listenerHistory.Count;
                    int activeSessions = await _contextTrukast.ListenerHistory
                        .CountAsync(h => h.MountPoint == mountPoint && h.LoginTime != null && h.LogoutTime == null);

                    long totalConnectedSeconds = listenerHistory.Sum(h => (h.ConnectedSecond));
                    double avgMinutes = totalSessions > 0 ? totalConnectedSeconds / 60.0 / totalSessions : 0;
                    int bounced = listenerHistory.Count(h => (h.ConnectedSecond) <= 60);
                    double bounceRate = totalSessions > 0 ? bounced * 100.0 / totalSessions : 0;

                    var latestLog = await _contextTrukast.StationLog
                        .Where(l => l.MountPoint == mountPoint)
                        .OrderByDescending(l => l.StartTime)
                        .FirstOrDefaultAsync();

                    bool isOnline = latestLog?.IsActive ?? false;
                    bool hasMetadata = latestLog?.HasMetadata ?? false;

                    if (isOnline) overallIsOnline = true;
                    if (hasMetadata) overallHasMetadata = true;

                    // Add per-station summary
                    stationResults.Add(new
                    {
						channelName = channelName.ToUpper(),
                        stationName = station.StationName,
                        totalListeningHours = Math.Round((station.ConnectedSeconds) / 3600.0, 2),
                        averageListeningMinutes = Math.Round(avgMinutes, 2),
                        sessionStarts = totalSessions,
                        bounceRate = Math.Round(bounceRate, 2),
                        activeSessions = activeSessions,
                        isOnline = isOnline,
                        hasMetadata = hasMetadata
                    });

                    // Add 12-hour chart per station
                    var history = new List<object>();

                    for (int i = 0; i < 12; i++)
                    {
                        var hourStart = chartStartHour.AddHours(i);
                        var hourEnd = hourStart.AddHours(1);

                        int listenerCount = listenerHistory.Count(h =>
                            h.LoginTime <= hourEnd &&
                            (h.LogoutTime == null || h.LogoutTime >= hourStart)
                        );

                        history.Add(new
                        {
                            time = hourStart.ToString("hh tt"),
                            value = listenerCount
                        });
                    }

                    connectionHistory.Add(new
                    {
                        stationName = station.StationName,
                        history = history
                    });
                }

                return Ok(new
                {
                    stations = stationResults,
                    connectionHistory = connectionHistory,
                    nowStatus = new
                    {
                        isOnline = overallIsOnline,
                        hasMetadata = overallHasMetadata
                    }
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = "Internal Server Error", details = ex.Message });
            }
        }
        [HttpGet("GetListeners24Hour")]
        public async Task<IActionResult> GetListeners24Hour(string mountPoint, int? channelId, DateTime? startDateTime = null)
        {
            var startTime = startDateTime.HasValue ? startDateTime.Value.AddHours(-24) : DateTime.Now.AddHours(-24);
            var endTime = startTime.AddHours(24);

            // Get listener history
            var records = await _contextTrukast.ListenerHistory
                .Where(x => x.MountPoint == mountPoint &&
                           (x.LoginTime < endTime && (x.LogoutTime == null || x.LogoutTime > startTime)))
                .ToListAsync();

            // Get schedules for this channel
            var scheduleShows = new List<ScheduleShow>();
            if (channelId.HasValue)
            {
                scheduleShows = await _context.ScheduleShow
                    .Where(s => s.StationId == channelId.Value)
                    .ToListAsync();
            }

            var result = new List<ListenerIntervalResponse>();

            for (int i = 0; i < 144; i++)
            {
                var intervalStart = startTime.AddMinutes(i * 10);
                var intervalEnd = intervalStart.AddMinutes(10);

                int listenerCount = records.Count(r =>
                    r.LoginTime < intervalEnd &&
                    (r.LogoutTime == null || r.LogoutTime > intervalStart));

                // Default color (no schedule)
                string barColor = "#44444E";

                if (scheduleShows.Any())
                {
                    int intervalDay = ((int)intervalStart.DayOfWeek + 1); // Sunday=1
                    foreach (var schedule in scheduleShows)
                    {
                        if (schedule.ScheduleDayId != intervalDay) continue;

                        var showStart = intervalStart.Date.Add(schedule.StartTime);
                        var showEnd = intervalStart.Date.Add(schedule.EndTime);

                        // Handle overnight shows
                        if (showEnd <= showStart)
                            showEnd = showEnd.AddDays(1);

                        if (intervalStart >= showStart && intervalStart < showEnd)
                        {
                            barColor = schedule.ScheduleColour ?? "#44444E";
                            break;
                        }
                    }
                }

                result.Add(new ListenerIntervalResponse
                {
                    TimeLabel = intervalStart.ToString("hh:mm tt"),
                    ListenerCount = listenerCount,
                    BarColor = barColor
                });
            }

            return Ok(result);
        }
        [HttpGet("GetListenersLastHour")]
        public async Task<IActionResult> GetListenersLastHour(string mountPoint, int? channelId, DateTime? startDateTime = null)
        {
            var startTime = startDateTime.HasValue
                ? startDateTime.Value.AddHours(-1)
                : DateTime.Now.AddHours(-1);

            var endTime = startTime.AddHours(1);

            // Get listeners
            var records = await _contextTrukast.ListenerHistory
                .Where(x => x.MountPoint == mountPoint &&
                           (x.LoginTime < endTime && (x.LogoutTime == null || x.LogoutTime > startTime)))
                .ToListAsync();

            // Get schedules for this channel
            var scheduleShows = new List<ScheduleShow>();
            if (channelId.HasValue)
            {
                scheduleShows = await _context.ScheduleShow
                    .Where(s => s.StationId == channelId.Value)
                    .ToListAsync();
            }

            var result = new List<ListenerIntervalResponse>();

            for (int i = 0; i < 12; i++) // 12 bars of 5 minutes each
            {
                var intervalStart = startTime.AddMinutes(i * 5);
                var intervalEnd = intervalStart.AddMinutes(5);

                int listenerCount = records.Count(r =>
                    r.LoginTime < intervalEnd &&
                    (r.LogoutTime == null || r.LogoutTime > intervalStart));

              
                string barColor = "#44444E";

                if (scheduleShows.Any())
                {
                    int intervalDay = ((int)intervalStart.DayOfWeek + 1); // Sunday = 1

                    foreach (var schedule in scheduleShows)
                    {
                        if (schedule.ScheduleDayId != intervalDay) continue;

                        var showStart = intervalStart.Date.Add(schedule.StartTime);
                        var showEnd = intervalStart.Date.Add(schedule.EndTime);

                     
                        if (showEnd <= showStart)
                            showEnd = showEnd.AddDays(1);

                        if (intervalStart >= showStart && intervalStart < showEnd)
                        {
                            barColor = schedule.ScheduleColour ?? "#44444E";
                            break;
                        }
                    }
                }

                result.Add(new ListenerIntervalResponse
                {
                    TimeLabel = intervalStart.ToString("hh:mm tt"),
                    ListenerCount = listenerCount,
                    BarColor = barColor
                });
            }

            return Ok(result);
        }

        [HttpPost("GetListeners24HourByShow")]
        public async Task<IActionResult> GetListeners24HourByShow([FromForm] ShowListenerRequest request)
        {
            var startTime = request.startDateTime.HasValue ? request.startDateTime.Value.AddHours(-24) : DateTime.Now.AddHours(-24);
			var endTime = startTime.AddHours(24);
            var records = await _contextTrukast.ListenerHistory
                .Where(x => x.MountPoint == request.ChannelMountPoint &&
                           (x.LoginTime < endTime && (x.LogoutTime == null || x.LogoutTime > startTime)))
                .ToListAsync();

           
            var scheduleShows = await _context.ScheduleShow
                .Where(s => s.StationId == request.ChannelId && s.ShowId == request.ShowId)
                .ToListAsync();
            string barColor = "#44444E";
            var result = new List<ListenerIntervalResponse>();

            for (int i = 0; i < 144; i++)
            {
                var intervalStart = startTime.AddMinutes(i * 10);
                var intervalEnd = intervalStart.AddMinutes(10);

                int listenerCount = 0;
                int intervalDay = ((int)intervalStart.DayOfWeek + 1);

                foreach (var schedule in scheduleShows)
                {
                    if (intervalDay != schedule.ScheduleDayId) continue;
                    var showStart = intervalStart.Date.Add(schedule.StartTime);
                    var showEnd = intervalStart.Date.Add(schedule.EndTime);

                  
                    if (showEnd <= showStart) showEnd = showEnd.AddDays(1);

                    if (intervalStart >= showStart && intervalStart < showEnd)
                    {
                        listenerCount = records.Count(r =>
                            r.LoginTime < intervalEnd &&
                            (r.LogoutTime == null || r.LogoutTime > intervalStart));
                        barColor = schedule.ScheduleColour;
                        break;

                    }
                }

                result.Add(new ListenerIntervalResponse
                {
                    TimeLabel = intervalStart.ToString("hh:mm tt"),
                    ListenerCount = listenerCount,
                    BarColor = barColor
                });
            }

            return Ok(result);
        }

        [HttpPost("GetListenersLastHourByShow")]
        public async Task<IActionResult> GetListenersLastHourByShow([FromForm] ShowListenerRequest request)
        {
            var startTime = request.startDateTime.HasValue ? request.startDateTime.Value.AddHours(-1) : DateTime.Now.AddHours(-1);
            var endTime = startTime.AddHours(1);
            string barColor = "#44444E";
            var records = await _contextTrukast.ListenerHistory
                .Where(x => x.MountPoint == request.ChannelMountPoint &&
                           (x.LoginTime < endTime && (x.LogoutTime == null || x.LogoutTime > startTime)))
                .ToListAsync();

            var scheduleShows = await _context.ScheduleShow
                .Where(s => s.StationId == request.ChannelId && s.ShowId == request.ShowId)
                .ToListAsync();

            var result = new List<ListenerIntervalResponse>();

            for (int i = 0; i < 12; i++)
            {
                var intervalStart = startTime.AddMinutes(i * 5);
                var intervalEnd = intervalStart.AddMinutes(5);

                int listenerCount = 0;

                int intervalDay = ((int)intervalStart.DayOfWeek + 1);

                foreach (var schedule in scheduleShows)
                {
                    if (intervalDay != schedule.ScheduleDayId) continue;

                   
                    var showStart = intervalStart.Date.Add(schedule.StartTime);
                    var showEnd = intervalStart.Date.Add(schedule.EndTime);

                    
                    if (showEnd <= showStart) showEnd = showEnd.AddDays(1);

                 
                    if (intervalStart >= showStart && intervalStart < showEnd)
                    {
                        listenerCount = records.Count(r =>
                            r.LoginTime < intervalEnd &&
                            (r.LogoutTime == null || r.LogoutTime > intervalStart));
						barColor = schedule.ScheduleColour;
                        break;
                    }
                }

                result.Add(new ListenerIntervalResponse
                {
                    TimeLabel = intervalStart.ToString("hh:mm tt"),
                    ListenerCount = listenerCount,
					BarColor = barColor
                });
            }

            return Ok(result);
        }

        [HttpGet("GetConcurrentListeners")]
        public async Task<IActionResult> GetConcurrentListeners(string mountPoint)
        {
            var now = DateTime.Now;
            var todayStart = now.Date;
            var todayEnd = todayStart.AddDays(1);
            var yesterdayStart = todayStart.AddDays(-1);
            var yesterdayEnd = todayStart;

            
            var todayRecords = await _contextTrukast.ListenerHistory
                .Where(x => x.MountPoint == mountPoint &&
                           (x.LoginTime < todayEnd && (x.LogoutTime == null || x.LogoutTime > todayStart)))
                .ToListAsync();

          
            var yesterdayRecords = await _contextTrukast.ListenerHistory
                .Where(x => x.MountPoint == mountPoint &&
                           (x.LoginTime < yesterdayEnd && (x.LogoutTime == null || x.LogoutTime > yesterdayStart)))
                .ToListAsync();

           
            int currentListeners = todayRecords.Count(r =>
                r.LoginTime <= now &&
                (r.LogoutTime == null || r.LogoutTime > now));

          
            var yesterdayNow = yesterdayStart.AddHours(now.Hour).AddMinutes(now.Minute);
            int yesterdayListeners = yesterdayRecords.Count(r =>
                r.LoginTime <= yesterdayNow &&
                (r.LogoutTime == null || r.LogoutTime > yesterdayNow));

           
            var intervalCounts = new List<int>();
            for (int i = 0; i < 144; i++)
            {
                var intervalStart = todayStart.AddMinutes(i * 10);
                var intervalEnd = intervalStart.AddMinutes(10);

                int count = todayRecords.Count(r =>
                    r.LoginTime < intervalEnd &&
                    (r.LogoutTime == null || r.LogoutTime > intervalStart));

                intervalCounts.Add(count);
            }

            int todayAvg = intervalCounts.Count > 0 ? (int)intervalCounts.Average() : 0;
            int todayHigh = intervalCounts.Count > 0 ? intervalCounts.Max() : 0;
            int todayLow = intervalCounts.Count > 0 ? intervalCounts.Min() : 0;

          
            var response = new ListenerStatsResponse
            {
                Current = currentListeners,
                Yesterday = yesterdayListeners,
                TodayAvg = todayAvg,
                TodayHigh = todayHigh,
                TodayLow = todayLow
            };

            return Ok(response);
        }
        //[HttpGet("GetTotalListenersLast8days")]
        //public async Task<IActionResult> GetTotalListenersLast8days(string mountPoint, DateTime? startDateTime=null)
        //{ 
        //    var startTime =startDateTime.HasValue ? startDateTime.Value.AddDays(-8) : DateTime.Now.AddDays(-8);
        //    var endTime = startTime.AddDays(8);
        //    string barColor = "#44444E";
        //    var records = await _contextTrukast.ListenerHistory.Where(x => x.MountPoint == mountPoint && (x.LoginTime < endTime && (x.LogoutTime == null || x.LogoutTime > startTime))).ToListAsync();

        //    var result = new List<ListenerIntervalResponse>(); 
        //    for (int i = 0; i < 8; i++) {
        //        var intervalStart = startTime.AddDays(i);
        //        var intervalEnd = intervalStart.AddDays(1); 
        //        int listenerCount = records.Count(r => r.LoginTime < intervalEnd && (r.LogoutTime == null || r.LogoutTime > intervalStart));
        //        result.Add(new ListenerIntervalResponse {
        //            TimeLabel = intervalStart.ToString("dd-MM-yy"),
        //            ListenerCount = listenerCount, 
        //            BarColor = barColor });
        //    }
        //    return Ok(result);
        //}
        [HttpGet("GetTotalListenersLast8days")]
        public async Task<IActionResult> GetTotalListenersLast8days(string mountPoint, int channelId, DateTime? startDateTime = null)
        {
            var startTime = startDateTime.HasValue ? startDateTime.Value.AddDays(-8) : DateTime.Now.AddDays(-8);
            var endTime = startTime.AddDays(8);

            // All listener records
            var records = await _contextTrukast.ListenerHistory
                .Where(x => x.MountPoint == mountPoint &&
                           (x.LoginTime < endTime && (x.LogoutTime == null || x.LogoutTime > startTime)))
                .ToListAsync();

            // All schedules for channel
            var scheduleShows = await _context.ScheduleShow
                .Where(s => s.StationId == channelId)
                .ToListAsync();

            var showIds = scheduleShows.Select(s => s.ShowId).Distinct().ToList();
            var shows = await _context.Shows
                .Where(sh => showIds.Contains(sh.Id))
                .ToDictionaryAsync(sh => sh.Id, sh => sh.ShowName);

            var result = new List<ListenerIntervalResponse2>();

            for (int i = 0; i < 8; i++)
            {
                var intervalStart = startTime.AddDays(i);
                var intervalEnd = intervalStart.AddDays(1);

                var dayRecords = records
                    .Where(r => r.LoginTime < intervalEnd && (r.LogoutTime == null || r.LogoutTime > intervalStart))
                    .ToList();

                int totalListeners = dayRecords.Count;

                var dayResult = new ListenerIntervalResponse2
                {
                    Date = intervalStart.ToString("dd-MM-yy")
                };

                // Schedules for that weekday
                int intervalDay = ((int)intervalStart.DayOfWeek + 1);
                var daySchedules = scheduleShows.Where(s => s.ScheduleDayId == intervalDay).ToList();

                int totalShowListeners = 0;

                if (daySchedules.Any())
                {
                    // Group by ShowId
                    foreach (var showSchedule in daySchedules.GroupBy(s => s.ShowId))
                    {
                        var firstSchedule = showSchedule.First();
                        string barColor = firstSchedule.ScheduleColour ?? "#00CFFF";

                        // Get show name from dictionary
                        string showName = shows.ContainsKey(showSchedule.Key)
                            ? shows[showSchedule.Key]
                            : $"Show {showSchedule.Key}";

                        int showListeners = 0;

                        foreach (var schedule in showSchedule)
                        {
                            var showStart = intervalStart.Date.Add(schedule.StartTime);
                            var showEnd = intervalStart.Date.Add(schedule.EndTime);

                            if (showEnd <= showStart) // overnight handling
                                showEnd = showEnd.AddDays(1);

                            showListeners += dayRecords.Count(r =>
                                r.LoginTime < showEnd &&
                                (r.LogoutTime == null || r.LogoutTime > showStart));
                        }

                        totalShowListeners += showListeners;

                        dayResult.Listeners.Add(new ListenerIntervalResponse
                        {
                            TimeLabel = intervalStart.ToString("dd-MM-yy"),
                            ListenerCount = showListeners,
                            BarColor = barColor,
                            ShowName = showName
                        });
                    }


                    int defaultListeners = totalListeners - totalShowListeners;
                    if (defaultListeners < 0)
                        defaultListeners = 0;
                    dayResult.Listeners.Insert(0, new ListenerIntervalResponse
                    {
                        TimeLabel = intervalStart.ToString("dd-MM-yy"),
                        ListenerCount = defaultListeners,
                        BarColor = "#44444E",
                        ShowName = "All Shows"
                    });
                }
                else
                {

                    dayResult.Listeners.Add(new ListenerIntervalResponse
                    {
                        TimeLabel = intervalStart.ToString("dd-MM-yy"),
                        ListenerCount = totalListeners,
                        BarColor = "#44444E",
                        ShowName = "All Shows"
                    });
                }

                result.Add(dayResult);
            }

            return Ok(result);
        }

        [HttpGet("GetTotalListenersLast90daysWithShows")]
        public async Task<IActionResult> GetTotalListenersLast90daysWithShows(string mountPoint, int channelId, DateTime? startDateTime = null)
        {
            var startTime = startDateTime.HasValue ? startDateTime.Value.AddDays(-90) : DateTime.Now.AddDays(-90);
            var endTime = startTime.AddDays(90);

            // All listener records
            var records = await _contextTrukast.ListenerHistory
                .Where(x => x.MountPoint == mountPoint &&
                           (x.LoginTime < endTime && (x.LogoutTime == null || x.LogoutTime > startTime)))
                .ToListAsync();

            // All schedules for channel
            var scheduleShows = await _context.ScheduleShow
                .Where(s => s.StationId == channelId)
                .ToListAsync();

            var showIds = scheduleShows.Select(s => s.ShowId).Distinct().ToList();
            var shows = await _context.Shows
                .Where(sh => showIds.Contains(sh.Id))
                .ToDictionaryAsync(sh => sh.Id, sh => sh.ShowName);

            var result = new List<ListenerIntervalResponse2>();

            for (int i = 0; i < 90; i++)
            {
                var intervalStart = startTime.AddDays(i);
                var intervalEnd = intervalStart.AddDays(1);

                var dayRecords = records
                    .Where(r => r.LoginTime < intervalEnd && (r.LogoutTime == null || r.LogoutTime > intervalStart))
                    .ToList();

                int totalListeners = dayRecords.Count;

                var dayResult = new ListenerIntervalResponse2
                {
                    Date = intervalStart.ToString("dd-MM-yy")
                };

                // Schedules for that weekday
                int intervalDay = ((int)intervalStart.DayOfWeek + 1);
                var daySchedules = scheduleShows.Where(s => s.ScheduleDayId == intervalDay).ToList();

                int totalShowListeners = 0;

                if (daySchedules.Any())
                {
                    // Group by ShowId
                    foreach (var showSchedule in daySchedules.GroupBy(s => s.ShowId))
                    {
                        var firstSchedule = showSchedule.First();
                        string barColor = firstSchedule.ScheduleColour ?? "#00CFFF";

                        // Get show name from dictionary
                        string showName = shows.ContainsKey(showSchedule.Key)
                            ? shows[showSchedule.Key]
                            : $"Show {showSchedule.Key}";

                        int showListeners = 0;

                        foreach (var schedule in showSchedule)
                        {
                            var showStart = intervalStart.Date.Add(schedule.StartTime);
                            var showEnd = intervalStart.Date.Add(schedule.EndTime);

                            if (showEnd <= showStart) // overnight handling
                                showEnd = showEnd.AddDays(1);

                            showListeners += dayRecords.Count(r =>
                                r.LoginTime < showEnd &&
                                (r.LogoutTime == null || r.LogoutTime > showStart));
                        }

                        totalShowListeners += showListeners;

                        dayResult.Listeners.Add(new ListenerIntervalResponse
                        {
                            TimeLabel = intervalStart.ToString("dd-MM-yy"),
                            ListenerCount = showListeners,
                            BarColor = barColor,
                            ShowName = showName   
                        });
                    }

                  
                    int defaultListeners = totalListeners - totalShowListeners;
                    if (defaultListeners < 0)
                        defaultListeners = 0;
                    dayResult.Listeners.Insert(0, new ListenerIntervalResponse
                    {
                        TimeLabel = intervalStart.ToString("dd-MM-yy"),
                        ListenerCount = defaultListeners,
                        BarColor = "#44444E",
                        ShowName = "All Shows"
                    });
                }
                else
                {
                   
                        dayResult.Listeners.Add(new ListenerIntervalResponse
                    {
                        TimeLabel = intervalStart.ToString("dd-MM-yy"),
                        ListenerCount = totalListeners,
                        BarColor = "#44444E",
                        ShowName = "All Shows"
                    });
                }

                result.Add(dayResult);
            }

            return Ok(result);
        }



        [HttpPost("GetTotalListenersLast8daysByShow")]
        public async Task<IActionResult> GetTotalListenersLast8daysByShow([FromForm] ShowListenerRequest request)
        {
            var startTime = request.startDateTime.HasValue
                ? request.startDateTime.Value.AddDays(-8)
                : DateTime.Now.AddDays(-8);

            var endTime = startTime.AddDays(8);

            var records = await _contextTrukast.ListenerHistory
                .Where(x => x.MountPoint == request.ChannelMountPoint &&
                           (x.LoginTime < endTime && (x.LogoutTime == null || x.LogoutTime > startTime)))
                .ToListAsync();

            var scheduleShows = await _context.ScheduleShow
                .Where(s => s.StationId == request.ChannelId && s.ShowId == request.ShowId)
                .ToListAsync();

            var result = new List<ListenerIntervalResponse>();

            for (int i = 0; i < 8; i++)
            {
                var intervalStart = startTime.AddDays(i);
                var intervalEnd = intervalStart.AddDays(1);

                int listenerCount = 0;
                string barColor = "#44444E";

                int intervalDay = ((int)intervalStart.DayOfWeek + 1);

                foreach (var schedule in scheduleShows)
                {
                    if (schedule.ScheduleDayId != intervalDay) continue;

                    var showStart = intervalStart.Date.Add(schedule.StartTime);
                    var showEnd = intervalStart.Date.Add(schedule.EndTime);

                    if (showEnd <= showStart)
                        showEnd = showEnd.AddDays(1);

                    listenerCount += records.Count(r =>
                        r.LoginTime < showEnd &&
                        (r.LogoutTime == null || r.LogoutTime > showStart));

                 
                    barColor = schedule.ScheduleColour ?? "#44444E";
                }

                result.Add(new ListenerIntervalResponse
                {
                    TimeLabel = intervalStart.ToString("dd-MM-yy"),
                    ListenerCount = listenerCount,
                    BarColor = barColor
                });
            }

            return Ok(result);
        }
        [HttpPost("GetTotalListenersLast90daysByShow")]
        public async Task<IActionResult> GetTotalListenersLast90daysByShow([FromForm] ShowListenerRequest request)
        {
            var startTime = request.startDateTime.HasValue
                ? request.startDateTime.Value.AddDays(-90)
                : DateTime.Now.AddDays(-90);

            var endTime = startTime.AddDays(90);

            var records = await _contextTrukast.ListenerHistory
                .Where(x => x.MountPoint == request.ChannelMountPoint &&
                           (x.LoginTime < endTime && (x.LogoutTime == null || x.LogoutTime > startTime)))
                .ToListAsync();

            var scheduleShows = await _context.ScheduleShow
                .Where(s => s.StationId == request.ChannelId && s.ShowId == request.ShowId)
                .ToListAsync();

            var result = new List<ListenerIntervalResponse>();

            for (int i = 0; i < 90; i++)
            {
                var intervalStart = startTime.AddDays(i);
                var intervalEnd = intervalStart.AddDays(1);

                int listenerCount = 0;
                string barColor = "#44444E";

                int intervalDay = ((int)intervalStart.DayOfWeek + 1); 

                foreach (var schedule in scheduleShows)
                {
                    if (schedule.ScheduleDayId != intervalDay) continue;

                    var showStart = intervalStart.Date.Add(schedule.StartTime);
                    var showEnd = intervalStart.Date.Add(schedule.EndTime);

                    if (showEnd <= showStart)
                        showEnd = showEnd.AddDays(1);

                    listenerCount += records.Count(r =>
                        r.LoginTime < showEnd &&
                        (r.LogoutTime == null || r.LogoutTime > showStart));

                    barColor = schedule.ScheduleColour ?? "#44444E";
                }

                result.Add(new ListenerIntervalResponse
                {
                    TimeLabel = intervalStart.ToString("dd-MM-yy"),
                    ListenerCount = listenerCount,
                    BarColor = barColor
                });
            }

            return Ok(result);
        }


    }
}

