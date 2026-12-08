using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Application.DTOs;
using Application.Wrappers;using Microsoft.AspNetCore.Http;

namespace Application.Interface
{
    public interface IMonetizeService
    {
        Task<ResponseData> GetShowsAsync(CancellationToken cancellationToken);
        Task<ResponseData> GetPublisherAsync(CancellationToken cancellationToken);
        Task<ResponseData> AddMonetizeAsync(AddMonetize add, string folderPath, CancellationToken cancellationToken);
        Task<ResponseData> GetMonetizeAsync(CancellationToken cancellationToken);
        Task<ResponseData> GetMonetizeByIdAsync(Guid id, CancellationToken cancellationToken);
        Task<(bool Success, bool Exists, string Message)> UploadCsvAsync(IFormFile file, bool overrideExisting, CancellationToken cancellationToken);
        Task<MonetizeReportResponse> GetStationReportAsync(List<string> stationNames, DateTime startDate, DateTime endDate);
    }
}