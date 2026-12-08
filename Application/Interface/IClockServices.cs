using Application.DTOs;
using Application.Wrappers;
using Domain.Entities;
namespace Application.Interface
{
    public interface IClockServices
    {
        Task<ResponseData> SaveClockSettingsAsync(SaveClockSettingRequest request, CancellationToken cancellationToken);
        Task<ResponseData> GetSaveClockSettingAync(string userId, CancellationToken cancellationToken);
        Task<ResponseData> ResetClockSettingsAsync(string userId, CancellationToken cancellationToken);
        Task<ResponseData> GetInformationTypeAsync(CancellationToken cancellationToken);
        Task<List<ListenerHistory>> GetConnectionAsync(string channelName, CancellationToken cancellationToken);

	}
}
