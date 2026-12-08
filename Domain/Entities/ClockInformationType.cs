
using System.ComponentModel.DataAnnotations;

namespace Domain.Entities
{
    public class ClockInformationType
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [MaxLength(450)]
        public string InfoName { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.Now;

        public DateTime? UpdatedAt { get; set; }

        public bool IsActive { get; set; } = true;

        public bool IsDeleted { get; set; } = false;
    }
}
