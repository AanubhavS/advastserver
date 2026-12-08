using Application.DTOs;
using Application.Wrappers;

namespace Application.Interface
{
    public interface IGroupServices
    {
        Task<ResponseData> GetGroupListAsync(CancellationToken cancellationToken);
        Task<ResponseData> GetGroupDetailsByIdAsync(Guid GroupId);
        Task<ResponseData> DeleteGroup(Guid GroupId);
        Task<ResponseData> AddUpdateGroup(GroupRoleRequest request);
        

    }
}