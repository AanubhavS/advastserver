using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities
{
    public class AspNetUsersStation
    {
        public Guid Id { get; set; }
        public string UserId { get; set; }
        public int? StationId { get; set; }
        public bool IsActive { get; set; } = true;
    }
}
