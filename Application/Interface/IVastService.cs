using Application.DTOs;
using Application.Wrappers;

namespace Application.Interface
{
    public interface IVastService
    {
        //Task<VastResponse> GenerateVastXmlAsync(string hostedUrl, int publisherId, int campaignId, string VastVersion, int timeRange);
        Task<VastResponse> GenerateVastXmlAsync(string hostedUrl, int campaignId,  decimal lat, decimal lon, string vastVersion, bool @default,string xsdPath, CancellationToken cancellationToken, string clientIp = null);

        Task<List<KeyValResponse>> GetActivePublishersAsync();
        Task<List<KeyValResponse>> GetCampaignsByPublisherAsync(int publisherId);
        Task<List<KeyValResponse>> GetCampaigns();
        Task<List<VastApiLogResponse>> GetAllVastApiLogs(DateTime? date);
        Task<ResponseData> ValidateXmlFile(string filePath);
        Task<ResponseData> ValidateXmlFromStringAsync(string xmlContent);
        Task<string> BuildVastXmlAsync(VastRequestModel model);
        Task<VastBatchResponse> GenerateVastByMountAsync(string mountPoint, string clientIp, string vastVersion,
        bool isDefault, string hostedUrl, string vastPath, CancellationToken cancellationToken);
        Task<VastBatchResponse1> GenerateVastByMountNoFtpAsync(string mountPoint, string clientIp, string vastVersion,
        bool isDefault, string hostedUrl, string vastPath, CancellationToken cancellationToken);
        Task<VastBatchResponse2> GenerateVastByMountNoFtpLiteAsync(string mountPoint, string clientIp, string vastVersion,
        string hostedUrl, string vastPath, CancellationToken cancellationToken);
    }
}