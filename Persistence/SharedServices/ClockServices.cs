using System.Linq;
using Application.DTOs;
using Application.Interface;
using Application.Wrappers;
using Azure.Core;
using Domain.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Persistence.IdentityModel;

namespace Persistence.SharedServices
{
    public class ClockServices : IClockServices
    {
        private readonly IAdServerDbContext _context;
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly ItrukastappsServerDbContext _truKastContext;
        public ClockServices(IAdServerDbContext context, UserManager<ApplicationUser> userManager, ItrukastappsServerDbContext truKastContext)
        {
            _context = context;
            _userManager = userManager;
            _truKastContext = truKastContext;
        }

        public async Task<ResponseData> SaveClockSettingsAsync(SaveClockSettingRequest request, CancellationToken cancellationToken)
        {
            ResponseData responseData = new ResponseData();
            responseData.StatusCode = 201;
            responseData.Message = "User is required";
            if (!string.IsNullOrEmpty(request.UserId))
            {
                responseData.Message = "ClockType is required";
                if (request.ClockType > 0)
                {
                    var infoTypes = new List<int?> { request.InfoType1, request.InfoType2, request.InfoType3, request.InfoType4, request.InfoType5 };
                    var nonNullInfoTypes = infoTypes.Where(i => i.HasValue).Select(i => i.Value).ToList();
                    if (nonNullInfoTypes.Count != nonNullInfoTypes.Distinct().Count())
                    {

                        responseData.Message = "Duplicate InfoType values are not allowed.";
                        return responseData;
                    }

                    var existingInfoTypeIds = await _context.ClockInformationType
                        .Where(c => nonNullInfoTypes.Contains(c.Id))
                        .Select(c => c.Id)
                        .ToListAsync();

                    var missingIds = nonNullInfoTypes.Except(existingInfoTypeIds).ToList();

                    if (missingIds.Any())
                    {
                        responseData.Message = $"Invalid InfoType ID(s): {string.Join(", ", missingIds)}";
                        return responseData;
                    }
                    else
                    {
                        responseData.Message = "User not found";
                        var checkByUserId = await _userManager.FindByIdAsync(request.UserId);
                        if (checkByUserId != null)
                        {
                            Guid clockSettingId;
                            var checkClockSettings = await _context.ClockSettings.Where(x => x.UserId == checkByUserId.Id).FirstOrDefaultAsync(cancellationToken);
                            if (checkClockSettings == null)
                            {
                                ClockSettings add = new ClockSettings();
                                add.UserId = request.UserId;
                                add.ClockType = request.ClockType;
                                add.InfoType1 = request.InfoType1;
                                add.InfoType2 = request.InfoType2;
                                add.InfoType3 = request.InfoType3;
                                add.InfoType4 = request.InfoType4;
                                add.InfoType5 = request.InfoType5;
                                add.HeadingColor = request.HeadingColor;
                                add.ValueFieldColor = request.ValueFieldColor;
                                add.AudioMeter = request.AudioMeter ?? false;
                                add.ThemeType = request.ThemeType;
                                add.AnalogPageBackgroundColor = request.AnalogPageBackgroundColor;
                                add.AnalogHoursMinutesHandColor = request.AnalogHoursMinutesHandColor;
                                add.AnalogDialBgcolor = request.AnalogDialBgcolor;
                                add.AnalogSecondColor = request.AnalogSecondColor;
                                add.AnalogShowBezel = request.AnalogShowBezel;
                                add.AnalogBezelColor = request.AnalogBezelColor;
                                add.DigitalPageBackgroundColor = request.DigitalPageBackgroundColor;
                                add.DigitalDigitColor = request.DigitalDigitColor;
                                add.DigitalShowInactiveSegment = request.DigitalShowInactiveSegment;
                                add.DigitalBezelColor = request.DigitalBezelColor;
                                add.SettingBoxColor = request.StationSettingBoxColor;
                                _context.ClockSettings.Add(add);
                                await _context.SaveChangesAsync();
                                responseData.Message = "Clock settings added successfully";
                                responseData.Entity = add;
                                responseData.StatusCode = 200;
                                clockSettingId = add.Id;
                            }
                            else
                            {
                                checkClockSettings.UserId = request.UserId;
                                checkClockSettings.ClockType = request.ClockType;
                                checkClockSettings.InfoType1 = request.InfoType1;
                                checkClockSettings.InfoType2 = request.InfoType2;
                                checkClockSettings.InfoType3 = request.InfoType3;
                                checkClockSettings.InfoType4 = request.InfoType4;
                                checkClockSettings.InfoType5 = request.InfoType5;
                                checkClockSettings.HeadingColor = request.HeadingColor;
                                checkClockSettings.ValueFieldColor = request.ValueFieldColor;
                                checkClockSettings.AudioMeter = request.AudioMeter ?? false;
                                checkClockSettings.ThemeType = request.ThemeType;
                                checkClockSettings.AnalogPageBackgroundColor = request.AnalogPageBackgroundColor;
                                checkClockSettings.AnalogHoursMinutesHandColor = request.AnalogHoursMinutesHandColor;
                                checkClockSettings.AnalogDialBgcolor = request.AnalogDialBgcolor;
                                checkClockSettings.AnalogSecondColor = request.AnalogSecondColor;
                                checkClockSettings.AnalogShowBezel = request.AnalogShowBezel;
                                checkClockSettings.AnalogBezelColor = request.AnalogBezelColor;
                                checkClockSettings.DigitalPageBackgroundColor = request.DigitalPageBackgroundColor;
                                checkClockSettings.DigitalDigitColor = request.DigitalDigitColor;
                                checkClockSettings.DigitalShowInactiveSegment = request.DigitalShowInactiveSegment;
                                checkClockSettings.DigitalBezelColor = request.DigitalBezelColor;
                                checkClockSettings.SettingBoxColor = request.StationSettingBoxColor;
                                checkClockSettings.UpdatedAt = DateTime.Now;
                                _context.ClockSettings.Update(checkClockSettings);
                                await _context.SaveChangesAsync();
                                responseData.Message = "Clock settings updated successfully";
                                responseData.Entity = checkClockSettings;
                                responseData.StatusCode = 200;
                                clockSettingId = checkClockSettings.Id;
                            }

                            if (request.StationSetting != null)
                            {
                                var existingStationSettings = await _context.ClockStationSettings
                                    .Where(x => x.ClockSettingId == clockSettingId)
                                    .ToListAsync(cancellationToken);


                                var requestedStationIds = request.StationSetting.Select(s => s.clickedId).ToHashSet();

                                foreach (var station in request.StationSetting)
                                {
                                    var existing = existingStationSettings
                                        .FirstOrDefault(s => s.StationId == station.clickedId);

                                    if (existing != null)
                                    {
                                        existing.DetailView = station.detailView;
                                        existing.AudioMeter = station.audioMeter;
                                        existing.IsActive = true;
                                        _context.ClockStationSettings.Update(existing);
                                    }
                                    else
                                    {
                                        var newSetting = new ClockStationSettings
                                        {
                                            ClockSettingId = clockSettingId,
                                            StationId = station.clickedId,
                                            DetailView = station.detailView,
                                            AudioMeter = station.audioMeter,
                                            IsActive = true
                                        };
                                        _context.ClockStationSettings.Add(newSetting);
                                    }
                                }
                                foreach (var existing in existingStationSettings)
                                {
                                    if (!requestedStationIds.Contains(existing.StationId))
                                    {
                                        existing.IsActive = false;
                                        _context.ClockStationSettings.Update(existing);
                                    }
                                }

                                await _context.SaveChangesAsync();
                            }
                            else
                            {
                                var stationSettings = await _context.ClockStationSettings
                                   .Where(x => x.ClockSettingId == clockSettingId)
                                   .ToListAsync(cancellationToken);
                                if (stationSettings.Count > 0)
                                {
                                    foreach (var item in stationSettings)
                                    {
                                        item.IsActive = false;
                                        await _context.SaveChangesAsync();
                                    }
                                }
                            }
                        }

                    }
                }
            }
            return responseData;
        }
        public async Task<ResponseData> GetSaveClockSettingAync(string userId, CancellationToken cancellationToken)
        {
            ResponseData responseData = new();
            responseData.StatusCode = 201;
            responseData.Message = "Id is required";
            if (userId != null)
            {
                responseData.Message = "Settings not found";
                var settings = await _context.ClockSettings.Where(x => x.UserId == userId).FirstOrDefaultAsync();
                if (settings != null)
                {
                    var stationsettings = await _context.ClockStationSettings.Where(x => x.ClockSettingId == settings.Id && x.IsActive == true).ToListAsync();
                    var saveResponse = new SaveClockSettingResponse
                    {
                        Id = settings.Id,
                        UserId = settings.UserId,
                        ClockType = settings.ClockType,
                        InfoType1 = settings.InfoType1,
                        InfoType2 = settings.InfoType2,
                        InfoType3 = settings.InfoType3,
                        InfoType4 = settings.InfoType4,
                        InfoType5 = settings.InfoType5,
                        HeadingColor = settings.HeadingColor,
                        ValueFieldColor = settings.ValueFieldColor,
                        AudioMeter = settings.AudioMeter,
                        ThemeType = settings.ThemeType,
                        AnalogPageBackgroundColor = settings.AnalogPageBackgroundColor,
                        AnalogHoursMinutesHandColor = settings.AnalogHoursMinutesHandColor,
                        AnalogDialBgcolor = settings.AnalogDialBgcolor,
                        AnalogSecondColor = settings.AnalogSecondColor,
                        AnalogShowBezel = settings.AnalogShowBezel,
                        AnalogBezelColor = settings.AnalogBezelColor,
                        DigitalPageBackgroundColor = settings.DigitalPageBackgroundColor,
                        DigitalDigitColor = settings.DigitalDigitColor,
                        DigitalShowInactiveSegment = settings.DigitalShowInactiveSegment,
                        DigitalBezelColor = settings.DigitalBezelColor,
                        StationSettingBoxColor = settings.SettingBoxColor,
                        SaveStationSetting = stationsettings.Select(s => new SaveClockStationSetting
                        {
                            clickedId = s.StationId,
                            detailView = s.DetailView,
                            audioMeter = s.AudioMeter
                        }).ToList()
                    };
                    responseData.Message = "Settings found successfully";
                    responseData.StatusCode = 200;
                    responseData.Entity = saveResponse;
                }
                else
                {
                    var checkByUserId = await _userManager.FindByEmailAsync("admin@gmail.com");
                    settings = await _context.ClockSettings.Where(x => x.UserId == checkByUserId.Id).FirstOrDefaultAsync();
                    if (settings != null)
                    {
                        var stationsettings = await _context.ClockStationSettings.Where(x => x.ClockSettingId == settings.Id && x.IsActive == true).ToListAsync();
                        var saveResponse = new SaveClockSettingResponse
                        {
                            Id = settings.Id,
                            UserId = settings.UserId,
                            ClockType = settings.ClockType,
                            InfoType1 = settings.InfoType1,
                            InfoType2 = settings.InfoType2,
                            InfoType3 = settings.InfoType3,
                            InfoType4 = settings.InfoType4,
                            InfoType5 = settings.InfoType5,
                            HeadingColor = settings.HeadingColor,
                            ValueFieldColor = settings.ValueFieldColor,
                            AudioMeter = settings.AudioMeter,
                            ThemeType = settings.ThemeType,
                            AnalogPageBackgroundColor = settings.AnalogPageBackgroundColor,
                            AnalogHoursMinutesHandColor = settings.AnalogHoursMinutesHandColor,
                            AnalogDialBgcolor = settings.AnalogDialBgcolor,
                            AnalogSecondColor = settings.AnalogSecondColor,
                            AnalogShowBezel = settings.AnalogShowBezel,
                            AnalogBezelColor = settings.AnalogBezelColor,
                            DigitalPageBackgroundColor = settings.DigitalPageBackgroundColor,
                            DigitalDigitColor = settings.DigitalDigitColor,
                            DigitalShowInactiveSegment = settings.DigitalShowInactiveSegment,
                            DigitalBezelColor = settings.DigitalBezelColor,
                            StationSettingBoxColor = settings.SettingBoxColor,
                            SaveStationSetting = stationsettings.Select(s => new SaveClockStationSetting
                            {
                                clickedId = s.StationId,
                                detailView = s.DetailView,
                                audioMeter = s.AudioMeter
                            }).ToList()
                        };
                        responseData.Message = "Settings found successfully";
                        responseData.StatusCode = 200;
                        responseData.Entity = saveResponse;
                    }
                }
            }
            return responseData;
        }
        public async Task<ResponseData> ResetClockSettingsAsync(string userId, CancellationToken cancellationToken)
        {
            ResponseData responseData = new();
            responseData.StatusCode = 201;
            responseData.Message = "User Id is required";
            if (!string.IsNullOrEmpty(userId))
            {
                Guid clockSettingId;
                var checkByUserId = await _context.ClockSettings.Where(x => x.UserId == userId).FirstOrDefaultAsync();
                if (checkByUserId == null)
                {
                    ClockSettings add = new ClockSettings();

                    add.UserId = userId;
                    add.ClockType = 2;
                    add.HeadingColor = "#d0d0d0";
                    add.ValueFieldColor = "#ff9f1a";
                    add.InfoType1 = 1;
                    add.InfoType2 = 2;
                    add.InfoType3 = 3;
                    add.InfoType4 = 4;
                    add.InfoType5 = 5;
                    add.AudioMeter = false;
                    add.ThemeType = 1;
                    add.AnalogPageBackgroundColor = "#364b60";
                    add.AnalogHoursMinutesHandColor = "#000000";
                    add.AnalogDialBgcolor = "#ffffff";
                    add.AnalogSecondColor = "#ff0000";
                    add.AnalogShowBezel = true;
                    add.AnalogBezelColor = "#d0d0d0";
                    add.DigitalPageBackgroundColor = "#000000";
                    add.DigitalDigitColor = "#ff9f1a";
                    add.DigitalShowInactiveSegment = true;
                    add.DigitalBezelColor = "#121212";
                    add.SettingBoxColor = "#000000";
                    _context.ClockSettings.Add(add);
                    await _context.SaveChangesAsync();
                    responseData.Message = "Clock settings added successfully";
                    responseData.Entity = add;
                    responseData.StatusCode = 200;
                    clockSettingId = add.Id;
                }
                else
                {
                    checkByUserId.UserId = userId;
                    checkByUserId.ClockType = 2;
                    checkByUserId.HeadingColor = "#d0d0d0";
                    checkByUserId.ValueFieldColor = "#ff9f1a";
                    checkByUserId.InfoType1 = 1;
                    checkByUserId.InfoType2 = 2;
                    checkByUserId.InfoType3 = 3;
                    checkByUserId.InfoType4 = 4;
                    checkByUserId.InfoType5 = 5;
                    checkByUserId.AudioMeter = false;
                    checkByUserId.ThemeType = 1;
                    checkByUserId.AnalogPageBackgroundColor = "#364b60";
                    checkByUserId.AnalogHoursMinutesHandColor = "#000000";
                    checkByUserId.AnalogDialBgcolor = "#ffffff";
                    checkByUserId.AnalogSecondColor = "#ff0000";
                    checkByUserId.AnalogShowBezel = true;
                    checkByUserId.AnalogBezelColor = "#d0d0d0";
                    checkByUserId.DigitalPageBackgroundColor = "#000000";
                    checkByUserId.DigitalDigitColor = "#ff9f1a";
                    checkByUserId.DigitalShowInactiveSegment = true;
                    checkByUserId.DigitalBezelColor = "#121212";
                    checkByUserId.SettingBoxColor = "#000000";
                    _context.ClockSettings.Update(checkByUserId);
                    await _context.SaveChangesAsync();
                    responseData.Message = "Clock settings updated successfully";
                    responseData.Entity = checkByUserId;
                    responseData.StatusCode = 200;
                    clockSettingId = checkByUserId.Id;
                }
                var clockSettings = await _context.ClockStationSettings.Where(x => x.ClockSettingId == clockSettingId).ToListAsync(cancellationToken);
                if (clockSettings.Count > 0)
                {
                    foreach (var item in clockSettings)
                    {
                        item.IsActive = false;
                        await _context.SaveChangesAsync();
                    }
                }

            }
            return responseData;
        }
        public async Task<ResponseData> GetInformationTypeAsync(CancellationToken cancellationToken)
        {
            ResponseData response = new()
            {
                StatusCode = 201,
                Message = "Record not found."
            };
            try
            {
                var records = await _context.ClockInformationType.Where(x => x.IsActive == true).ToListAsync(cancellationToken);
                if (records.Any())
                {
                    response.StatusCode = 200;
                    response.Message = "Record found successfully.";
                    response.Entity = records;
                }
            }
            catch(Exception ex)
            {

            }
            return response;
        }
        public async Task<List<ListenerHistory>> GetConnectionAsync(string channelName, CancellationToken cancellationToken)
		{
            List<ListenerHistory> activeApiList = new List<ListenerHistory>();
            
            var isOnline = await _truKastContext.StationLog.Where(x=>x.MountPoint==channelName).OrderByDescending(x => x.CreatedAt).Select(x=>x.IsActive).FirstOrDefaultAsync(cancellationToken);
            if(isOnline == true)
            {
                activeApiList = await _truKastContext.ListenerHistory.Where(x => x.MountPoint == channelName && x.LoginTime !=null && x.LogoutTime == null).ToListAsync(cancellationToken);
			}
          
			return activeApiList;
		}
	}
}
