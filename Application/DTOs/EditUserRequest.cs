using System.ComponentModel.DataAnnotations;

namespace Application.DTOs
{
    public class EditUserRequest
    {
        public string Id { get; set; }
        [Required(ErrorMessage = "FirstName is required")]
        public string FirstName { get; set; }
        [Required(ErrorMessage = "LastName is required")]
        public string LastName { get; set; }
        [Required(ErrorMessage = "UserName is required")]
        public string UserName { get; set; }
        [Required(ErrorMessage = "EmailAddress is required")]
        public string EmailAddress { get; set; }
        [Required(ErrorMessage = "PhoneNumber is required")]
        public string PhoneNumber { get; set; }
        [Required(ErrorMessage = "User Role is required")]
        public string UserRole { get; set; }
        public string? Address { get; set; }
        public string? City { get; set; }
        public string? State { get; set; }
        public string? ZipCode { get; set; }
        public Guid? UserGroup { get; set; }
        public List<int> StationIds { get; set; } = new();

    }
}
