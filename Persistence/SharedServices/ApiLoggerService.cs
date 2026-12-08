using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Application.Interface;
using Domain.Entities;
using Persistence.Context;

namespace Persistence.SharedServices
{
    public class ApiLoggerService
    {
        private readonly IAdServerDbContext _context;

        public ApiLoggerService(IAdServerDbContext context)
        {
            _context = context;
        }

        public async Task LogAsync(ApiCallLog log)
        {
            try
            {
                _context.ApiCallLogs.Add(log);
                await _context.SaveChangesAsync();
            }
            catch (Exception ex)
            {
                // Optionally log to file or console since DB logging failed
                Console.WriteLine($"Logging failed: {ex.Message}");
            }
        }
    }

}
