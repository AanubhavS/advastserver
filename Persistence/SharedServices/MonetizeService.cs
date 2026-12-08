using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Application.DTOs;
using Application.Interface;
using Application.Wrappers;
using Domain.Entities;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
namespace Persistence.SharedServices
{
    public class MonetizeService : IMonetizeService
    {
        private readonly IAdServerDbContext _context;
        public MonetizeService(IAdServerDbContext context)
        {
            _context = context;
        }
        public async Task<ResponseData> GetShowsAsync(CancellationToken cancellationToken)
        {
            ResponseData response = new ResponseData()
            {
                StatusCode = 200,
                Message = "Record not found",
            };
            var shows = await _context.Shows.ToListAsync(cancellationToken);
            if (shows != null && shows.Count > 0)
            {
                response.StatusCode = 200;
                response.Message = "Record found";
                response.Entity = shows;
            }
            return response;

        }
        public async Task<ResponseData> GetPublisherAsync(CancellationToken cancellationToken)
        {
            ResponseData response = new ResponseData()
            {
                StatusCode = 200,
                Message = "Record not found",
            };
            var publishers = await _context.Publishers.ToListAsync(cancellationToken);
            if (publishers != null && publishers.Count > 0)
            {
                response.StatusCode = 200;
                response.Message = "Record found";
                response.Entity = publishers;
            }
            return response;
        }
        public async Task<ResponseData> AddMonetizeAsync(AddMonetize add, string folderPath, CancellationToken cancellationToken)
        {
            ResponseData response = new ResponseData()
            {
                StatusCode = 201,
                Message = "Something went wrong",
            };
            if (add.MonetizeFile == null && add.Id == null)
            {
                response.Message = "File is required ";
                return response;
            }
            var checkByName = await _context.Monetizes.Where(x => x.MonetizeName == add.MonetizeName).FirstOrDefaultAsync();
            if (checkByName != null)
            {
                if (add.Id == null)
                {
                    response.Message = "Monetize name already exist..";
                    return response;
                }
                else if (add.Id != checkByName.Id)
                {
                    response.Message = "Monetize name already exist..";
                    return response;
                }
            }
            Monetizes exMonetizes = new();
            if (add.Id != null)
            {
                exMonetizes = await _context.Monetizes.Where(x => x.Id == add.Id).FirstOrDefaultAsync();
            }
            else
            {
                exMonetizes = null;
            }
            if (exMonetizes == null)
            {
                Monetizes monetizes = new Monetizes
                {
                    MonetizeName = add.MonetizeName,
                    AdvertiserId = add.AdvertiserID,
                    GenerateReport = add.GenerateReport,
                    ImpressionsId = add.ImpressionsID,
                    ECPM = add.ECPM,
                    ShowId = add.ShowId,
                    PacingId = add.PacingId,
                    PositionId = add.PositionId,
                    DevicesId = add.DevicesId,
                    CreatedAt = DateTime.UtcNow,

                };
                if (add.MonetizeFile.Length > 0)
                {
                    var file = add.MonetizeFile;
                    var extension = Path.GetExtension(file.FileName).ToLower();
                    if (extension != ".mp3" && extension != ".mp4")
                    {
                        response.Message = "Only .mp3 or .mp4 files are allowed.";
                        return response;
                    }
                    string uniqueFileName = $"{Guid.NewGuid()}_{file.FileName}";
                    string filePath = Path.Combine(folderPath, uniqueFileName);

                    using (var stream = new FileStream(filePath, FileMode.Create))
                    {
                        await file.CopyToAsync(stream, cancellationToken);
                    }
                    monetizes.MonetizeFileName = uniqueFileName;
                    await _context.Monetizes.AddAsync(monetizes);
                    await _context.SaveChangesAsync();
                    if (add.AddSchedules != null && add.AddSchedules.Any())
                    {
                        var monetizeSchedules = add.AddSchedules.Select(s => new MonetizeSchedules
                        {
                            MonetizeId = monetizes.Id,
                            Title = "",
                            ScheduleDateTime = s.ScheduleDateTime,
                            CreatedAt = DateTime.UtcNow
                        }).ToList();

                        await _context.MonetizeSchedules.AddRangeAsync(monetizeSchedules, cancellationToken);
                        await _context.SaveChangesAsync();
                    }
                    response.StatusCode = 200;
                    response.Message = "Monetize save successfully";
                    return response;
                }
            }
            else
            {
                exMonetizes.MonetizeName = add.MonetizeName;
                exMonetizes.AdvertiserId = add.AdvertiserID;
                exMonetizes.GenerateReport = add.GenerateReport;
                exMonetizes.ImpressionsId = add.ImpressionsID;
                exMonetizes.ECPM = add.ECPM;
                exMonetizes.ShowId = add.ShowId;
                exMonetizes.PacingId = add.PacingId;
                exMonetizes.PositionId = add.PositionId;
                exMonetizes.DevicesId = add.DevicesId;
                if (add.MonetizeFile != null && add.MonetizeFile.Length > 0)
                {
                    var file = add.MonetizeFile;
                    var extension = Path.GetExtension(file.FileName).ToLower();
                    if (extension != ".mp3" && extension != ".mp4")
                    {
                        response.Message = "Only .mp3 or .mp4 files are allowed.";
                        return response;
                    }
                    string uniqueFileName = $"{Guid.NewGuid()}_{file.FileName}";
                    string filePath = Path.Combine(folderPath, uniqueFileName);

                    using (var stream = new FileStream(filePath, FileMode.Create))
                    {
                        await file.CopyToAsync(stream, cancellationToken);
                    }
                    exMonetizes.MonetizeFileName = uniqueFileName;

                }
                _context.Monetizes.Update(exMonetizes);
                await _context.SaveChangesAsync();
                List<MonetizeSchedules> addSchedules = await _context.MonetizeSchedules.Where(x => x.MonetizeId == exMonetizes.Id).ToListAsync();
                if (addSchedules != null && addSchedules.Any())
                {
                    foreach (var item in addSchedules)
                    {
                        _context.MonetizeSchedules.Remove(item);
                    }
                    await _context.SaveChangesAsync();
                }
                if (add.AddSchedules != null && add.AddSchedules.Any())
                {
                    var monetizeSchedules = add.AddSchedules.Select(s => new MonetizeSchedules
                    {
                        MonetizeId = exMonetizes.Id,
                        Title = "",
                        ScheduleDateTime = s.ScheduleDateTime,
                        CreatedAt = DateTime.UtcNow
                    }).ToList();

                    await _context.MonetizeSchedules.AddRangeAsync(monetizeSchedules, cancellationToken);
                    await _context.SaveChangesAsync();
                }
                response.StatusCode = 200;
                response.Message = "Monetize updated successfully";
                return response;
            }


            return response;
        }
        public async Task<ResponseData> GetMonetizeAsync(CancellationToken cancellationToken)
        {
            var monetizelist = await _context.Monetizes
       .OrderByDescending(x => x.CreatedAt) // <-- Order by newest first
       .ToListAsync(cancellationToken);

            if (monetizelist != null && monetizelist.Any())
            {
                List<MonetizeResponse> responseList = new();

                foreach (var monetize in monetizelist)
                {
                    var advertiser = await _context.Publishers
                        .Where(x => x.Id == monetize.AdvertiserId)
                        .Select(x => x.Name)
                        .FirstOrDefaultAsync(cancellationToken);

                    var audience = await _context.Shows
                        .Where(x => x.Id == monetize.ShowId)
                        .Select(x => x.ShowName)
                        .FirstOrDefaultAsync(cancellationToken);

                    var response = new MonetizeResponse
                    {
                        Id = monetize.Id,
                        Name = monetize.MonetizeName,
                        Budgets = monetize.ECPM,
                        Advertiser = advertiser ?? "Unknown",
                        Audience = audience ?? "Unknown"
                    };

                    responseList.Add(response);
                }

                return new ResponseData
                {
                    StatusCode = 200,
                    Message = "Success",
                    Entity = responseList
                };
            }

            return new ResponseData
            {
                StatusCode = 200,
                Message = "Record not found",

            };
        }
        public async Task<ResponseData> GetMonetizeByIdAsync(Guid id, CancellationToken cancellationToken)
        {
            ResponseData response = new ResponseData()
            {
                StatusCode = 201,
                Message = "Record not found"
            };
            var monetizeDetails = await _context.Monetizes.Where(x => x.Id == id).FirstOrDefaultAsync();
            if (monetizeDetails != null)
            {
                var monetizeSchedule = await _context.MonetizeSchedules
                    .Where(x => x.MonetizeId == monetizeDetails.Id)
                    .ToListAsync();
                var scheduleList = monetizeSchedule.Select(x => new AddMonetizeSchedules
                {
                    Title = x.Title,
                    ScheduleDateTime = x.ScheduleDateTime
                }).ToList();

                DateTime? startDate = null;
                DateTime? endDate = null;

                if (scheduleList.Count == 1)
                {
                    startDate = scheduleList[0].ScheduleDateTime;
                    endDate = scheduleList[0].ScheduleDateTime.AddDays(7);
                }
                else if (scheduleList.Count > 1)
                {
                    startDate = scheduleList.Min(x => x.ScheduleDateTime);
                    endDate = scheduleList.Max(x => x.ScheduleDateTime);
                }

                MonetizeResponse monetizeResponse = new MonetizeResponse
                {
                    Id = monetizeDetails.Id,
                    Name = monetizeDetails.MonetizeName,
                    AdvertiserID = monetizeDetails.AdvertiserId,
                    ShowId = monetizeDetails.ShowId,
                    ECPM = monetizeDetails.ECPM,
                    PacingId = monetizeDetails.PacingId,
                    ImpressionsID = monetizeDetails.ImpressionsId,
                    PositionId = monetizeDetails.PositionId,
                    DevicesId = monetizeDetails.DevicesId,
                    MonetizeFile = GetFileNameWithoutGuidPrefix(monetizeDetails.MonetizeFileName),
                    AddSchedulesList = scheduleList,
                    StartDate = startDate,
                    EndDate = endDate
                };

                response.StatusCode = 200;
                response.Message = "Success";
                response.Entity = monetizeResponse;
            }

            return response;
        }
        private string GetFileNameWithoutGuidPrefix(string fileName)
        {
            if (string.IsNullOrWhiteSpace(fileName))
                return string.Empty;
            var parts = fileName.Split('_', 2);
            return parts.Length > 1 ? parts[1] : fileName;
        }

