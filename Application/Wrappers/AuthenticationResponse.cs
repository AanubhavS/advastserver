namespace Application.DTOs
{
    public class AuthenticationResponse
    {
        public string Id { get; set; }
        public string UserName { get; set; }
        public string Email { get; set; }
        public List<string> Roles { get; set; }
        public bool IsVerified { get; set; }
        public string JwToken { get; set; }
        public string LoginFrom { get; set; } = "User";
    }
}
