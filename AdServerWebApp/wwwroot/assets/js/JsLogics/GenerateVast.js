$(document).ready(function () {
    const apiConnection = getAPIConnection();
    const jwtToken = localStorage.getItem('Token');

    // Initializing xml generated container and download and close button for container.
    const outputWrapper = $('#vastOutputWrapper');
    const output = $('#vastOutput');
    const downloadBtn = $('<button>', {
        class: 'btn btn-success btn-sm mt-2 me-2',
        text: 'Download XML',
        css: { display: 'none' },
        id: 'downloadXmlBtn'
    }).appendTo(outputWrapper);
    const closeBtn = $('<button>', {
        class: 'btn btn-outline-light btn-sm mt-2',
        text: 'Close',
        css: { display: 'none' },
        id: 'closeXmlBtn'
    }).appendTo(outputWrapper);

    const versionFieldMap = {
        "2.0": ["adSystem", "adTitle", "errorUrl", "impressionUrl", "trackingStartUrl"],
        "3.0": ["adSystem", "adTitle", "errorUrl", "impressionUrl", "trackingStartUrl", "skipOffset"], // ← include skipOffset
        "4.0": ["adSystem", "adTitle", "errorUrl", "impressionUrl", "trackingStartUrl", "skipOffset", "advertiser"],
        "4.1": ["adSystem", "adTitle", "errorUrl", "impressionUrl", "trackingStartUrl", "skipOffset", "advertiser"],
        "4.2": ["adSystem", "adTitle", "errorUrl", "impressionUrl", "trackingStartUrl", "skipOffset", "advertiser"]
    };

    const allFields = ["adSystem", "adTitle", "errorUrl", "impressionUrl", "trackingStartUrl", "skipOffset", "advertiser"];

    // Vast version change logic
    $('#vastVersion').on('change', function () {
        const version = $(this).val();
        const visibleFields = versionFieldMap[version] || [];

        // Reset and hide all dynamic input fields (excluding vastVersion itself)
        allFields.forEach(id => {
            const field = $(`#${id}`);
            field.val('').closest('.mb-3').hide();
        });

        // Show fields relevant to the selected version
        visibleFields.forEach(id => {
            const field = $(`#${id}`);
            field.closest('.mb-3').show();
        });

        // Media section logic
        const versionNumber = parseFloat(version);
        const showMedia = versionNumber >= 2.0;

        $('#mediaContainer').toggle(showMedia);
        $('#addMediaBtn').toggle(versionNumber > 2.0);

        // ⚠️ Keep only first media block, reset its inputs
        const firstBlock = $('#mediaContainer .media-block').first();
        $('#mediaContainer .media-block:gt(0)').remove(); // Remove others
        firstBlock.find('input').val(''); // Reset inputs

        // 🧼 Hide all remove buttons
        firstBlock.find('.remove-media-btn').hide();

        // Reset all form fields except version
        $('#vastForm').find('input:not(#vastVersion), textarea, select').not('#vastVersion').val('');

        // Hide XML container and buttons
        outputWrapper.hide();
        downloadBtn.hide();
        closeBtn.hide();
    }).trigger('change');


    // Add media button click event
    $('#addMediaBtn').on('click', function () {
        const clone = $('.media-block').first().clone();
        clone.find('input').val('');
        $('#mediaContainer').append(clone);
        updateRemoveButtons();
    });

    // Remove media button click event
    $('#mediaContainer').on('click', '.remove-media-btn', function () {
        if ($('.media-block').length > 1) {
            $(this).closest('.media-block').remove();
        }
        updateRemoveButtons();
    });

    // Auto-fetch duration, media type and set width, height (640, 360) default from remote media URL
    $('#mediaContainer').on('blur', '.media-url', function () {
        const url = $(this).val().trim();
        if (!isValidUrl(url)) return;

        const block = $(this).closest('.media-block');
        const durationInput = block.find('.media-duration');
        const mediaTypeInput = block.find('.media-type');
        const widthInput = block.find('.media-width');
        const heightInput = block.find('.media-height');

        // Default size
        widthInput.val("640");
        heightInput.val("360");

        const ext = url.split('.').pop().toLowerCase();
        if (ext === 'mp3' || ext === 'wav') mediaTypeInput.val('audio/mpeg');
        else if (ext === 'mp4' || ext === 'avi') mediaTypeInput.val('video/mp4');
        else mediaTypeInput.val('');

        const audio = document.createElement('audio');
        audio.src = encodeURI(url);
        audio.crossOrigin = "anonymous";
        audio.preload = "metadata";

        audio.addEventListener('loadedmetadata', () => {
            const durationSeconds = Math.floor(audio.duration || 0);
            const hh = String(Math.floor(durationSeconds / 3600)).padStart(2, '0');
            const mm = String(Math.floor((durationSeconds % 3600) / 60)).padStart(2, '0');
            const ss = String(durationSeconds % 60).padStart(2, '0');
            durationInput.val(`${hh}:${mm}:${ss}`);
        });
        audio.onerror = () => {
            durationInput.val('');
            durationInput.removeAttr('readonly');
            Swal.fire({
                icon: 'warning',
                title: 'Message',
                text: 'Duration could not be fetched automatically for the media. Please enter it manually.'
            });
        };
    });

    // Clear media fields when media URL is cleared
    $('#mediaContainer').on('keyup', '.media-url', function () {
        const url = $(this).val().trim();
        if (url === "") {
            const block = $(this).closest('.media-block');
            block.find('.media-duration').val('');
            block.find('.media-type').val('');
            block.find('.media-width').val('');
            block.find('.media-height').val('');
        }
    });

    // Handle form submission
    $('#vastForm').on('submit', async function (e) {
        e.preventDefault();

        const version = $('#vastVersion').val();

        const versionFieldMap = {
            "2.0": ["adSystem", "adTitle", "errorUrl", "impressionUrl", "trackingStartUrl"],
            "3.0": ["adSystem", "adTitle", "errorUrl", "impressionUrl", "trackingStartUrl", "skipOffset"],
            "4.0": ["adSystem", "adTitle", "errorUrl", "impressionUrl", "trackingStartUrl", "skipOffset", "advertiser"],
            "4.1": ["adSystem", "adTitle", "errorUrl", "impressionUrl", "trackingStartUrl", "skipOffset", "advertiser"],
            "4.2": ["adSystem", "adTitle", "errorUrl", "impressionUrl", "trackingStartUrl", "skipOffset", "advertiser"]
        };

        const inputData = {};
        ["vastVersion", "adSystem", "adTitle", "errorUrl", "impressionUrl", "trackingStartUrl", "skipOffset", "advertiser"]
            .forEach(field => {
                inputData[field] = getVal(field);
            });

        const fieldLabels = {
            adSystem: "Ad System",
            adTitle: "Ad Title",
            errorUrl: "Error URL",
            impressionUrl: "Impression URL",
            trackingStartUrl: "Tracking Start URL",
            skipOffset: "Skip Offset",
            advertiser: "Advertiser"
        };

        const requiredFields = versionFieldMap[version] || [];
        const missingFields = requiredFields.filter(f => f !== 'skipOffset' && !inputData[f]);

        if (missingFields.length > 0) {
            const missingFieldLabels = missingFields.map(f => fieldLabels[f] || f);
            Swal.fire({
                icon: 'warning',
                title: 'Missing Fields',
                html: `<p>Please fill the following required fields:</p><ul style="text-align:left;">${missingFieldLabels.map(f => `<li>${f}</li>`).join('')}</ul>`,
                confirmButtonColor: '#3085d6'
            });
            return;
        }

        // URL validation
        const urlFields = ["errorUrl", "impressionUrl", "trackingStartUrl"];
        const invalidUrls = urlFields.filter(f => inputData[f] && !isValidUrl(inputData[f]));

        if (invalidUrls.length > 0) {
            Swal.fire({
                icon: 'warning',
                title: 'Invalid URLs',
                text: `Please enter valid URL for: ${invalidUrls.map(f => fieldLabels[f] || f).join(", ")}`
            });
            return;
        }
        if (requiredFields.includes("skipOffset") && inputData.skipOffset && !isValidSkipOffset(inputData.skipOffset)) {
            Swal.fire({
                icon: 'Warning',
                title: 'Invalid Skip Offset',
                html: 'Skip Offset must be in <code>hh:mm:ss</code> format. Example: <b>00:00:05</b>',
                confirmButtonColor: '#dc3545'
            });
            return;
        }
        // Handle Media Blocks
        let mediaList = [];
        if (parseFloat(version) >= 2.0) {
            let hasError = false;
            let errorMessage = '';
            let errorHtml = '';
            let errorTitle = '';

            $('.media-block').each(function () {
                const block = $(this);
                const mediaFileUrl = block.find('.media-url').val().trim();
                const duration = block.find('.media-duration').val().trim();
                const mediaType = block.find('.media-type').val().trim();

                if (!mediaFileUrl || !duration || !mediaType) {
                    hasError = true;
                    errorTitle = 'Missing Media Fields';
                    errorHtml = 'Please complete all media fields.<br/><small> Enter a valid media URL to auto-fill Type & Duration.</small>';
                    return false;
                }

                if (!isValidUrl(mediaFileUrl)) {
                    hasError = true;
                    errorTitle = 'Invalid Media URL';
                    errorHtml = 'Please enter a valid Media File URL.';
                    return false;
                }

                if (!isValidSkipOffset(duration)) {
                    hasError = true;
                    errorTitle = 'Invalid Duration';
                    errorHtml = 'Duration must be in <code>hh:mm:ss</code> format. Example: <b>00:00:05</b>';
                    return false;
                }

                mediaList.push({
                    mediaFileUrl,
                    duration,
                    mediaType,
                    mediaWidth: "640",
                    mediaHeight: "360"
                });
            });

            if (hasError) {
                return Swal.fire({
                    icon: 'warning',
                    title: errorTitle,
                    html: errorHtml,
                    confirmButtonColor: '#dc3545'
                });
            }

        }

        inputData.ads = mediaList;

        try {
            const response = await fetch(apiConnection + "api/VastApi/GenerateVastXml", {
                method: 'POST',
                headers: {
                    'Authorization': 'Bearer ' + jwtToken,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(inputData)
            });

            const result = await response.json();

            if (response.ok && result.Status) {
                const xml = result.Xml;
                output.text(formatXml(xml));

                Swal.fire({
                    icon: 'success',
                    title: 'XML Generated',
                    text: 'VAST XML has been generated successfully.',
                    confirmButtonColor: '#28a745'
                });

                outputWrapper.show();
                downloadBtn.show();
                closeBtn.show();

                downloadBtn.off('click').on('click', () => {
                    const blob = new Blob([xml], { type: "application/xml" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `vast-tag-${Date.now()}.xml`;
                    a.click();
                    URL.revokeObjectURL(url);
                });
            } else {
                Swal.fire('Error', result.Message || 'Failed to generate XML.', 'error');
            }
        } catch (error) {
            console.error('Error generating XML:', error);
            Swal.fire('Error', 'Something went wrong. Please try again.', 'error');
        }
    });

    // Close button click event
    closeBtn.on('click', function () {
        outputWrapper.hide();
    });

    // Getting value for fields
    function getVal(id) {
        const el = $(`#${id}`);
        return el.length ? el.val().trim() : "";
    }

    // Check Url valid or not
    function isValidUrl(string) {
        try {
            new URL(string);
            return true;
        } catch (_) {
            return false;
        }
    }

    // Format xml data.
    function formatXml(xml) {
        const PADDING = "  ";
        let formatted = "";
        const lines = xml.replace(/>\s*</g, ">\n<").split("\n");
        let indent = 0;

        lines.forEach(line => {
            if (line.match(/^<\//)) indent--;
            formatted += PADDING.repeat(indent) + line + "\n";
            if (line.match(/^<[^!?\/].*[^\/]?>$/)) indent++;
        });

        return formatted;
    }

    // Show or hide remove button based upon number of media container
    function updateRemoveButtons() {
        const total = $('.media-block').length;
        $('.media-block').find('.remove-media-btn').toggle(total > 1);
    }

    //Reset button click event
    $('#vastForm').on('reset', function () {
        // ✅ Save the current version before reset clears it
        const selectedVersion = $('#vastVersion').val();

        setTimeout(() => {
            // ✅ Restore the version after native reset
            $('#vastVersion').val(selectedVersion);

            const visibleFields = versionFieldMap[selectedVersion] || [];

            // Reset and hide all fields except version
            allFields.forEach(id => {
                const field = $(`#${id}`);
                field.val('').closest('.mb-3').hide();
            });

            // Show required fields again
            visibleFields.forEach(id => {
                const field = $(`#${id}`);
                field.closest('.mb-3').show();
            });

            // Media container logic
            const versionNumber = parseFloat(selectedVersion);
            const showMedia = versionNumber >= 2.0;
            $('#mediaContainer').toggle(showMedia);
            $('#addMediaBtn').toggle(versionNumber > 2.0);

            // Keep only first media block
            const firstBlock = $('#mediaContainer .media-block').first();
            $('#mediaContainer .media-block:gt(0)').remove();
            firstBlock.find('input').val('');
            firstBlock.find('.remove-media-btn').hide();

            // Hide XML display
            outputWrapper.hide();
            downloadBtn.hide();
            closeBtn.hide();
        }, 0); // Delay to allow native reset to take effect
    });
    function isValidSkipOffset(value) {
        if (!value) return true; // Allow empty if optional
        return /^([0-9]{2}):([0-5][0-9]):([0-5][0-9])$/.test(value); // Strict hh:mm:ss format
    }
});
