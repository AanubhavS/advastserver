using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;

namespace Application.DTOs
{
    public class UploadMonetizeCsvRequest
    {
        public IFormFile File { get; set; }
        public bool OverrideExisting { get; set; } = false;
    }
}
