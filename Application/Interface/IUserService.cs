using Application.DTOs;
using Application.Wrappers;

namespace Application.Interface
{
    public interface IUserService
    {
        Task<ResponseData> GetUserSettingsListAsync(string userName, CancellationToken cancellationToken);
        Task<ResponseData> GetUserDetailsByIdAsync(string userId);
        Task<ResponseData> UpdateUserDetailsByIdAsync(EditUserRequest request, CancellationToken cancellationToken);
		Task<ResponseData> GetGroupDetailsByIdAsync(Guid? userId, int StationId);
	}
}