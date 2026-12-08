using Application.Interface;
using Microsoft.EntityFrameworkCore;

namespace Persistence.SharedServices
{
    public class TokenRevocationConfig : ITokenRevocationConfig
    {
        private readonly IAdServerDbContext _context;
        public TokenRevocationConfig(IAdServerDbContext context)
        {
            _context = context;
        }
        public async Task<bool> RevokeToken(string token)
        {
            if (string.IsNullOrEmpty(token))
                return false;
            var tokenData = await _context.TokenData.FirstOrDefaultAsync(t => t.TokenValue == token);
            if (tokenData == null)
                return false;

            if (tokenData.IsExpired)
                return false;
            tokenData.IsExpired = true;
            try
            {
                await _context.SaveChangesAsync();
                return true;
            }
            catch (Exception)
            {
                return false;
            }
        }
        public async Task<bool> IsTokenRevoked(string token)
        {
            if (string.IsNullOrEmpty(token))
                return false;
            var tokenData = await _context.TokenData.FirstOrDefaultAsync(t => t.TokenValue == token);
            if (tokenData == null)
                return true;
            return tokenData.IsExpired;
        }
    }
}