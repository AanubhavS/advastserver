using Application.DTOs;
using Application.Wrappers;


namespace Application.Interface
{
    public interface IAccountService
    {
        Task<ResponseData> AuthenticateAdminAsync(AuthenticationRequest request);
        Task<ResponseData> AuthenticateUserAsync(AuthenticationRequest request);
        Task<ResponseData> CreateUserAsync(RegisterRequest registerRequest, CancellationToken cancellationToken);
        Task<ResponseData> ChangeUserPasswordByAdminAsync(string UserId, string Password, CancellationToken cancellationToken);
        Task<ResponseData> RemoveUser(string UserId, CancellationToken cancellationToken);
        Task<ResponseData> AddUpdateLevelAsync(RoleRequest request, CancellationToken cancellationToken);
        Task<ResponseData> GetLevelDetailsByIdAsync(string RoleId);
        Task<ResponseData> DeleteLevelAsync(string LevelId, bool IsForce);
    }
}