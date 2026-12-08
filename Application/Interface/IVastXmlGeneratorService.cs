using Application.Wrappers;

namespace Application.Interface
{
    public interface IVastXmlGeneratorService
    {
        Task<VastResponse> GenerateVastXmlAccordingVersionAsync(string HostedUrl, bool IsAudio, string FilePath, string Version, CancellationToken cancellationToken);
    }
}