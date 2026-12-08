using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;

namespace Application.DTOs
{
    public class AddAudioFileRequest
    {
        [Required(ErrorMessage = "Audio is required")]
        public IFormFile Audio { get; set; }
        [Required(ErrorMessage = "Duration is required")]
        public string Duration { get; set; }
    }
    public class SingleFileRequest
    {
        [Required(ErrorMessage = "File is required")]
        public IFormFile file { get; set; }
    }
    public class SingleStringRequest
    {
        [Required(ErrorMessage = "File path is required")]
        public string FilePath { get; set; }
    }
    public class XmlStringRequest
    {
        public string XmlContent { get; set; }
    }
}
