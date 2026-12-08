using Application.Wrappers;

namespace Application.Interface
{
    public interface IGeoLocatorService
    {
        Task<GeoLocationResponse?> GetLocationAsync(string input, CancellationToken cancellationToken);
        Task<GeoResponseByLatLong?> GetLocationByLatLongAsync(double lat, double lon, CancellationToken cancellationToken);
        Task<SpotResponseData?> GetSpotByLocationAsync(int campaignId, decimal lat, decimal lon, CancellationToken cancellationToken);

    }
}
