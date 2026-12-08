using Domain.Entities;
using Newtonsoft.Json;
using Persistence.SharedServices;
using System.Diagnostics;
using System.Text;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.AspNetCore.Mvc;
using System.Xml;
using System.Collections.Concurrent;

namespace AdServerWebApp.Middleware
{
    public class ApiLoggingMiddleware
    {
        private readonly RequestDelegate _next;
        private static readonly ConcurrentDictionary<string, DateTime> RecentRequests = new();
        private static readonly TimeSpan RequestWindow = TimeSpan.FromSeconds(3); // check duplicates within 3 second if multiple calls from outside project

        public ApiLoggingMiddleware(RequestDelegate next)
        {
            _next = next;
        }

        public async Task Invoke(HttpContext context, ApiLoggerService logger)
        {
            var endpoint = context.GetEndpoint();
            var descriptor = endpoint?.Metadata?.GetMetadata<ControllerActionDescriptor>();

            // Skip non-controller endpoints (static files, razor pages, etc.)
            var loggableActions = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
            {
                "GetPlayerXmlContent",
                "GetVastByMountPoint",
                "GenerateVastByMountNoFtp"
            };

            if (descriptor == null || descriptor.ControllerName != "VastApi" || !loggableActions.Contains(descriptor.ActionName))
            {
                await _next(context);
                return;
            }

            // Only continue if controller is in the 'ApiController' namespace AND has the expected route
            var controllerType = descriptor.ControllerTypeInfo;
            var hasApiRoute = controllerType.GetCustomAttributes(typeof(RouteAttribute), true)
                .OfType<RouteAttribute>()
                .Any(attr => attr.Template != null && attr.Template.Contains("api/[controller]"));

            if (!hasApiRoute)
            {
                await _next(context);
                return;
            }
            // ---------- DUPLICATE REQUEST DETECTION ----------
            var ip = context.Connection.RemoteIpAddress?.ToString() ?? "unknown";
            var url = context.Request.Path + context.Request.QueryString;
            var userAgent = context.Request.Headers["User-Agent"].ToString();
            var referer = context.Request.Headers["Referer"].ToString();
            var requestKey = $"{ip}_{url}_{userAgent}_{referer}";

            var now = DateTime.Now;

            if (RecentRequests.TryGetValue(requestKey, out var lastSeen))
            {
                if ((now - lastSeen) < RequestWindow)
                {
                    await _next(context); // skip logging
                    return;
                }
                else
                {
                    RecentRequests[requestKey] = now;
                }
            }
            else
            {
                RecentRequests.TryAdd(requestKey, now);
            }

            // Periodically clean up expired entries (non-blocking)
            foreach (var entry in RecentRequests)
            {
                if ((now - entry.Value) > RequestWindow)
                {
                    RecentRequests.TryRemove(entry.Key, out _);
                }
            }
            // --------------------------------------------------
            var stopwatch = Stopwatch.StartNew();
            var request = context.Request;
            string requestBody = string.Empty;

            try
            {
                context.Request.EnableBuffering();

                if (request.ContentType != null &&
                    request.ContentType.Contains("multipart/form-data", StringComparison.OrdinalIgnoreCase))
                {
                    var form = await request.ReadFormAsync();

                    var fields = new Dictionary<string, string>();
                    foreach (var field in form.Where(f => f.Key != null))
                    {
                        var value = field.Value.ToString();
                        if (field.Key.ToLower().Contains("password"))
                            value = "*****"; // mask password
                        fields[field.Key] = value;
                    }

                    var files = new List<object>();
                    foreach (var file in form.Files)
                    {
                        files.Add(new
                        {
                            Name = file.Name,
                            FileName = file.FileName,
                            ContentType = file.ContentType,
                            Length = file.Length
                        });
                    }

                    var logObject = new
                    {
                        Fields = fields,
                        Files = files
                    };

                    requestBody = JsonConvert.SerializeObject(logObject);
                }
                else
                {
                    // For non-multipart requests, read raw body as string
                    using var reader = new StreamReader(request.Body, Encoding.UTF8, leaveOpen: true);
                    requestBody = await reader.ReadToEndAsync();
                    request.Body.Position = 0;
                }
            }
            catch (Exception ex)
            {
                requestBody = $"[Error reading request body: {ex.Message}]";
            }

            var originalBodyStream = context.Response.Body;
            using var responseBody = new MemoryStream();
            context.Response.Body = responseBody;

            var log = new ApiCallLog
            {
                ApiName = descriptor.DisplayName,
                HttpMethod = request.Method,
                RequestUrl = $"{request.Scheme}://{request.Host}{request.Path}",
                RequestQueryParams = request.QueryString.ToString(),
                RequestBody = requestBody,
                RequestDateTime = DateTime.Now
            };

            try
            {
                await _next(context);

                context.Response.Body.Seek(0, SeekOrigin.Begin);
                var responseText = await new StreamReader(context.Response.Body).ReadToEndAsync();
                context.Response.Body.Seek(0, SeekOrigin.Begin);

                log.StatusCode = context.Response.StatusCode;
                log.ResponseBody = responseText;
                // VastVersion from query string
                if (context.Request.Query.TryGetValue("vastVersion", out var versionValues))
                {
                    log.VastVersion = versionValues.FirstOrDefault();
                }

                var contentType = context.Response.ContentType;

                if (contentType != null && contentType.Contains("application/json", StringComparison.OrdinalIgnoreCase))
                {
                    try
                    {
                        var json = JsonConvert.DeserializeObject<dynamic>(responseText);
                        var xmlString = json?.XmlContent?.ToString() ?? json?.Xml_Text?.ToString();

                        log.IsValid = context.Response.StatusCode == 200 && !string.IsNullOrWhiteSpace(xmlString);
                        
                        if (string.IsNullOrWhiteSpace(log.VastVersion) && (json?.VastVersion != null))
                        {
                            log.VastVersion = json.VastVersion.ToString();
                        }
                    }
                    catch
                    {
                        log.IsValid = false;
                    }
                }
                else if (contentType != null && contentType.Contains("application/xml", StringComparison.OrdinalIgnoreCase))
                {
                    try
                    {
                        var xmlDoc = new XmlDocument();
                        xmlDoc.LoadXml(responseText); // This throws if invalid XML

                        log.IsValid = context.Response.StatusCode == 200;
                    }
                    catch
                    {
                        log.IsValid = false;
                    }
                }
                else
                {
                    // For other content types, fallback to status code only
                    log.IsValid = context.Response.StatusCode == 200;
                }
            }
            catch (Exception ex)
            {
                log.StatusCode = 500;
                log.IsValid = false;
                log.ResponseBody = JsonConvert.SerializeObject(new { Message = ex.Message });

                context.Response.StatusCode = 500;
                var errorResponse = Encoding.UTF8.GetBytes(log.ResponseBody);
                await context.Response.Body.WriteAsync(errorResponse, 0, errorResponse.Length);
            }
            finally
            {
                stopwatch.Stop();
                log.ResponseDateTime = DateTime.Now;
                log.ExecutionTimeMs = (int)stopwatch.ElapsedMilliseconds;

                await logger.LogAsync(log);

                context.Response.Body.Seek(0, SeekOrigin.Begin);
                await responseBody.CopyToAsync(originalBodyStream);
            }
        }
    }
}
