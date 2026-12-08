namespace Application.DTOs
{
    public class GroupRoleRequest
    {
        public Guid? Id { get; set; }
        public string Name { get; set; }
        public bool AllowPodcast { get; set; }
        public bool AllowStream { get; set; }
        public bool AllowInternalAdManagement { get; set; }
    }
    public class RoleRequest
    {
        public string? Id { get; set; }
        public string Name { get; set; }
    }
}