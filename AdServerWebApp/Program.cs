using AdServerWebApp;
using AdServerWebApp.Middleware;
using Application.Interface;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.OpenApi.Models;
using Persistence;
using Persistence.SharedServices;
var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddControllersWithViews();
//builder.Services.AddRazorPages();
builder.Services.AddPersistence(builder.Configuration);

// add general service  here because we use http client
builder.Services.AddHttpClient<IGeneralService, GeneralService>();
builder.Services.AddHttpClient<ICampaignService, CampaignService>();
builder.Services.AddHttpClient<IGeoLocatorService, GeoLocatorService>();
builder.Services.AddScoped<ApiLoggerService>();
builder.Services.AddAdServerWebApp(builder.Configuration);
builder.Services.AddHttpContextAccessor();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddHttpClient();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    { Title = "AdServer API", Version = "v1" });
});

// Configure form options to allow large multipart body size (e.g., for file uploads)
builder.Services.Configure<FormOptions>(options =>
{
	options.MultipartBodyLengthLimit = 100 * 1024 * 1024; // 100 MB
});
// Configure Kestrel server to accept large request bodies
builder.WebHost.ConfigureKestrel(serverOptions =>
{
	serverOptions.Limits.MaxRequestBodySize = 100 * 1024 * 1024; // 100 MB
});

#region for handel CORS

builder.Services.AddCors(options =>
{
	options.AddPolicy("AllowAll", policy =>
	{
		policy.AllowAnyOrigin()
			  .AllowAnyMethod()
			  .AllowAnyHeader();
	});

	options.AddPolicy("AllowIMASDK", policy =>
	{
		policy.WithOrigins("https://imasdk.googleapis.com",
			"https://localhost:7168")
			  .AllowAnyMethod()
			  .AllowAnyHeader();
		// Don't use .AllowCredentials() unless you require it
	});
});

#endregion for handel CORS

#region for VAST Api
//builder.Services.AddHttpClient<AccessVastService>(client =>
//{
//    client.BaseAddress = new Uri(builder.Configuration["ExternalApis:AnotherApiBaseUrl"]);
//});
#endregion for VAST Api

var app = builder.Build();

#region for handel CORS

app.UseCors("AllowAll");

#endregion for handel CORS

// Configure the HTTP request pipeline.
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Home/Error");
    // The default HSTS value is 30 days. You may want to change this for production scenarios, see https://aka.ms/aspnetcore-hsts.
    app.UseHsts();
}

app.UseSwagger();
app.UseSwaggerUI(c =>
{
    c.SwaggerEndpoint("/swagger/v1/swagger.json", "AdServer Api v1");
});

app.UseRouting();

app.UseMiddleware<ApiLoggingMiddleware>(); // log middleware here

app.UseJwtTokenValidation();

app.UseAuthentication();

app.UseAuthorization();

app.UseStaticFiles();

app.MapControllerRoute(name: "default", pattern: "{controller=Admin}/{action=Login}/{id?}");

app.Run();