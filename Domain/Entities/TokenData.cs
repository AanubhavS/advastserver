namespace Domain.Entities
{
    public class TokenData
    {
        public long Id { get; set; }
        public string UserId { get; set; }
        public string? RoleId { get; set; }
        public string TokenValue { get; set; }
        public bool IsExpired { get; set; } = false;
        public DateTime CreatedOn { get; set; } = DateTime.Now;
    }
}
