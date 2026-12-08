$(document).ready(function () {
    debugger;
    const apiConnection = getAPIConnection();
    const fullUrl = window.location.href;  // Get current page URL
    const baseUrl = getBaseUrl(fullUrl);
    function getBaseUrl(url) {
        const parsedUrl = new URL(url);
        return `${parsedUrl.protocol}//${parsedUrl.hostname}${parsedUrl.port ? ':' + parsedUrl.port : ''}`;
    }
    const mediaPlayerUrl = `${baseUrl}/Music/summer_gadget_sale.mp4`;
    console.log(mediaPlayerUrl);

    $('#btnGetXml').click(function () {
        const mediaType = $('#mediaType').val();
        const vastVersion = $('#vastVersion').val();
        const isAudio = mediaType === 'audio';
        $('#copySection').addClass('d-none');
        $.ajax({
            url: `${apiConnection}api/OpenAccess/GenerateVastXmlAccordingVersion?Version=${vastVersion}&IsAudio=${isAudio}`,
            type: 'GET',
            success: function (res) {
                if (res.IsSuccess) {
                    $('#copySection').removeClass('d-none');
                    $('#xmlContent').val(res.XmlContent);

                    const parser = new DOMParser();
                    const xmlDoc = parser.parseFromString(res.XmlContent, "text/xml");
                    const mediaFileNode = xmlDoc.querySelector("MediaFile");
                    const mediaUrl = mediaFileNode ? mediaFileNode.textContent.trim() : null;

                    if (mediaType === 'video') {
                        $('#audioPlayer').hide();
                        $('#videoPlayer').show().attr('src', mediaUrl)[0].load();
                        $('#videoPlayer')[0].play(); // Auto-play video
                    } else {
                        $('#videoPlayer').hide();
                        $('#audioPlayer').show().attr('src', mediaUrl)[0].load();
                        $('#audioPlayer')[0].play(); // Auto-play audio
                    }
                } else {
                    alert('Failed to generate XML: ' + res.Message);
                }
            },
            error: function (err) {
                alert('Error fetching XML content.');
            }
        });
    });

    $('#btnCopyXml').click(function () {
        const tempTextarea = $('<textarea>');
        $('body').append(tempTextarea);
        tempTextarea.val($('#xmlContent').val()).select();
        document.execCommand('copy');
        tempTextarea.remove();

        $(this).text('Copied!');
        setTimeout(() => {
            $(this).text('Copy XML Content');
        }, 2000);
    });
});