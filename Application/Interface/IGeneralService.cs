using Application.DTOs;
using Application.Wrappers;

namespace Application.Interface
{
    public interface IGeneralService
    {
        Task<ResponseData> GetGeoLocationFromIpAsync(string ip, CancellationToken cancellationToken);
        Task<ResponseData> GetShowTypeAsync(CancellationToken cancellationToken);
        Task<ResponseData> AddUpdateShowAsync(AddShowRequest request, CancellationToken cancellationToken);
        Task<ResponseData> GetShowsListAsync(ShowFilterRequestModel request, string hostedUrl, CancellationToken cancellationToken);
        Task<ResponseData> GetShowByIdAsync(int ShowId, string hostedUrl, CancellationToken cancellationToken);
        Task<ResponseData> AddEpisodeAsync(AddEpisodeRequest request, CancellationToken cancellationToken);
        #region Rishi
        Task<ResponseData> GetEpisodesByShowIdAsync(int showId, string hostedUrl, CancellationToken cancellationToken);
        Task<ResponseData> DeleteEpisodeAsync(int showId, string hostedUrl, CancellationToken cancellationToken);
        Task<ResponseData> GetEpisodeByIdAsync(int EpisodeId, string hostedUrl, CancellationToken cancellationToken);
        Task<ResponseData> GetMountPointsAll(CancellationToken cancellationToken);
        Task<ResponseData> GetSoundExchangeData(DateTime startDate, DateTime endDate, string searchType,
         string searchValues, CancellationToken cancellationToken);
        Task<ResponseData> GetMountPointsLive(CancellationToken cancellationToken);
        #endregion Rishi
        #region Disha
        Task<ResponseData> AddStreamServerAsync(AddStreamServerRequest request, CancellationToken cancellationToken);
		#endregion Rishi
		#region Disha
		Task<ResponseData> GetStreamServerListAsync(CancellationToken cancellationToken);
        Task<ResponseData> GetStreamServerByIdAsync(int StreamServerId, CancellationToken cancellationToken);
        Task<ResponseData> UpdateStreamServerAsync(UpdateStreamServerRequest request, CancellationToken cancellationToken);
        Task<ResponseData> DeleteStreamServerAsync(int StreamServerId, CancellationToken cancellationToken);
        Task<ResponseData> AddAudioFileAsync(AddAudioFileRequest request, string folderPath, CancellationToken cancellationToken);
        Task<ResponseData> GetAudioFileAsync(CancellationToken cancellationToken);
        Task<ResponseData> DeleteAudioFileAsync(List<Guid> id, CancellationToken cancellationToken);
        Task<ResponseData> GetShowListByStationsAsync(int stationId, CancellationToken cancellationToken);
        Task<ResponseData> AddScheduleShowAsync(AddScheduleShowRequest request, CancellationToken cancellationToken);
        Task<ResponseData> GetScheduleShowByStationsAsync(int id, CancellationToken cancellationToken);
        Task<ResponseData> DeleteScheduleShowAsync(int id, CancellationToken cancellationToken);
        Task<ResponseData> UpdateScheduleShowAsync(UpdateScheduleShowRequest request, CancellationToken cancellationToken);
        Task<ResponseData> GetScheduleShowColorAsync(int showId, int channelId, int scheduleDay, CancellationToken cancellationToken);
        #endregion Disha
    }
}