using Application.DTOs;
using Application.Wrappers;



namespace Application.Interface
{
	public interface IStationService
	{
		Task<ResponseData> GetServerDetails(int StationId);
		Task<ResponseData> MapServerToStation(ServerMapDTO model);

    }
}
