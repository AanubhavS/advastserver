using Application.Enums;
using Application.Interface;
using Application.Wrappers;
using System.Xml.Linq;

namespace Persistence.SharedServices
{
    public class VastXmlGeneratorService : IVastXmlGeneratorService
    {
        public async Task<VastResponse> GenerateVastXmlAccordingVersionAsync(string HostedUrl, bool IsAudio, string FilePath, string Version, CancellationToken cancellationToken)
        {
            var response = new VastResponse();
            VastVersion vastVersion = Version switch
            {
                "2.0" => VastVersion.VAST_2_0,
                "3.0" => VastVersion.VAST_3_0,
                "4.0" => VastVersion.VAST_4_0,
                "4.1" => VastVersion.VAST_4_1,
                "4.2" => VastVersion.VAST_4_2,
                _ => VastVersion.VAST_4_2
            };

            try
            {
                string mediaFileUrl = $"{HostedUrl.TrimEnd('/')}/{FilePath.TrimStart('/')}";
                string mimeType = IsAudio ? "audio/mpeg" : "video/mp4";

                XDocument xdoc;

                switch (vastVersion)
                {
                    case VastVersion.VAST_2_0:
                        xdoc = GenerateVast2_0(mediaFileUrl, mimeType, Version);
                        break;
                    case VastVersion.VAST_3_0:
                        xdoc = GenerateVast3_0(mediaFileUrl, mimeType, Version);
                        break;
                    case VastVersion.VAST_4_0:
                    case VastVersion.VAST_4_1:
                    case VastVersion.VAST_4_2:
                        xdoc = GenerateVast4_x(mediaFileUrl, mimeType, Version);
                        break;
                    default:
                        xdoc = GenerateVast4_x(mediaFileUrl, mimeType, "4.2");
                        break;
                }

                string xmlString = xdoc.ToString();

                response.IsSuccess = true;
                response.Message = "VAST XML generated successfully.";
                response.XmlContent = "";
                response.StatusCode = 200;
            }
            catch (Exception ex)
            {
                response.IsSuccess = false;
                response.Message = $"Failed to generate VAST XML: {ex.Message}";
                response.StatusCode = 500;
            }

            return response;
        }

        private XDocument GenerateVast2_0(string mediaUrl, string mimeType, string version)
        {
            var vast = new XElement("VAST",
                new XAttribute("version", version),
                new XElement("Ad",
                    new XAttribute("id", "12345"),
                    new XElement("InLine",
                        new XElement("AdSystem", "MyAdServer"),
                        new XElement("AdTitle", "Sample Ad Title"),
                        new XElement("Creatives",
                            new XElement("Creative",
                                new XElement("Linear",
                                    new XElement("Duration", "00:00:30"),
                                    new XElement("MediaFiles",
                                        new XElement("MediaFile",
                                            new XAttribute("delivery", "progressive"),
                                            new XAttribute("type", mimeType),
                                            new XAttribute("width", "640"),
                                            new XAttribute("height", "360"),
                                            mediaUrl
                                        )
                                    )
                                )
                            )
                        )
                    )
                )
            );
            return new XDocument(new XDeclaration("1.0", "UTF-8", "yes"), vast);
        }

        private XDocument GenerateVast3_0(string mediaUrl, string mimeType, string version)
        {
            var vast = new XElement("VAST",
                new XAttribute("version", version),
                new XElement("Ad",
                    new XAttribute("id", "12345"),
                    new XElement("InLine",
                        new XElement("AdSystem", "MyAdServer"),
                        new XElement("AdTitle", "Sample Ad Title"),
                        new XElement("Error", "https://example.com/error"),
                        new XElement("Creatives",
                            new XElement("Creative",
                                new XElement("Linear",
                                    new XElement("Duration", "00:00:30"),
                                    new XElement("TrackingEvents",
                                        new XElement("Tracking", new XAttribute("event", "start"), "https://example.com/tracking/start")
                                    ),
                                    new XElement("MediaFiles",
                                        new XElement("MediaFile",
                                            new XAttribute("delivery", "progressive"),
                                            new XAttribute("type", mimeType),
                                            new XAttribute("width", "640"),
                                            new XAttribute("height", "360"),
                                            mediaUrl
                                        )
                                    )
                                )
                            )
                        )
                    )
                )
            );
            return new XDocument(new XDeclaration("1.0", "UTF-8", "yes"), vast);
        }

        private XDocument GenerateVast4_x(string mediaUrl, string mimeType, string version)
        {
            var vast = new XElement("VAST",
                new XAttribute("version", version),
                new XElement("Ad",
                    new XAttribute("id", "12345"),
                    new XElement("InLine",
                        new XElement("AdSystem", "MyAdServer"),
                        new XElement("AdTitle", "Sample Ad Title"),
                        new XElement("Error", "https://example.com/error"),
                        new XElement("AdVerifications",
                            new XElement("Verification",
                                new XAttribute("vendor", "ExampleVendor"),
                                new XElement("JavaScriptResource", "https://example.com/verification.js"),
                                new XElement("TrackingEvents",
                                    new XElement("Tracking", new XAttribute("event", "verificationNotExecuted"), "https://example.com/tracking/verification")
                                ),
                                new XElement("ExecutableResource", "https://example.com/executable")
                            )
                        ),
                        new XElement("Creatives",
                            new XElement("Creative",
                                new XElement("Linear",
                                    new XElement("Duration", "00:00:30"),
                                    new XElement("Icons",
                                        new XElement("Icon",
                                            new XAttribute("program", "SampleProgram"),
                                            new XAttribute("width", "50"),
                                            new XAttribute("height", "50"),
                                            new XAttribute("xPosition", "left"),
                                            new XAttribute("yPosition", "top"),
                                            new XElement("StaticResource", new XAttribute("creativeType", "image/png"), "https://example.com/icon.png"),
                                            new XElement("IconClicks",
                                                new XElement("IconClickThrough", "https://example.com/iconclick")
                                            )
                                        )
                                    ),
                                    new XElement("TrackingEvents",
                                        new XElement("Tracking", new XAttribute("event", "start"), "https://example.com/tracking/start")
                                    ),
                                    new XElement("MediaFiles",
                                        new XElement("MediaFile",
                                            new XAttribute("delivery", "progressive"),
                                            new XAttribute("type", mimeType),
                                            new XAttribute("width", "640"),
                                            new XAttribute("height", "360"),
                                            mediaUrl
                                        )
                                    )
                                )
                            )
                        )
                    )
                )
            );
            return new XDocument(new XDeclaration("1.0", "UTF-8", "yes"), vast);
        }
    }
}