namespace Domain.Entities
{
    public class AspNetUserUserGroup
    {
        public Guid Id { get; set; }  // Primary Key
        public string UserId { get; set; }  // Foreign Key to AspNetUsers
        public Guid UserGroupId { get; set; }  // Foreign Key to UserGroup
        public bool IsActive { get; set; } = true;  // Soft delete field (default to true)

    }

}
