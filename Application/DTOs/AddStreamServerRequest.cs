using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.DTOs
{
    public class AddStreamServerRequest
    {
        [Required(ErrorMessage = "ServerName is required")]
        public string ServerName { get; set; } = null!;
      
        [Required(ErrorMessage = "PortNumber is required")]
        public int PortNumber { get; set; } 
        public bool IsActive { get; set; } = true;
        public bool IsDeleted { get; set; } = false;
    }
}
