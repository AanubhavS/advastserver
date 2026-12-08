using System.ComponentModel.DataAnnotations;

namespace Application.DTOs
{
    public class UpdateStreamServerRequest
    {
        [Required(ErrorMessage = "Id is required")]
        public int Id { get; set; }
        
        [Required(ErrorMessage = "ServerName is required")]
        public string ServerName { get; set; } = null!;
       
        [Required(ErrorMessage = "PortNumber is required")]
        public int PortNumber { get; set; }
        public bool IsActive { get; set; } = true;
        public bool IsDeleted { get; set; } = false;
    }
}
