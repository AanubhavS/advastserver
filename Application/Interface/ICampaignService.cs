using Application.DTOs;
using Application.Wrappers;

namespace Application.Interface
{
    public interface ICampaignService
    {
        Task<ResponseData> AddCampaignAsync(AddCampaignRequest request, CancellationToken cancellationToken);
        Task<ResponseData> AddClientAsync(AddClientRequest request, CancellationToken cancellationToken);
        Task<ResponseData> SaveAdditionalOptionsAsync(SaveAdditionalOptionsRequest request, CancellationToken cancellationToken);
        Task<ResponseData> CreateSpotStep1Async(CreateSpotStep1Request request, CancellationToken cancellationToken);
        Task<ResponseData> SaveSpotDetailsAsync(SaveSpotDetailsRequest model, CancellationToken cancellationToken);
        Task<ResponseData> GetAllCampaignsAsync(List<int>? stationid, string hostedUrl, CancellationToken cancellationToken);
        Task<ResponseData> DeleteCampaignAsync(int id, string hostedUrl, CancellationToken cancellationToken);
        Task<ResponseData> GetCampaignByIdAsync(int id);
        Task<ResponseData> GetSpotDataAsync(double lat1, double lon1, double lat2, double lon2, double radiusInKm);
        Task<List<object>> GetCampaignsStatus(List<int> stationIds, CancellationToken cancellationToken);
        Task<ResponseData> GetSelectedStationAsync(string UserId, CancellationToken cancellationToken);

    }

}
