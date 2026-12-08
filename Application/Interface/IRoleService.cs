using Application.Wrappers;

namespace Application.Interface
{
    public interface IRoleService
    {
        Task<ResponseData> GetRolesAsync(int flag,CancellationToken cancellationToken);
    }
}