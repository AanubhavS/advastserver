using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Wrappers
{
    public class AdInsertionConfigurationResponse
    {
        public int Id { get; set; }
        public bool EnablePreRoll { get; set; }
        public int MaxPreRollDuration { get; set; }
        public int MaxPreRollDurationUnitId { get; set; }
        public int PreventAdditionalPreRolls { get; set; }
        public int PreventPreRollUnitId { get; set; }
        public bool EnableMidRoll { get; set; }
        public int? InitializationTypeId { get; set; }
        public string? StartMetaDataText { get; set; }
        public string? StopMetaDataText { get; set; }
        public int? FromMetadataUnitId { get; set; }
        public string? FormMetadataUnitName { get; set; }
        public int StopSetDuration { get; set; }
        public int PadStartTime { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
		public int StationId { get; set; }
	}
}
