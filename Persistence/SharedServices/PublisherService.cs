using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Application.DTOs;
using Application.Interface;
using Application.Wrappers;
using Azure.Core;
using Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Persistence.SharedServices
{
    public class PublisherService : IPublisherService
    {
        private readonly IAdServerDbContext _context;
        public PublisherService(IAdServerDbContext context)
        {
            _context = context;
        }
        public async Task<ResponseData> AddNewPublisherAsync(string name, int stationId, CancellationToken cancellationToken)
        {
            ResponseData responseData = new();
            responseData.StatusCode = 201;
            responseData.Message = "Publisher already exist";
            var checkByName = await _context.Publishers.Where(x => x.Name == name).FirstOrDefaultAsync();
            if (checkByName == null)
            {
                int maxOrder = await _context.Publishers.MaxAsync(x => x.PublisherOrder, cancellationToken) ?? 0;
                Publishers add = new Publishers();
                add.Name = name;
                add.PublisherOrder = maxOrder + 1;
                await _context.Publishers.AddAsync(add);
                await _context.SaveChangesAsync();
                responseData.StatusCode = 200;
                responseData.Message = "Publisher saved successfully";
            }
            return responseData;
        }
        public async Task<ResponseData> GetAllPublisherAsync(CancellationToken cancellationToken)
        {
            ResponseData responseData = new ResponseData();
            responseData.StatusCode = 201;
            responseData.Message = "Publisher not found";

            var publishers = await _context.Publishers.OrderBy(p => p.PublisherOrder).ToListAsync();
            if (publishers != null && publishers.Any())
            {
                responseData.StatusCode = 200;
                responseData.Message = "Publisher found";
                responseData.Entity = publishers;
            }

            return responseData;
        }
        public async Task<ResponseData> GetAllInitializationTypeAsync(CancellationToken cancellationToken)
        {
            ResponseData responseData = new ResponseData();
            responseData.StatusCode = 201;
            responseData.Message = "Initialization Type not found";
            var initializationTypes = await _context.InitializationType.Where(x => x.IsActive == true).ToListAsync();
            if (initializationTypes != null && initializationTypes.Any())
            {
                responseData.StatusCode = 200;
                responseData.Message = "Initialization Type found";
                responseData.Entity = initializationTypes;
            }
            return responseData;
        }
        public async Task<ResponseData> GetTimeUnitsAsync(CancellationToken cancellationToken)
        {
            ResponseData responseData = new ResponseData();
            responseData.StatusCode = 201;
            responseData.Message = "Time not found";
            var timeunits = await _context.TimeUnits.OrderBy(t => t.Id).ToListAsync();
            if (timeunits != null && timeunits.Any())
            {
                responseData.StatusCode = 200;
                responseData.Message = "Time found";
                responseData.Entity = timeunits;
            }
            return responseData;
        }
        public async Task<ResponseData> EnableDisablePublisherAsync(EnableDisablePublisherRequestDto request, CancellationToken cancellationToken)
        {
            ResponseData responseData = new ResponseData
            {
                StatusCode = 201,
                Message = "Publisher not found"
            };

            var selectedPublisher = await _context.Publishers
                .FirstOrDefaultAsync(x => x.Id == request.id, cancellationToken);

            if (selectedPublisher != null)
            {
                if (request.isactive)
                {
                    // Disable all other publishers
                    var allOtherPublishers = await _context.Publishers
                        .Where(x => x.Id != request.id && x.IsActive == true)
                        .ToListAsync(cancellationToken);

                    foreach (var pub in allOtherPublishers)
                    {
                        pub.IsActive = false;
                    }

                    // Enable selected publisher
                    selectedPublisher.IsActive = true;
                }
                else
                {
                    // Just disable selected publisher
                    selectedPublisher.IsActive = false;
                }

                await _context.SaveChangesAsync();

                responseData.StatusCode = 200;
                responseData.Message = request.isactive
                    ? "Publisher enabled successfully, others disabled"
                    : "Publisher disabled successfully";
            }

            return responseData;
        }

        public async Task<ResponseData> CreateOrUpdateInsertionConfigurationAsync(AdInsertionConfigurationRequestDto request, CancellationToken cancellationToken)
        {
            ResponseData responseData = new ResponseData();
            responseData.StatusCode = 201;
            responseData.Message = "Something went wrong";
            var CheckById = await _context.AdInsertionConfiguration.Where(x => x.Id == request.Id).FirstOrDefaultAsync();
            if (CheckById == null)
            {
                AdInsertionConfiguration add = new AdInsertionConfiguration();
                add.EnablePreRoll = request.EnablePreRoll;
                add.MaxPreRollDuration = request.MaxPreRollDuration;
                add.MaxPreRollDurationUnitId = request.MaxPreRollDurationUnitId;
                add.PreventAdditionalPreRolls = request.PreventAdditionalPreRolls;
                add.PreventPreRollUnitId = request.PreventPreRollUnitId;
                add.EnableMidRoll = request.EnableMidRoll;
                add.InitializationTypeId = request.InitializationTypeId;
                add.StartMetaDataText = request.StartMetaDataText;
                add.StopMetaDataText = request.StopMetaDataText;
                add.FromMetadataUnitId = request.FromMetadataUnitId;
                add.StopSetDuration = request.StopSetDuration;
                add.PadStartTime = request.PadStartTime;
                add.CreatedAt = DateTime.UtcNow;
                add.StationId = request.StationId;
                _context.AdInsertionConfiguration.Add(add);
                await _context.SaveChangesAsync();
                responseData.StatusCode = 200;
                responseData.Message = "Saved Successfully";
            }
            else
            {
                CheckById.EnablePreRoll = request.EnablePreRoll;
                CheckById.MaxPreRollDuration = request.MaxPreRollDuration;
                CheckById.MaxPreRollDurationUnitId = request.MaxPreRollDurationUnitId;
                CheckById.PreventAdditionalPreRolls = request.PreventAdditionalPreRolls;
                CheckById.PreventPreRollUnitId = request.PreventPreRollUnitId;
                CheckById.EnableMidRoll = request.EnableMidRoll;
                CheckById.InitializationTypeId = request.InitializationTypeId;
                CheckById.StartMetaDataText = request.StartMetaDataText;
                CheckById.StopMetaDataText = request.StopMetaDataText;
                CheckById.FromMetadataUnitId = request.FromMetadataUnitId;
                CheckById.StopSetDuration = request.StopSetDuration;
                CheckById.PadStartTime = request.PadStartTime;
                CheckById.UpdatedAt = DateTime.UtcNow;
				CheckById.StationId = request.StationId;
				_context.AdInsertionConfiguration.Update(CheckById);
                await _context.SaveChangesAsync();
                responseData.StatusCode = 200;
                responseData.Message = "Saved Successfully";

            }
            return responseData;
        }
        public async Task<ResponseData> GetAdInsertionConfigurationAsync(int StationId, CancellationToken cancellationToken)
        {
            ResponseData responseData = new ResponseData();
            responseData.StatusCode = 200;
            responseData.Message = "No record found";
            var configurationdata = await _context.AdInsertionConfiguration.FirstOrDefaultAsync(x=> x.StationId == StationId);
            if (configurationdata != null)
            {
                var metadataunitname = await _context.TimeUnits.Where(x => x.Id == configurationdata.FromMetadataUnitId).Select(x => x.Name).FirstOrDefaultAsync();
                var data = new AdInsertionConfigurationResponse
                {
                    Id = configurationdata.Id,
                    EnablePreRoll = configurationdata.EnablePreRoll,
                    MaxPreRollDuration = configurationdata.MaxPreRollDuration,
                    MaxPreRollDurationUnitId = configurationdata.MaxPreRollDurationUnitId,
                    PreventAdditionalPreRolls = configurationdata.PreventAdditionalPreRolls,
                    PreventPreRollUnitId = configurationdata.PreventPreRollUnitId,
                    EnableMidRoll = configurationdata.EnableMidRoll,
                    InitializationTypeId = configurationdata.InitializationTypeId,
                    StartMetaDataText = configurationdata.StartMetaDataText,
                    StopMetaDataText = configurationdata.StopMetaDataText,
                    FromMetadataUnitId = configurationdata.FromMetadataUnitId,
                    FormMetadataUnitName = metadataunitname,
                    StopSetDuration = configurationdata.StopSetDuration,
                    PadStartTime = configurationdata.PadStartTime,
                    CreatedAt = configurationdata.CreatedAt,
                    UpdatedAt = configurationdata.UpdatedAt,
					StationId = configurationdata.StationId
                };
                responseData.Message = "Record Found";
                responseData.Entity = data;
            }
            return responseData;
        }
        public async Task<ResponseData> EditPublisherAsync(EditPublisherRequestDto request, CancellationToken cancellationToken)
        {
            ResponseData responseData = new ResponseData();
            responseData.StatusCode = 200;
            var checkById = await _context.PublisherStationAndChannel.Where(x => x.StationId == request.StationId && x.PublisherId == request.Id).FirstOrDefaultAsync(cancellationToken);
            if (checkById != null)
            {
                checkById.ChannelId = request.ChannelId ?? 0;
                checkById.StationId = request.StationId ?? 0;
                checkById.PublishersMetadata = request.PublishersMetadata ?? string.Empty;
                responseData.Message = "Publisher updated successfully";
            }
            else
            {
                var publisher = new PublisherStationAndChannel
                {
                    PublisherId = request.Id,
                    ChannelId = request.ChannelId ?? 0,
                    StationId = request.StationId ?? 0,
                    PublishersMetadata = request.PublishersMetadata ?? string.Empty
                };
                await _context.PublisherStationAndChannel.AddAsync(publisher, cancellationToken);
                responseData.Message = "Publisher added successfully";
            }
            await _context.SaveChangesAsync();
            responseData.StatusCode = 200;
            return responseData;
        }
        public async Task<ResponseData> GetPublisherByIdAsync(int id, int StationId, CancellationToken cancellationToken)
        {
            ResponseData responseData = new ResponseData();
            responseData.StatusCode = 201;
            responseData.Message = "Publisher not found";
            var checkById = await _context.PublisherStationAndChannel.Where(x => x.PublisherId == id && x.StationId == StationId).FirstOrDefaultAsync();
            if (checkById != null)
            {
                responseData.StatusCode = 200;
                responseData.Message = "publisher found successfully";
                responseData.Entity = checkById;
            }
            return responseData;
        }
        public async Task<ResponseData> UpdatePublisherOrderAsync(List<PublisherOrderUpdateDto> request, CancellationToken cancellationToken)
        {
            ResponseData responseData = new ResponseData();

            if (request == null || !request.Any())
            {
                responseData.StatusCode = 400;
                responseData.Message = "No data received";
                return responseData;
            }

            foreach (var item in request)
            {
                var publisher = await _context.Publishers.FindAsync(item.Id);
                if (publisher != null)
                {
                    publisher.PublisherOrder = item.Order;
                }
            }

            await _context.SaveChangesAsync();

            responseData.StatusCode = 200;
            responseData.Message = "Publisher order updated successfully";
            return responseData;
        }

    }
}
