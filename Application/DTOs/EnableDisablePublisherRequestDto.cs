using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.DTOs
{
    public class EnableDisablePublisherRequestDto
    {
        public int id { get; set; }
        public bool isactive { get; set; }
    }
}
