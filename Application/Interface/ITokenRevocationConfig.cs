namespace Application.Interface
{
    public interface ITokenRevocationConfig
    {
        Task<bool> RevokeToken(string token);
        Task<bool> IsTokenRevoked(string token);
    }
}
