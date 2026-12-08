using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities
{
    public class EpisodeMediaLink
    {
        public Guid Id { get; set; } = Guid.NewGuid();

        public int EpisodeId { get; set; }
        public Guid MediaId { get; set; }
      
    }
}
