using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Wrappers
{
    public class KeyValResponse
    {
        public int Id { get; set; }
        public string Name { get; set; }
    }
	public class KeyValResponseChecked
	{
		public int Id { get; set; }
		public string Name { get; set; }
		public bool Checked { get; set; } = false;
	}
}