        public async Task<(bool Success, bool Exists, string Message)> UploadCsvAsync(IFormFile file, bool overrideExisting, CancellationToken cancellationToken)
        {
            if (file == null || file.Length == 0)
                return (false, false, "No file provided.");

            try
            {
                using var reader = new StreamReader(file.OpenReadStream());

                var config = new CsvHelper.Configuration.CsvConfiguration(CultureInfo.InvariantCulture)
                {
                    MissingFieldFound = null,
                    HeaderValidated = null,
                    PrepareHeaderForMatch = args => args.Header?.Replace(" ", "").Trim().ToLower()
                };

                using var csv = new CsvHelper.CsvReader(reader, config);

                // === Step 1: Read header and validate ===
                csv.Read();
                csv.ReadHeader();

                var headers = csv.HeaderRecord?.Select(h => h?.Replace(" ", "").Trim().ToLower()).ToList() ?? new List<string>();

                // Define expected headers (adjust according to MonetizeReport properties)
                var expectedHeaders = new List<string>
                {
                    "channel",
                    "impressions",
                    "ltr",
                    "paidimpressions",
                    "adinventory",
                    "adsrequested",
                    "fillrate",
                    "sellthroughrate",
                    "adbreaks",
                    "adsserved",
                    "publisherrevenue",
                    "adsrequestedecpm",
                    "ecpm"
                };

                if (headers.Count != expectedHeaders.Count)
                {
                    return (false, false, $"CSV header count mismatch. Expected {expectedHeaders.Count} columns but found {headers.Count}.");
                }

                var missingHeaders = expectedHeaders.Except(headers).ToList();
                var extraHeaders = headers.Except(expectedHeaders).ToList();

                if (missingHeaders.Any() || extraHeaders.Any())
                {
                    var errorMsg = "CSV headers do not match the expected format.\n";
                    if (missingHeaders.Any())
                        errorMsg += "Missing column: " + string.Join(", ", missingHeaders) + "\n";
                    if (extraHeaders.Any())
                        errorMsg += "Unexpected column: " + string.Join(", ", extraHeaders) + "\n";
                    return (false, false, errorMsg.Trim());
                }

                // === Step 2: Read all records ===
                var records = csv.GetRecords<MonetizeReport>().ToList();
                var today = DateTime.Today;
                var tomorrow = today.AddDays(1);

                // Group records by Channel
                var groupedRecords = records
                    .GroupBy(r => new { r.Channel })
                    .ToList();

                // Collect conflicting stations
                var conflictingStations = new List<string>();

                foreach (var group in groupedRecords)
                {
                    var channel = group.Key.Channel;

                    var existingForGroup = await _context.MonetizeReport
                        .AnyAsync(r => r.Channel == channel && r.CreatedAt >= today && r.CreatedAt < tomorrow, cancellationToken);

                    if (existingForGroup)
                    {
                        conflictingStations.Add($"{channel} ({today:yyyy-MM-dd})");
                    }
                }

                // Conflict found and not overriding
                if (conflictingStations.Any() && !overrideExisting)
                {
                    var msg = "Data already exists for the following station(s):\n" + string.Join("\n", conflictingStations);
                    msg += "\n\nDo you want to override?";
                    return (true, true, msg);
                }

                // If override is allowed, remove existing data
                if (conflictingStations.Any() && overrideExisting)
                {
                    foreach (var group in groupedRecords)
                    {
                        var channel = group.Key.Channel;

                        var toRemove = await _context.MonetizeReport
                            .Where(r => r.Channel == channel && r.CreatedAt >= today && r.CreatedAt < tomorrow)
                            .ToListAsync(cancellationToken);

                        _context.MonetizeReport.RemoveRange(toRemove);
                    }

                    await _context.SaveChangesAsync();
                }

                // === Save file with GUID ===
                var uploadsDir = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "Monetize Report Uploads");
                if (!Directory.Exists(uploadsDir))
                    Directory.CreateDirectory(uploadsDir);

                var fileId = Guid.NewGuid();
                var originalFileName = Path.GetFileName(file.FileName);
                var finalFileName = $"{fileId}_{originalFileName}";
                var fullPath = Path.Combine(uploadsDir, finalFileName);

                using (var stream = new FileStream(fullPath, FileMode.Create))
                {
                    await file.CopyToAsync(stream, cancellationToken);
                }

                // === Log upload ===
                var uploadLog = new MonetizeReportUploadLog
                {
                    FileName = originalFileName,
                    FilePath = "/Monetize Report Uploads/" + finalFileName,
                };

                await _context.MonetizeReportUploadLog.AddAsync(uploadLog, cancellationToken);
                await _context.SaveChangesAsync();

                // === Prepare and insert new records with file reference ===
                foreach (var record in records)
                {
                    record.SourceFileId = uploadLog.Id; // link to uploaded file
                }

                await _context.MonetizeReport.AddRangeAsync(records, cancellationToken);
                await _context.SaveChangesAsync();

                return (true, false, "CSV uploaded and data saved successfully.");
            }
            catch (Exception ex)
            {
                return (false, false, $"An error occurred while processing the CSV file: {ex.Message}");
            }
        }

