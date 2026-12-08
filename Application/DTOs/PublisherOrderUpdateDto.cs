using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.DTOs
{
    public class PublisherOrderUpdateDto
    {
        public int Id { get; set; }
        public int Order { get; set; }
    }
    public class PublisherOrderListForm
    {
        public List<PublisherOrderUpdateDto> Publishers { get; set; } = new();
    }
}
