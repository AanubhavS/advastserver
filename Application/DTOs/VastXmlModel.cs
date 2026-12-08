using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.DTOs
{
	public class VastXmlModel
	{
		public string Version { get; set; }
		public List<XmlMediaDetail> MediaDetail { get; set; } = new();
	}
	public class XmlMediaDetail
	{
		public string mediaType { get; set; }
		public string filePath { get; set; }
		public string duration { get; set; }
		public string AdTitle { get; set; }
	}
}