        public async Task<MonetizeReportResponse> GetStationReportAsync(List<string> stationNames, DateTime startDate, DateTime endDate)
        {
            endDate = endDate.Date.AddDays(1).AddMilliseconds(-1); // End of day

            var query = await _context.MonetizeReport
                .Where(r => stationNames.Contains(r.Channel) && r.CreatedAt >= startDate && r.CreatedAt <= endDate)
                .ToListAsync();

            var labels = Enumerable.Range(0, (endDate - startDate).Days + 1)
                .Select(offset => startDate.AddDays(offset))
                .ToList();

            var grouped = query.GroupBy(q => q.CreatedAt.Date).ToDictionary(g => g.Key);

            var fillRateList = new List<double>();
            var revenueList = new List<decimal>();
            var inventoryList = new List<int>();
            var impressionsList = new List<int>();
            var labelList = new List<string>();

            foreach (var date in labels)
            {
                labelList.Add(date.ToString("dd-MMM"));

                if (grouped.TryGetValue(date.Date, out var entries))
                {
                    revenueList.Add(entries.Sum(r => r.PublisherRevenue));
                    inventoryList.Add(entries.Sum(r => r.AdInventory));
                    impressionsList.Add(entries.Sum(r => r.Impressions));

                    fillRateList.Add(entries.Average(r =>
                    {
                        var cleaned = r.FillRate?.Replace("%", "").Trim();
                        return double.TryParse(cleaned, out var fr) ? fr : 0;
                    }));
                }
                else
                {
                    revenueList.Add(0);
                    inventoryList.Add(0);
                    impressionsList.Add(0);
                    fillRateList.Add(0);
                }
            }

            return new MonetizeReportResponse
            {
                RevenueTotal = revenueList.Sum(),
                InventoryTotal = inventoryList.Sum(),
                FillRateTotal = fillRateList.Any() ? Math.Round(fillRateList.Average(), 2) : 0,
                ImpressionsTotal = impressionsList.Sum(),

                Labels = labelList,
                Revenue = revenueList,
                Inventory = inventoryList,
                FillRate = fillRateList,
                Impressions = impressionsList
            };
        }

    }
}

