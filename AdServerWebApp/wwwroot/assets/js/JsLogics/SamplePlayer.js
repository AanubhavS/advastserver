$(document).ready(function () {
    const apiConnection = getAPIConnection();
    const loadMediaBtn = document.getElementById("loadMediaBtn");
    const videoPlayer = document.getElementById("videoPlayer");
    const audioPlayer = document.getElementById("audioPlayer");
    const mediaTypeLabel = document.getElementById("mediaTypeLabel");
    const publisherSelect = document.getElementById("publisherSelect");
    const campaignSelect = document.getElementById("campaignSelect");
    const vastVer = document.getElementById("vastVersion");
    const btnCopyXml = document.getElementById("btnCopyXml");
    const btnNext = document.getElementById("btnNext");
    const btnPrev = document.getElementById("btnPrev");

    let xmlList = [];
    let currentIndex = 0;
    let originalVastXml = "";
    // Load publishers
    //fetch(apiConnection + 'api/VastApi/GetPublishers')
    //    .then(res => res.json())
    //    .then(data => {
    //        data.forEach(p => {
    //            const option = document.createElement("option");
    //            option.value = p.Id;
    //            option.textContent = p.Name;
    //            publisherSelect.appendChild(option);
    //        });
    //    });

    //publisherSelect.addEventListener("change", function () {
    //    const publisherId = this.value;
    //    campaignSelect.innerHTML = '<option value="">-- Select Campaign --</option>';
    //    campaignSelect.disabled = true;
    //    loadMediaBtn.disabled = true;

    //    if (!publisherId) return;

    //    fetch(`${apiConnection}api/VastApi/GetCampaignsByPublisher?publisherId=${publisherId}`)
    //        .then(res => res.json())
    //        .then(data => {
    //            data.forEach(c => {
    //                const option = document.createElement("option");
    //                option.value = c.Id;
    //                option.textContent = c.Name;
    //                campaignSelect.appendChild(option);
    //            });
    //            campaignSelect.disabled = false;
    //        });
    //});
    const allowedSuggestions = document.getElementById('addressSuggestions');
    const allowedInput = document.getElementById('addressInput');
    const allowedLat = document.getElementById('centerLat');
    const allowedLng = document.getElementById('centerLng');
    allowedInput.addEventListener('input', debounce(() => {
        fetchAddressSuggestions(allowedInput.value, allowedSuggestions, allowedInput, allowedLat, allowedLng);
    }, 400));
    function debounce(func, delay) {
        let timeout;
        return function (...args) {
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(this, args), delay);
        };
    }
    function fetchAddressSuggestions(query, listElement, inputElement, latElement, lngElement) {
        if (!query || query.length < 3) {
            listElement.innerHTML = '';
            return;
        }

        fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&addressdetails=1`)
            .then(response => response.json())
            .then(data => {
                listElement.innerHTML = '';
                data.slice(0, 5).forEach(item => {
                    const li = document.createElement('li');
                    li.className = 'list-group-item list-group-item-action';
                    li.textContent = item.display_name;
                    li.onclick = () => {
                        inputElement.value = item.display_name;
                        latElement.value = item.lat;
                        lngElement.value = item.lon;
                        listElement.innerHTML = '';
                    };
                    listElement.appendChild(li);
                });
            });
    }
    campaignSelect.addEventListener("change", function () {
        loadMediaBtn.disabled = !this.value;
    });
    fetch(`${apiConnection}api/VastApi/GetCampaigns`)
        .then(res => res.json())
        .then(data => {
            data.forEach(c => {
                const option = document.createElement("option");
                option.value = c.Id;
                option.textContent = c.Name;
                campaignSelect.appendChild(option);
            });
            campaignSelect.disabled = false;
        });
    loadMediaBtn.addEventListener("click", function () {
        $("#loader").show();
        resetMediaState();

        //const publisherId = publisherSelect.value;
        const campaignId = campaignSelect.value;
        const vastVersion = vastVer.value;
        //var timeRange = Number($('#timeRange').val());
        const lat = $('#centerLat').val();
        const lng = $('#centerLng').val();
        //if (isNaN(timeRange) || timeRange <= 0) {
        //    timeRange = 1;
        //}

        const useDefault = $('#defaultCheckbox').is(':checked');

        if (!campaignId || !vastVersion) {
            $("#loader").hide();
            Swal.fire({
                icon: 'warning',
                title: 'Missing Fields',
                text: 'Please select publisher, campaign and VAST version.'
            });
            return;
        }
        if (!lat || !lng) {
            $("#loader").hide();
            Swal.fire({
                icon: 'warning',
                title: 'Missing Fields',
                text: 'Please select a valid address.'
            });
            return;
        }

        const url = `${apiConnection}api/VastApi/GetPlayerXmlContent?campaignId=${campaignId}&lat=${lat}&lon=${lng}&vastVersion=${vastVersion}&default=${useDefault}`;

        $.ajax({
            url: url,
            type: "GET",
            success: function (response) {
                $("#loader").hide();
                $('#defaultCheckboxWrapper').addClass('d-none');
                if (response.IsSuccess && response.XmlContent?.length) {
                    console.log(response.XmlContent);
                    originalVastXml = response.XmlContent;
                    xmlList = extractAdsFromVast(originalVastXml);
                    currentIndex = 0;
                    playCurrentXml();
                    $('#defaultCheckboxWrapper').addClass('d-none');
                } else {
                    $('#defaultCheckboxWrapper').toggleClass('d-none', useDefault); // show if not using default
                    mediaTypeLabel.textContent = useDefault ? "❌ No media found, including default." : "⚠️ No media found. Try with default audio?";
                }
            },
            error: function (err) {
                console.error("Error loading VAST:", err);
                mediaTypeLabel.textContent = "❌ Failed to load media.";
                $('#defaultCheckboxWrapper').removeClass('d-none');
            }
        });
    });

    // Reset checkbox when address changes:
    $('#campaignSelect, #addressInput').on('change input', function () {
        $('#defaultCheckbox').prop('checked', false);
        $('#defaultCheckboxWrapper').addClass('d-none');
        resetMediaState();
    });

    btnNext.addEventListener("click", function () {
        currentIndex++;
        if (currentIndex < xmlList.length) {
            playCurrentXml();
        }
    });

    btnPrev.addEventListener("click", function () {
        if (currentIndex > 0) {
            currentIndex--;
            playCurrentXml();
        }
    });
    function extractAdsFromVast(vastXmlString) {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(vastXmlString, "text/xml");

        const vastRoot = xmlDoc.querySelector("VAST");
        const vastVersion = vastRoot?.getAttribute("version") || "3.0"; // fallback to 3.0

        const adNodes = xmlDoc.querySelectorAll("Ad");
        const ads = [];

        adNodes.forEach(adNode => {
            const vastWrapper = document.implementation.createDocument("", "", null);
            const vastElement = vastWrapper.createElement("VAST");
            vastElement.setAttribute("version", vastVersion);

            const importedAd = vastWrapper.importNode(adNode, true);
            vastElement.appendChild(importedAd);
            vastWrapper.appendChild(vastElement);

            const serializer = new XMLSerializer();
            const adXmlString = serializer.serializeToString(vastWrapper);
            ads.push(adXmlString);
        });

        return ads;
    }


    function playCurrentXml() {
        const currentXml = xmlList[currentIndex];
        $('#xmlContent').val(originalVastXml);
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(currentXml, "text/xml");

        const mediaFileNode = xmlDoc.querySelector("MediaFile");
        const mediaUrl = mediaFileNode?.textContent?.trim();
        const mediaType = mediaFileNode?.getAttribute("type");

        if (!mediaUrl || !mediaType) {
            mediaTypeLabel.textContent = "❌ Invalid VAST content.";
            return;
        }

        const counterText = `${currentIndex + 1}/${xmlList.length}`;
        mediaTypeLabel.textContent = `${mediaType.startsWith("audio") ? "🎧" : "🎬"} Now Playing ${counterText}`;

        if (mediaType.startsWith("audio")) {
            playAudio(mediaUrl, mediaType);
        } else if (mediaType.startsWith("video")) {
            playVideo(mediaUrl, mediaType);
        } else {
            
            mediaTypeLabel.textContent = "❌ Unsupported media type.";
        }

        btnCopyXml.classList.remove('d-none');
        // Show/hide Next button
        if (currentIndex < xmlList.length - 1) {
            btnNext.classList.remove('d-none');
        } else {
            btnNext.classList.add('d-none');
        }
        // Show/hide Prev button
        if (currentIndex > 0) {
            btnPrev.classList.remove('d-none');
        } else {
            btnPrev.classList.add('d-none');
        }
    }

    function playVideo(src, type) {
        audioPlayer.style.display = "none";
        audioPlayer.pause();
        audioPlayer.removeAttribute("src");

        videoPlayer.style.display = "block";
        videoPlayer.src = src;
        videoPlayer.type = type;
        videoPlayer.load();
        videoPlayer.play().catch(err => {
            console.warn("Autoplay blocked:", err);
            mediaTypeLabel.textContent = "🔒 Click to unmute and play.";
        });

        videoPlayer.onended = function () {
            if (currentIndex < xmlList.length - 1) {
                currentIndex++;
                playCurrentXml();
            } else {
                btnNext.classList.add('d-none');
            }
        }
    }

    function playAudio(src, type) {
        videoPlayer.style.display = "none";
        videoPlayer.pause();
        videoPlayer.removeAttribute("src");

        audioPlayer.style.display = "block";
        audioPlayer.src = src;
        audioPlayer.type = type;
        audioPlayer.load();
        audioPlayer.play().catch(err => {
            console.warn("Autoplay blocked:", err);
            mediaTypeLabel.textContent = "🔒 Click play to listen.";
        });


        audioPlayer.onended = function () {
            if (currentIndex < xmlList.length - 1) {
                currentIndex++;
                playCurrentXml();
            } else {
                btnNext.classList.add('d-none');
            }
        }
    }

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
    function resetMediaState() {
        audioPlayer.style.display = "none";
        audioPlayer.pause();
        audioPlayer.removeAttribute("src");

        videoPlayer.style.display = "none";
        videoPlayer.pause();
        videoPlayer.removeAttribute("src");

        $('#xmlContent').val('');
        mediaTypeLabel.textContent = '';
        $('#btnCopyXml, #btnNext, #btnPrev').addClass('d-none');
    }

});