using System.Net;

public class FtpService
{
    private readonly string _ftpHost = "cast1.streamkast.co";
    private readonly int _ftpPort = 2121;
    private readonly string _ftpUser = "ftp_1";
    private readonly string _ftpPassword = "@jx2tYFshg$Q";

    public async Task<string?> UploadFileAsync(string localFilePath, CancellationToken cancellationToken)
    {
        try
        {
            string remoteFileName = Path.GetFileName(localFilePath);
            string uri = $"ftp://{_ftpHost}:{_ftpPort}/{remoteFileName}";

            var request = (FtpWebRequest)WebRequest.Create(uri);
            request.Method = WebRequestMethods.Ftp.UploadFile;
            request.Credentials = new NetworkCredential(_ftpUser, _ftpPassword);
            request.EnableSsl = false;
            request.UseBinary = true;
            request.KeepAlive = false;

            using (var fileStream = File.OpenRead(localFilePath))
            using (var requestStream = await request.GetRequestStreamAsync())
            {
                await fileStream.CopyToAsync(requestStream, cancellationToken);
            }

            using var response = (FtpWebResponse)await request.GetResponseAsync();
            if (response.StatusCode == FtpStatusCode.ClosingData)
            {
                return uri;
            }

            // Upload failed - log or return null
            return null;
        }
        catch (Exception ex)
        {
            // You can optionally log this error here
            Console.WriteLine($"FTP upload error: {ex.Message}");
            return null;
        }
    }

}
