using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Application.DTOs;
using Application.Wrappers;

namespace Application.Interface
{
    public interface IPublisherService
    {
        Task<ResponseData> GetAllPublisherAsync(CancellationToken cancellationToken);
        Task<ResponseData> GetAllInitializationTypeAsync(CancellationToken cancellationToken);
        Task<ResponseData> GetTimeUnitsAsync(CancellationToken cancellationToken);
        Task<ResponseData> EnableDisablePublisherAsync(EnableDisablePublisherRequestDto request, CancellationToken cancellationToken);
        Task<ResponseData> CreateOrUpdateInsertionConfigurationAsync(AdInsertionConfigurationRequestDto request, CancellationToken cancellationToken);
        Task<ResponseData> GetAdInsertionConfigurationAsync(int StationId, CancellationToken cancellationToken);
        Task<ResponseData> EditPublisherAsync(EditPublisherRequestDto request, CancellationToken cancellationToken);
        Task<ResponseData> GetPublisherByIdAsync(int id, int StationId, CancellationToken cancellationToken);
        Task<ResponseData> UpdatePublisherOrderAsync(List<PublisherOrderUpdateDto> request, CancellationToken cancellationToken);
        Task<ResponseData> AddNewPublisherAsync(string name, int stationId, CancellationToken cancellationToken);
    }
}
