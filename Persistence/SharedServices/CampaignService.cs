using System.Linq;
using System.Text.Json;
using Application.DTOs;
using Application.Enums;
using Application.Interface;
using Application.Wrappers;
using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace Persistence.SharedServices
{
    public class CampaignService : ICampaignService
    {
        private readonly HttpClient _httpClient;
        private readonly string _ipInfoApiToken;
        private readonly IAdServerDbContext _context;

        public CampaignService(HttpClient httpClient, IConfiguration configuration, IAdServerDbContext context)
        {
            _httpClient = httpClient;
            _ipInfoApiToken = configuration["ExternalApis:IpInfoApiToken"];
            _context = context;
        }
        public async Task<ResponseData> AddCampaignAsync(AddCampaignRequest request, CancellationToken cancellationToken)
        {
            var response = new ResponseData();

            // If the request contains a CampaignId (for updating an existing campaign)
            if (request.CampaignId > 0)
            {
                var existingCampaign = await _context.Campaign
                    .FirstOrDefaultAsync(c => c.Id == request.CampaignId, cancellationToken);

                if (existingCampaign == null)
                {
                    response.StatusCode = 404;
                    response.Message = "Campaign not found for update.";
                    return response;
                }

                // Update only if new values are provided
                if (!string.IsNullOrEmpty(request.CampaignName))
                {
                    existingCampaign.CampaignName = request.CampaignName;
                }

                if (!string.IsNullOrEmpty(request.CostType))
                {
                    existingCampaign.CostType = request.CostType;
                }

                if (request.CostValue > 0)
                {
                    existingCampaign.Cost = request.CostValue;
                }

                if (request.StartDate != null)
                {
                    existingCampaign.StartDate = request.StartDate;
                }
                if (request.StationId != null)
                {
                    existingCampaign.StationId = request.StationId;
                }

                // If "No Expiration" is checked, set end date to null
                existingCampaign.EndDate = request.NoExpiration ? (DateTime?)null : request.EndDate;

                if (request.MaxImpressions > 0)
                {
                    existingCampaign.MaxImpressions = request.MaxImpressions;
                }
                existingCampaign.IsPreRoll = request.IsPreRoll;
                existingCampaign.IsMidRoll = request.IsMidRoll;

                existingCampaign.UpdatedDate = DateTime.Now;

                _context.Campaign.Update(existingCampaign);
                await _context.SaveChangesAsync();

                response.StatusCode = 200;
                response.Message = "Campaign updated successfully";
                response.Id = Convert.ToString(existingCampaign.Id);  // Return the updated CampaignId
            }
            else
            {
                // Check for duplicates before adding a new campaign
                var existing = await _context.Campaign
                    .FirstOrDefaultAsync(c => c.CampaignName == request.CampaignName && c.StartDate == request.StartDate, cancellationToken);

                if (existing != null)
                {
                    response.StatusCode = 409;
                    response.Message = "Campaign already exists for this name and start date";
                    return response;
                }

                var newCampaign = new Campaign
                {
                    CampaignName = request.CampaignName,
                    CostType = request.CostType,
                    Cost = request.CostValue,
                    StartDate = request.StartDate,
                    EndDate = request.NoExpiration ? (DateTime?)null : request.EndDate,
                    MaxImpressions = request.MaxImpressions,
                    CreatedDate = DateTime.Now,
                    UpdatedDate = DateTime.Now,
                    NoExpiration = request.NoExpiration,
                    StationId = request.StationId,
                    IsPreRoll = request.IsPreRoll,     
                    IsMidRoll = request.IsMidRoll    
                };

                await _context.Campaign.AddAsync(newCampaign, cancellationToken);
                await _context.SaveChangesAsync();

                response.StatusCode = 200;
                response.Message = "Campaign added successfully";
                response.Id = Convert.ToString(newCampaign.Id);  // Return the newly created CampaignId
            }

            return response;
        }
        public async Task<ResponseData> AddClientAsync(AddClientRequest request, CancellationToken cancellationToken)
        {
            var response = new ResponseData();

            try
            {
                // Check if campaign exists
                var campaign = await _context.Campaign
                    .FirstOrDefaultAsync(c => c.Id == request.CampaignId, cancellationToken);

                if (campaign == null)
                {
                    response.StatusCode = 404;
                    response.Message = "Associated campaign not found.";
                    return response;
                }

                if (request.ClientId > 0)
                {
                    // Update existing client
                    var existingClient = await _context.CampaignClients
                        .FirstOrDefaultAsync(c => c.Id == request.ClientId, cancellationToken);

                    if (existingClient == null)
                    {
                        response.StatusCode = 404;
                        response.Message = "Client not found.";
                        return response;
                    }

                    existingClient.ClientName = request.ClientName;
                    existingClient.ContactName = request.ContactName;
                    existingClient.Email = request.Email;
                    existingClient.PhoneNumber = request.Phone;
                    existingClient.Address = request.Address;
                    existingClient.UpdatedDate = DateTime.Now;

                    _context.CampaignClients.Update(existingClient);
                    await _context.SaveChangesAsync();

                    response.StatusCode = 200;
                    response.Message = "Client updated successfully.";
                    response.Id = existingClient.CampaignId.ToString();
                }
                else
                {
                    // Add new client
                    var client = new CampaignClient
                    {
                        CampaignId = request.CampaignId,
                        ClientName = request.ClientName,
                        ContactName = request.ContactName,
                        Email = request.Email,
                        PhoneNumber = request.Phone,
                        Address = request.Address,
                        CreatedDate = DateTime.Now,
                        UpdatedDate = DateTime.Now
                    };

                    await _context.CampaignClients.AddAsync(client, cancellationToken);
                    await _context.SaveChangesAsync();

                    response.StatusCode = 200;
                    response.Message = "Client added successfully.";
                    response.Id = client.CampaignId.ToString();
                }
            }
            catch (Exception ex)
            {
                response.StatusCode = 500;
                response.Message = "An error occurred while saving client info: " + ex.Message;
            }

            return response;
        }

        public async Task<ResponseData> SaveAdditionalOptionsAsync(SaveAdditionalOptionsRequest request, CancellationToken cancellationToken)
        {
            var response = new ResponseData();

            try
            {
                // Optional: Validate or check related entity if needed
                // For example, you might check if the campaign exists based on request.CampaignId
                var campaign = await _context.Campaign.FirstOrDefaultAsync(c => c.Id == request.CampaignId, cancellationToken);
                if (campaign == null)
                {
                    response.StatusCode = 404;
                    response.Message = "Associated campaign not found.";
                    return response;
                }

                // Check if additional options already exist (assume by CampaignId or a key in request)
                var existingOptions = await _context.CampaignOptions
                    .FirstOrDefaultAsync(o => o.Id == request.OptionId, cancellationToken);

                if (existingOptions != null)
                {
                    // Update existing
                    existingOptions.DestinationUrl = request.DestinationUrl;
                    existingOptions.IsActive = request.ActiveType;
                    existingOptions.UpdatedDate = DateTime.Now;

                    _context.CampaignOptions.Update(existingOptions);
                    await _context.SaveChangesAsync();

                    response.StatusCode = 200;
                    response.Message = "Additional options updated successfully.";
                    response.Id = existingOptions.CampaignId.ToString();
                }
                else
                {
                    // Add new
                    var newOptions = new CampaignOption
                    {
                        CampaignId = request.CampaignId,
                        DestinationUrl = request.DestinationUrl,
                        IsActive = request.ActiveType,
                        CreatedDate = DateTime.Now,
                        UpdatedDate = DateTime.Now
                    };

                    await _context.CampaignOptions.AddAsync(newOptions, cancellationToken);
                    await _context.SaveChangesAsync();

                    response.StatusCode = 200;
                    response.Message = "Additional options added successfully.";
                    response.Id = newOptions.CampaignId.ToString();
                }
            }
            catch (Exception ex)
            {
                response.StatusCode = 500;
                response.Message = "An error occurred while saving additional options: " + ex.Message;
            }

            return response;
        }
        public async Task<ResponseData> CreateSpotStep1Async(CreateSpotStep1Request request, CancellationToken cancellationToken)
        {
            var response = new ResponseData();

            try
            {
                if (request == null)
                {
                    response.StatusCode = 400;
                    response.Message = "Invalid request data.";
                    return response;
                }

                var campaign = await _context.Campaign
                    .FirstOrDefaultAsync(c => c.Id == request.CampaignId, cancellationToken);

                if (campaign == null)
                {
                    response.StatusCode = 404;
                    response.Message = "Associated campaign not found.";
                    return response;
                }
				// 1. Get StationId from current campaign

				var stationId = campaign.StationId;

				// 2. Get all campaign IDs for this station

				var campaignIdsForStation = await _context.Campaign

					.Where(c => c.StationId == stationId)

					.Select(c => c.Id)

					.ToListAsync(cancellationToken);

				// 3. Get all Spot IDs for these campaigns

				var spotIds = await _context.Spots

					.Where(s => campaignIdsForStation.Contains(s.CampaignId))

					.Select(s => s.Id)

					.ToListAsync(cancellationToken);

                // 4. Get all existing SpotEvents for those spots

                //var existingEvents = await _context.SpotEvents

                //    .Where(e => spotIds.Contains(e.SpotId))

                //    .ToListAsync(cancellationToken);

                // Get all existing SpotEvents for those spots EXCLUDING the current Spot's events
                var defaultExistingSpot = await _context.Spots
                    .FirstOrDefaultAsync(s => s.CampaignId == request.CampaignId, cancellationToken);

                List<AddSpotEventRequest> eventsSave = new();
                List<string> errorList = new();

                if (defaultExistingSpot != null)
                {
                    int currentSpotId = (int)(defaultExistingSpot?.Id);

                    var existingEvents = await _context.SpotEvents
                        .Where(e => spotIds.Contains(e.SpotId) && e.SpotId != currentSpotId)
                        .ToListAsync(cancellationToken);

                    // 5. Check if any requested event already exists
                    if (request.Events != null && request.Events.Any())
                    {
                        foreach (var ev in request.Events)
                        {
                            bool exists = existingEvents.Any(e =>
                                e.EventDate.Date == ev.EventDate.Date &&
                                e.TimeSlot == ev.TimeSlot);
                            if (exists)
                            {
                                errorList.Add("Event with date " + ev.EventDate + " and time slot " + ev.TimeSlot + " already exists.");
                            }
                            else
                            {
                                eventsSave.Add(ev);
                            }
                        }
                    }
                }

				var existingSpot = await _context.Spots
                    .FirstOrDefaultAsync(s => s.CampaignId == request.CampaignId, cancellationToken);

                if (existingSpot != null)
                {
                    // … existingSpot found …
                    existingSpot.StartDate = request.StartDate;
                    existingSpot.EndDate = request?.EndDate;
                    existingSpot.UpdatedDate = DateTime.UtcNow;

                    // --- UPDATE EVENTS -------------------------------------------------
                    if (request.Events != null)
                    {
                        // 1. Remove old events for this spot
                        var oldEvents = _context.SpotEvents.Where(e => e.SpotId == existingSpot.Id);
                        _context.SpotEvents.RemoveRange(oldEvents);

						// 2. Add the new list
						

						var newEvents = eventsSave.Select(ev => new SpotEvent
                        {
                            SpotId = existingSpot.Id,
                            EventDate = ev.EventDate,
                            TimeSlot = ev.TimeSlot,
                            //Title = ev.Title
                        });
                        await _context.SpotEvents.AddRangeAsync(newEvents, cancellationToken);
						
					}

                    await _context.SaveChangesAsync();

                    response.StatusCode = 200;
                    response.Message = "Spot & events updated successfully.";
                    response.Id = existingSpot.Id.ToString();
                    response.Entity = errorList;
                }
                else
                {
                    var newSpot = new Spot
                    {
                        CampaignId = request.CampaignId,
                        StartDate = request.StartDate,
                        EndDate = request.EndDate,
                        CreatedDate = DateTime.UtcNow,
                        UpdatedDate = DateTime.UtcNow
                    };

                    await _context.Spots.AddAsync(newSpot, cancellationToken);
                    await _context.SaveChangesAsync(); // Save to generate SpotId

                    // Save SpotEvents if any
                    if (request.Events != null && request.Events.Any())
                    {
                        var spotEvents = request.Events.Select(eventName => new SpotEvent
                        {
                            SpotId = newSpot.Id,
                            EventDate = eventName.EventDate,
                            TimeSlot = eventName.TimeSlot,
                            //Title = eventName.Title
                        }).ToList();

                        await _context.SpotEvents.AddRangeAsync(spotEvents, cancellationToken);
                        await _context.SaveChangesAsync();
                    }

                    response.StatusCode = 200;
                    response.Message = "Spot created successfully.";
                    response.Id = newSpot.Id.ToString();
                }
            }
            catch (Exception ex)
            {
                response.StatusCode = 500;
                response.Message = "An error occurred while processing Spot Step 1: " + ex.Message;
            }

            return response;
        }


        public async Task<ResponseData> SaveSpotDetailsAsync(SaveSpotDetailsRequest model, CancellationToken cancellationToken)
        {
            try
            {
                int.TryParse(model.SpotId, out var spotId);
                Spot spot = null;

                if (spotId > 0)
                {
                    spot = await _context.Spots.FirstOrDefaultAsync(s => s.Id == spotId, cancellationToken);
                    if (spot == null)
                    {
                        return new ResponseData
                        {
                            StatusCode = 404,
                            Message = "Spot not found."
                        };
                    }

                    // Delete existing allowed locations
                    var existingAllowedLocations = _context.SpotAllowedLocations.Where(x => x.SpotId == spotId);
                    _context.SpotAllowedLocations.RemoveRange(existingAllowedLocations);

                    // Delete existing restricted locations
                    var existingRestrictedLocations = _context.SpotRestrictedLocations.Where(x => x.SpotId == spotId);
                    _context.SpotRestrictedLocations.RemoveRange(existingRestrictedLocations);

                    // Delete existing audio files
                    var existingAudioFiles = _context.SpotAudioFiles.Where(x => x.SpotId == spotId);
                    _context.SpotAudioFiles.RemoveRange(existingAudioFiles);
                }

                // Add Allowed Locations
                if (model.AllowedLocations != null && model.AllowedLocations.Any())
                {
                    var allowedLocations = model.AllowedLocations.Select(loc => new SpotAllowedLocation
                    {
                        SpotId = spotId,
                        LocationType = loc.LocationType,
                        AddressOrZip = loc.AddressOrZip,
                        DistanceInMiles = (decimal?)loc.DistanceInMiles,
                        Latitude = loc.Latitude,
                        Longitude = loc.Longitude,
                        CreatedDate = DateTime.UtcNow,
                        UpdatedDate = DateTime.UtcNow
                    });
                    await _context.SpotAllowedLocations.AddRangeAsync(allowedLocations, cancellationToken);
                }

                // Add Restricted Locations
                if (model.RestrictedLocations != null && model.RestrictedLocations.Any())
                {
                    var restrictedLocations = model.RestrictedLocations.Select(loc => new SpotRestrictedLocation
                    {
                        SpotId = spotId,
                        LocationType = loc.LocationType,
                        AddressOrZip = loc.AddressOrZip,
                        DistanceInMiles = (decimal?)loc.DistanceInMiles,
                        Latitude = loc.Latitude,
                        Longitude = loc.Longitude,
                        CreatedDate = DateTime.UtcNow,
                        UpdatedDate = DateTime.UtcNow
                    });
                    await _context.SpotRestrictedLocations.AddRangeAsync(restrictedLocations, cancellationToken);
                }

                // Add Audio Files
                if (model.AudioFiles != null && model.AudioFiles.Any())
                {
                    var audioFiles = model.AudioFiles.Select(file => new SpotAudioFile
                    {
                        SpotId = spotId,
                        FileName = file.FileName,
                        FilePath = file.FilePath,
                        Duration = file.Duration,    
                        Size = file.Size,
                        Type = file.Type,
                        CreatedDate = DateTime.UtcNow,
                        UpdatedDate = DateTime.UtcNow
                    });
                    await _context.SpotAudioFiles.AddRangeAsync(audioFiles, cancellationToken);
                }

                await _context.SaveChangesAsync();

                return new ResponseData
                {
                    StatusCode = 200,
                    Message = spotId > 0 ? "Spot updated successfully." : "Spot created successfully."
                };
            }
            catch (Exception ex)
            {
                return new ResponseData
                {
                    StatusCode = 500,
                    Message = $"Error while saving spot: {ex.Message}"
                };
            }
        }

        public async Task<ResponseData> GetAllCampaignsAsync(List<int>? stationid, string hostedUrl, CancellationToken cancellationToken)
        {
            try
            {
                var query = from c in _context.Campaign
                            where c.IsActive 
                            join cc in _context.CampaignClients on c.Id equals cc.CampaignId into ccGroup
                            from cc in ccGroup.DefaultIfEmpty() // Left join
                            select new
                            {
                                Id = c.Id,
                                CampaignName = c.CampaignName,
                                ClientName = cc != null ? cc.ClientName : "Client Not Found",
                                StartDate = c.StartDate,
                                ExpirationDate = c.EndDate,
                                Impressions = c.MaxImpressions,
                                IsActive = c.IsActive,
                                StationId = c.StationId 
                            };

                if (stationid != null && stationid.Count > 0)
                {
                    query = query.Where(x => x.StationId.HasValue && stationid.Contains(x.StationId.Value));
                }

                var campaigns = await query
                    .Select(x => new
                    {
                        x.Id,
                        x.CampaignName,
                        x.ClientName,
                        x.StartDate,
                        x.ExpirationDate,
                        x.Impressions,
                        x.IsActive
                    })
                    .ToListAsync(cancellationToken);

                return new ResponseData
                {
                    StatusCode = 200,
                    Message = "Campaigns fetched successfully",
                    Entity = campaigns
                };
            }
            catch (Exception ex)
            {
                return new ResponseData
                {
                    StatusCode = 500,
                    Message = ex.Message
                };
            }
        }

        public async Task<ResponseData> DeleteCampaignAsync(int id, string hostedUrl, CancellationToken cancellationToken)
        {
            try
            {
                var campaign = await _context.Campaign.FindAsync(id);
                if (campaign == null)
                {
                    return new ResponseData
                    {
                        StatusCode = 404,
                        Message = "Campaign not found."
                    };
                }

                campaign.IsActive = false;
                _context.Campaign.Update(campaign);
                await _context.SaveChangesAsync();

                return new ResponseData
                {
                    StatusCode = 200,
                    Message = "Campaign deleted successfully."
                };
            }
            catch (Exception ex)
            {
                return new ResponseData
                {
                    StatusCode = 500,
                    Message = $"An error occurred: {ex.Message}"
                };
            }
        }

		public async Task<ResponseData> GetSpotAsync(int id)
		{
			var campaign = await _context.Campaign
				.AsNoTracking()
				.FirstOrDefaultAsync(c => c.Id == id);

			if (campaign == null) return null;

			var client = await _context.CampaignClients
				.AsNoTracking()
				.FirstOrDefaultAsync(c => c.CampaignId == id);

			var option = await _context.CampaignOptions
				.AsNoTracking()
				.FirstOrDefaultAsync(c => c.CampaignId == id);

			var spots = await _context.Spots
				.Where(s => s.CampaignId == id)
				.AsNoTracking()
				.Select(s => new SpotDto
				{
					SpotId = s.Id,
					StartDate = s.StartDate,
					EndDate = s.EndDate,
					Events = _context.SpotEvents
						.Where(e => e.SpotId == s.Id)
						.Select(e => new SpotEventDto
						{
							id = e.Id,
							EventDate = e.EventDate,
							TimeSlot = e.TimeSlot,
							Title = e.Title
						}).ToList(),
					AllowedLocations = _context.SpotAllowedLocations
						.Where(a => a.SpotId == s.Id)
						.Select(a => new LocationDto
						{
							id = a.Id,
							LocationType = a.LocationType,
							AddressOrZip = a.AddressOrZip,
							DistanceInMiles = (double?)a.DistanceInMiles
						}).ToList(),
					RestrictedLocations = _context.SpotRestrictedLocations
						.Where(r => r.SpotId == s.Id)
						.Select(r => new LocationDto
						{
							id = r.Id,
							LocationType = r.LocationType,
							AddressOrZip = r.AddressOrZip,
							DistanceInMiles = (double?)r.DistanceInMiles
						}).ToList(),
					AudioFiles = _context.SpotAudioFiles
						.Where(f => f.SpotId == s.Id)
						.Select(f => new AudioFileDto
						{
							id = f.Id,
							FileName = f.FileName,
							FilePath = f.FilePath,
                            Duration = f.Duration,
                            Size = f.Size,
                            Type = f.Type
                        }).ToList()
				}).ToListAsync();

			var result = new CampaignDetailsDto
			{
				Campaign = new CampaignDto
				{
					id = campaign.Id,
					CampaignName = campaign.CampaignName,
					CostType = campaign.CostType,
					CostValue = campaign.Cost,
					StartDate = campaign.StartDate,
					EndDate = campaign.EndDate,
					NoExpiration = campaign.NoExpiration,
					MaxImpressions = campaign.MaxImpressions,
                    IsPreRoll = campaign.IsPreRoll,
                    IsMidRoll = campaign.IsMidRoll
                },
				Client = client == null ? null : new CampaignClientDto
				{
					id = client.Id,
					ClientName = client.ClientName,
					ContactName = client.ContactName,
					Email = client.Email,
					PhoneNumber = client.PhoneNumber,
					Address = client.Address
				},
				Option = option == null ? null : new CampaignOptionDto
				{
					id = option.Id,
					DestinationUrl = option.DestinationUrl,
					IsActive = option.IsActive
				},
				Spots = spots
			};

			return new ResponseData
			{
				StatusCode = 200,
				Message = "Campaign fetched successfully.",
				Entity = result
			};
		}
		public async Task<ResponseData> GetCampaignByIdAsync(int id)
        {
            var campaign = await _context.Campaign
                .AsNoTracking()
                .FirstOrDefaultAsync(c => c.Id == id);

            if (campaign == null) return null;

            var client = await _context.CampaignClients
                .AsNoTracking()
                .FirstOrDefaultAsync(c => c.CampaignId == id);

            var option = await _context.CampaignOptions
                .AsNoTracking()
                .FirstOrDefaultAsync(c => c.CampaignId == id);

            var spots = await _context.Spots
                .Where(s => s.CampaignId == id)
                .AsNoTracking()
                .Select(s => new SpotDto
                {
                    SpotId = s.Id,
                    StartDate = s.StartDate,
                    EndDate = s.EndDate,
                    Events = _context.SpotEvents
                        .Where(e => e.SpotId == s.Id)
                        .Select(e => new SpotEventDto
                        {
                            id = e.Id,
                            EventDate = e.EventDate,
                            TimeSlot = e.TimeSlot,
                            Title = e.Title
                        }).ToList(),
                    AllowedLocations = _context.SpotAllowedLocations
                        .Where(a => a.SpotId == s.Id)
                        .Select(a => new LocationDto
                        {
                            id = a.Id,
                            LocationType = a.LocationType,
                            AddressOrZip = a.AddressOrZip,
                            DistanceInMiles = (double?)a.DistanceInMiles,
                            Latitude = a.Latitude,
                            Longitude = a.Longitude
                        }).ToList(),
                    RestrictedLocations = _context.SpotRestrictedLocations
                        .Where(r => r.SpotId == s.Id)
                        .Select(r => new LocationDto
                        {
                            id = r.Id,
                            LocationType = r.LocationType,
                            AddressOrZip = r.AddressOrZip,
                            DistanceInMiles = (double?)r.DistanceInMiles,
                            Latitude = r.Latitude,
                            Longitude = r.Longitude
                        }).ToList(),
                    AudioFiles = _context.SpotAudioFiles
                        .Where(f => f.SpotId == s.Id)
                        .Select(f => new AudioFileDto
                        {
                            id = f.Id,
                            FileName = f.FileName,
                            FilePath = f.FilePath,
                            Duration = f.Duration,
                            Size = f.Size,
                            Type = f.Type
                        }).ToList()
                }).ToListAsync();

            var result = new CampaignDetailsDto
            {
                Campaign = new CampaignDto
                {
                    id = campaign.Id,
                    CampaignName = campaign.CampaignName,
                    CostType = campaign.CostType,
                    CostValue = campaign.Cost,
                    StartDate = campaign.StartDate,
                    EndDate = campaign.EndDate,
                    NoExpiration = campaign.NoExpiration,
                    MaxImpressions = campaign.MaxImpressions,
                    StationId = campaign.StationId,
                    IsPreRoll = campaign.IsPreRoll,
                    IsMidRoll = campaign.IsMidRoll
                },
                Client = client == null ? null : new CampaignClientDto
                {
                    id = client.Id,
                    ClientName = client.ClientName,
                    ContactName = client.ContactName,
                    Email = client.Email,
                    PhoneNumber = client.PhoneNumber,
                    Address = client.Address
                },
                Option = option == null ? null : new CampaignOptionDto
                {
                    id = option.Id,
                    DestinationUrl = option.DestinationUrl,
                    IsActive = option.IsActive
                },
                Spots = spots
            };

            return new ResponseData
            {
                StatusCode = 200,
                Message = "Campaign fetched successfully.",
                Entity = result
            };
        }
		public async Task<ResponseData> GetSpotDataAsync(double lat1, double lon1, double lat2, double lon2, double radiusInMiles)
		{
			const double R = 3958.8; // Earth radius in miles

			double dLat = ToRadians(lat2 - lat1);
			double dLon = ToRadians(lon2 - lon1);

			double a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
					   Math.Cos(ToRadians(lat1)) * Math.Cos(ToRadians(lat2)) *
					   Math.Sin(dLon / 2) * Math.Sin(dLon / 2);

			double c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));

			double distance = R * c;

			string message = distance <= radiusInMiles
				? "Location within allowed location"
				: "Location outside allowed location";

			return new ResponseData
			{
				StatusCode = 200,
				Message = message,
				Entity = "result"
			};
		}
        public async Task<bool> GetSpotData(double lat1, double lon1, double lat2, double lon2, double radiusInMiles)
        {
            const double R = 3958.8; // Earth radius in miles

            double dLat = ToRadians(lat2 - lat1);
            double dLon = ToRadians(lon2 - lon1);

            double a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
                       Math.Cos(ToRadians(lat1)) * Math.Cos(ToRadians(lat2)) *
                       Math.Sin(dLon / 2) * Math.Sin(dLon / 2);

            double c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));

            double distance = R * c;

            bool res = distance <= radiusInMiles
                ? true
                : false;
            return res;
            
        }
        public async Task<ResponseData> GetSelectedStationAsync(string UserId , CancellationToken cancellationToken)
        {
            ResponseData response = new ResponseData()
            {
                StatusCode = 201,
                Message = "Stations not found"
            };
            var stations = await _context.AspNetUsersStation.Where(x => x.UserId == UserId && x.IsActive == true).Select(x=>x.StationId).ToListAsync();
            if (stations.Count>0)
            {
                response.StatusCode = 200;
                response.Message = "Stations found successfully";
                response.Entity = stations;
            }
            return response;
        }
        private double ToRadians(double angle)
		{
			return angle * Math.PI / 180.0;
		}

        public async Task<List<object>> GetCampaignsStatus(List<int> stationIds, CancellationToken cancellationToken)
        {
            var activeCampaigns = await _context.Campaign
                .Where(c => stationIds.Contains((int)c.StationId) && c.IsActive)
                .Select(c => c.StationId)
                .Distinct()
                .ToListAsync(cancellationToken);

            var result = stationIds
                .Select(id => new
                {
                    StationId = id,
                    HasActive = activeCampaigns.Contains(id)
                })
                .Cast<object>()
                .ToList();

            return result;
        }

    }

}
