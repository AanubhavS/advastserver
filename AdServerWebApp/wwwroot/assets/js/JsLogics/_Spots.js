$(document).ready(function () {
    let allDatesInRange = [];
    let currentWeekIndex = 0;
    let scheduledEvents = {}; // key: "YYYY-MM-DD_HH:MM", value: "Event Title"
    const apiConnection = getAPIConnection();
    const jwtToken = localStorage.getItem('Token');
    const UserId = localStorage.getItem('UserId');
    const loginrole = localStorage.getItem('LoginFrom');
    const isGroupAdminInitial = loginrole === 'Group Admin';
    let selectedStationId = [];
    const mobileConnection = getMobileAPIConnection();
    const saveStatus = {
        general: false,   // General Settings tab
        client: false,   // Client Info tab
        spot: false,   // Spots / Schedule tab
        option: false    // Additional Options tab
    };
    if (!Array.isArray(window.SaveStationsId)) {
        window.SaveStationsId = [];
    }
    //let existingAudioFiles = [];
    // In one JS file
    window.MyApp = window.MyApp || {};
    window.MyApp.saveStatus = window.MyApp.saveStatus || {
        general: false,   // General Settings tab
        client: false,    // Client Info tab
        spot: false,      // Spots / Schedule tab
        option: false     // Additional Options tab
    };
    window.MyApp.existingAudioFiles = window.MyApp.existingAudioFiles || [];
    function formatBytes(bytes) {
        const kb = bytes / 1024;
        const mb = kb / 1024;
        return mb > 1 ? mb.toFixed(1) + ' MB' : kb.toFixed(1) + ' KB';
    }
    //Start getting data in campaign
    function getQueryParam(param) {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get(param);
    }
    const campaignIdforedit = getQueryParam('id');
    if (campaignIdforedit) {
        fetchCampaignData(campaignIdforedit);
    }
    /* --------------- main fetch --------------- */
    async function fetchCampaignData(id) {
        try {
            const res = await fetch(`${apiConnection}api/Campaign/GetCampaignById?id=${id}`, {
                headers: { Authorization: `Bearer ${jwtToken}` }
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);

            const { Entity: ent } = await res.json();
            if (!ent) {
                Swal.fire('Error', 'Empty response from API', 'error');
                return;
            }

            /* ---------- keep track of what’s missing ---------- */
            const missing = [];

            /* ---------- populate everything that exists ---------- */
            if (ent.Campaign) {
                populateCampaign(ent.Campaign, id);
                window.MyApp.saveStatus.general = true;          // ← set flag
            } else {
                missing.push('Campaign');
                window.MyApp.saveStatus.general = false;         // ← set flag
            }

            if (ent.Client) {
                populateClient(ent.Client);
                window.MyApp.saveStatus.client = true;           // ← set flag
            } else {
                missing.push('Client');
                window.MyApp.saveStatus.client = false;          // ← set flag
            }

            if (ent.Option) {
                populateOption(ent.Option);
                window.MyApp.saveStatus.option = true;           // ← set flag
            } else {
                missing.push('Option');
                window.MyApp.saveStatus.option = false;          // ← set flag
            }

            if (ent.Spots?.length) {
                populateSpot(ent.Spots[0]);
                window.MyApp.saveStatus.spot = true;             // ← set flag
            } else {
                missing.push('Spots');
                clearCalendar();
                window.MyApp.saveStatus.spot = false;            // ← set flag
            }

            /* ---------- after all processing, alert if needed ---------- */
            if (missing.length) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Incomplete campaign data',
                    html: `
        <p>The following sections were never saved for this campaign:</p>
        <ul class="text-start mb-2">
            ${missing.map(m => `<li><b>${m}</b></li>`).join('')}
        </ul>
        <p class="mb-0">Please review and add the missing information.</p>
    `,
                    confirmButtonText: 'Got it'
                });
            }

        } catch (err) {
            console.error(err);
            Swal.fire('Error', 'Failed to load campaign data', 'error');
        }
    }



    /* --------------- tiny helpers --------------- */
    function populateCampaign(c, id) {
        $('#campaignId').val(id ?? '');
        $('#campaignName').val(c.CampaignName ?? '');
        $('#costValue').val(c.CostValue ?? '');
        $('#startDate').val(formatDateForInput(c.StartDate));
        $('#endDate').val(formatDateForInput(c.EndDate));
        $('#noExpiration').prop('checked', !!c.NoExpiration);
        $('#maxImpressions').val(c.MaxImpressions ?? '');
      
        //if (c.StationId) {
        //    // wait until station list is bound
        //    $(document).one("stationsReady", function () {
        //        window.stationChoices.setChoiceByValue(c.StationId.toString());
        //    });
        //}
        let selectedStations = [91, 92];

   
    window.SaveStationsId.length = 0;

    if (selectedStations.length > 0) {
        selectedStations.forEach(id => {
            window.SaveStationsId.push(id);
        });
        }
        renderSaveStations(true, window.SaveStationsId);
    }
    if (loginrole == 'Station Admin' || loginrole == 'Group Admin') {
        $.ajax({
            url: apiConnection + 'api/Campaign/GetSelectedStation?userId=' + UserId,
            method: 'GET',
            headers: {
                'Authorization': 'Bearer ' + jwtToken
            },
            success: function (response) {
                if (response.Entity && response.Entity.length > 0) {
                    for (var i = 0; i < response.Entity.length; i++) {
                        var id = response.Entity[i];
                        selectedStationId.push(id);
                    }
                    GetStationList(isGroupAdminInitial);
                }
            },
            error: function (error) {
                console.error(error.Message);
            }
        })
    }
    else {
        GetStationList(true);
    }
    function GetStationList(isMultiple = false) {
        var selectedIds = Array.isArray(selectedStationId) ? selectedStationId : [selectedStationId];
        $.ajax({
            url: mobileConnection + "api/OpenAccess/GetSelectedChannelWeb",
            type: "POST",
            contentType: "application/json",
            data: JSON.stringify(selectedIds),
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    const stations = response.Details;
                    const $stationList = $('#StationList');
                    const $selectedTags = $('#SelectedStationTags');
                    $stationList.empty();
                    $stationList.attr('multiple', isMultiple);
                    $stationList.html('');
                    stations.forEach(station => {
                        $stationList.append(
                            $('<option>', {
                                value: station.ID,
                                text: station.ChannelName
                            })
                        );
                    });
                    if (window.stationChoices) {
                        stationChoices.destroy();
                        stationChoices = null;
                    }

                    window.stationChoices = new Choices('#StationList', {
                        removeItemButton: isMultiple,
                        searchEnabled: true,
                        placeholder: true,
                        placeholderValue: isMultiple ? 'Select stations' : 'Select a station',
                        shouldSort: false
                    });
                  
                    if (isMultiple) {
                        $selectedTags.show();
                        $stationList.off('change').on('change', function () {
                            let selectedOptions = $(this).val() || [];
                            $selectedTags.empty();

                            if (selectedOptions && selectedOptions.length > 0) {
                                selectedOptions.forEach(function (val) {
                                    const text = $stationList.find(`option[value="${val}"]`).text();
                                    const tag = $(`<div class="selected-tag" data-id="${val}">${text}<span class="remove-tag">×</span></div>`);

                                    tag.find('.remove-tag').on('click', function () {
                                        stationChoices.removeActiveItemsByValue(val);
                                        tag.remove();
                                    });

                                    $selectedTags.append(tag);
                                });
                            } else {
                                $selectedTags.hide();
                            }
                        });
                    } else {
                        $selectedTags.hide();
                    }
                } else {
                    Swal.fire("Error", response.Message, "error");
                }
            },
            error: function (error) {
                Swal.fire('Failed', 'Unable to fetch stations.', 'error');
            }
        });
    }
    function renderSaveStations(isMultiple = false) {
        if (isMultiple && Array.isArray(window.SaveStationsId) && window.SaveStationsId.length > 0) {
            const $stationList1 = $('#StationList');
            const $selectedTags1 = $('#SelectedStationTags');
            window.stationChoices.removeActiveItems();

            window.SaveStationsId.forEach(id => {
                window.stationChoices.setChoiceByValue(id.toString());

            });
            $selectedTags1.empty();

            const selectedOptions = window.stationChoices.getValue(true);

            if (selectedOptions && selectedOptions.length > 0) {
                selectedOptions.forEach(function (val) {
                    const stationName = $stationList1.find(`option[value="${val}"]`).text();
                    const tag = $(
                        `<div class="selected-tag" data-id="${val}">
                    ${stationName} <span class="remove-tag">×</span> </div>`
                    );

                    tag.find(".remove-tag").on("click", function () {
                        window.stationChoices.removeActiveItemsByValue(val);
                    });

                    $selectedTags1.append(tag);
                });

                $selectedTags1.show();
            } else {
                $selectedTags1.hide();
            }
        }
        else if (!isMultiple && Array.isArray(window.SaveStationsId) && window.SaveStationsId.length > 0) {
            window.stationChoices.removeActiveItems();

            window.SaveStationsId.forEach(id => {
                window.stationChoices.setChoiceByValue(id.toString());

            });
        }
        // NEW: Bind Pre-Roll and Mid-Roll flags
        $('#preRoll').prop('checked', !!c.IsPreRoll);
        $('#midRoll').prop('checked', !!c.IsMidRoll);
    }

    function populateClient(cl) {
        $('#clientId').val(cl.id ?? '');
        $('#clientName').val(cl.ClientName ?? '');
        $('#primaryContactName').val(cl.ContactName ?? '');
        $('#clientEmailAddress').val(cl.Email ?? '');
        $('#clientPhoneNumber').val(cl.PhoneNumber ?? '');
        $('#clientMailingAddress').val(cl.Address ?? '');
    }

    function populateOption(opt) {
        $('#optionId').val(opt.id ?? '');
        $('#destinationUrl').val(opt.DestinationUrl ?? '');
        $('#activeenable').prop('checked', !!opt.IsActive);
        $('#activedisable').prop('checked', !opt.IsActive);
    }

    function populateSpot(spot) {
        // dates
        $('#spotId').val(spot.SpotId || '');
        $('#spots #startDate').val(formatDateForInput(spot.StartDate));
        $('#spots #endDate').val(formatDateForInput(spot.EndDate));

        // events
        if (spot.Events?.length) {
            scheduledEvents = {};            // reset
            $('#eventList').empty();

            spot.Events.forEach(evt => {
                const d = new Date(evt.EventDate);
                const key = formatDateKey(d, evt.TimeSlot);
                scheduledEvents[key] = true;  // value not needed

                const lbl = d.toString();
                $('#eventList').append(
                    `<li class="list-group-item" data-event="${key}">
                         <small>${lbl} at ${evt.TimeSlot}</small>
                     </li>`
                );
            });
        }

        // locations & audio
        fillLocationAndAudio(spot);

        /* finally build calendar for the spot’s date-range */
        checkDatesAndShowCalendarGET();
    }

    function clearCalendar() {
        scheduledEvents = {};
        $('#eventList').empty();
        hideCalendar();
    }

    function checkDatesAndShowCalendarGET() {
        const startInput = $('#spots #startDate').val();
        const endInput = $('#spots #endDate').val();

        if (!startInput) {
            hideCalendar();
            return;
        }

        const start = new Date(startInput);
        start.setHours(0, 0, 0, 0);

        let allDates = [];

        if (endInput) {
            const end = new Date(endInput);
            allDates = getDatesInRange(start, end);
        } else {
            // If endDate is null, create a 1 year range from start
            const end = new Date(start);
            end.setFullYear(end.getFullYear() + 1);
            allDates = getDatesInRange(start, end);
        }

        allDatesInRange = allDates;
        currentWeekIndex = 0;
        renderCalendarForCurrentWeek();
    }

    function fillLocationAndAudio(spot) {
        if (!spot) return;

        /*──────────── 1. ALLOWED ────────────*/
        const allowedRaw = spot.AllowedLocations ?? [];

        const allowedCenterPoints = allowedRaw.filter(loc => loc.DistanceInMiles != null && loc.DistanceInMiles > 0);
        const allowedZipCodes = allowedRaw.filter(loc => loc.DistanceInMiles == null || loc.DistanceInMiles === 0);

        const allowedType = allowedCenterPoints.length > 0 ? "centerPoint" : (allowedZipCodes.length > 0 ? "zipCode" : "");

        if (allowedType) {
            document.querySelector(`input[name="address"][value="${allowedType}"]`).checked = true;
            toggleAllowedLocationType(allowedType);
        }

        const $allowedCenter = $("#allowedCenterPoint tbody").empty();
        allowedCenterPoints.forEach((cp, i) =>
            $allowedCenter.append(rowCenter(i + 1, cp.AddressOrZip, cp.DistanceInMiles, cp.Latitude, cp.Longitude))
        );

        const $allowedZip = $("#allowedZipCode tbody").empty();
        allowedZipCodes.forEach((z, i) =>
            $allowedZip.append(rowZip(i + 1, z.AddressOrZip))
        );

        /*──────────── 2. RESTRICTED ────────────*/
        const restrictedRaw = spot.RestrictedLocations ?? [];

        const restrictedCenterPoints = restrictedRaw.filter(loc => loc.DistanceInMiles != null && loc.DistanceInMiles > 0);
        const restrictedZipCodes = restrictedRaw.filter(loc => loc.DistanceInMiles == null || loc.DistanceInMiles === 0);

        const restrictType = restrictedCenterPoints.length > 0
            ? "resCenterPoint"
            : restrictedZipCodes.length > 0
                ? "resZipCode"
                : "";

        if (restrictType) {
            document.querySelector(`input[name="restrictAddress"][value="${restrictType}"]`).checked = true;
            toggleRestrictLocationType(restrictType);
        }

        const $restrictCenter = $("#restrictedCenterPoint tbody").empty();
        restrictedCenterPoints.forEach((cp, i) =>
            $restrictCenter.append(rowRestrictedCenter(i + 1, cp.AddressOrZip, cp.DistanceInMiles, cp.Latitude, cp.Longitude))
        );

        const $restrictZip = $("#restrictedZipCode tbody").empty();
        restrictedZipCodes.forEach((z, i) =>
            $restrictZip.append(rowZip(i + 1, z.AddressOrZip))
        );

        /*──────────── 3. AUDIO PREVIEW ────────────*/
        const $preview = $("#previewContainer").empty();

        (spot.AudioFiles ?? []).forEach((f, i) => {
            // Store SizeInBytes as bytes for consistency
            const sizeInBytes = (f.Size || 0) * 1024 * 1024;

            window.MyApp.existingAudioFiles.push({
                FileName: f.FileName,
                FilePath: f.FilePath,
                Duration: f.Duration,
                Size: f.Size,
                Type: f.Type 
            });

            const $fileDiv = $(`
        <div class="p-2 rounded d-flex justify-content-between align-items-center mb-2 text-light" data-filename="${f.FileName}">
            <div>
                <div class="fw-semibold">${f.FileName}</div>
                <small class="text-muted">${formatBytes(sizeInBytes)} • estimating...</small>
            </div>
            <button class="btn btn-sm btn-outline-danger remove-audio" type="button">
                <i class="bi bi-trash"></i>
            </button>
        </div>
    `);

            $fileDiv.find('button').on('click', function () {
                $fileDiv.remove();
                // Remove from global array
                window.MyApp.existingAudioFiles = window.MyApp.existingAudioFiles.filter(x => x.FileName !== f.FileName);
            });

            const audio = new Audio(f.FilePath);
            audio.addEventListener('loadedmetadata', function () {
                const duration = Math.floor(audio.duration);
                const mins = Math.floor(duration / 60);
                const secs = duration % 60;
                $fileDiv.find('small').text(`${formatBytes(sizeInBytes)} • ${mins}:${secs.toString().padStart(2, '0')} duration`);
            });

            $("#previewContainer").append($fileDiv);
        });

    }

    function rowCenter(index, address, distance, lat = '', lng = '') {
        return `
<tr>
    <td>${index}</td>
    <td>${address}
        <input type="hidden" name="allowedLat[]" value="${lat}">
        <input type="hidden" name="allowedLng[]" value="${lng}">
    </td>
    <td>${distance}</td>
    <td><button class="btn btn-sm btn-outline-danger delete-location"><i class="bi bi-trash"></i></button></td>
</tr>`;
    }
    function rowRestrictedCenter(index, address, distance, lat = '', lng = '') {
        return `
<tr>
    <td>${index}</td>
    <td>${address}
        <input type="hidden" name="restrictedLat[]" value="${lat}">
        <input type="hidden" name="restrictedLng[]" value="${lng}">
    </td>
    <td>${distance}</td>
    <td><button class="btn btn-sm btn-outline-danger delete-location"><i class="bi bi-trash"></i></button></td>
</tr>`;
    }

    function rowZip(index, zip) {
        return `
<tr>
    <td>${index}</td>
    <td>${zip}</td>
    <td>
        <button class="btn btn-sm btn-outline-danger delete-location" type="button">
            <i class="bi bi-trash"></i>
        </button>
    </td>
</tr>`;
    }

    $(document).on("click", ".delete-location", function () {
        $(this).closest("tr").remove();

        // Optional: re-index rows if needed
        $("tbody").each(function () {
            $(this).find("tr").each((i, row) => {
                $(row).find("td:first").text(i + 1);
            });
        });
    });

    function toggleAllowedLocationType(type) {
        document.getElementById('forCenterPoint').classList.toggle('d-none', type !== 'centerPoint');
        document.getElementById('forZipCode').classList.toggle('d-none', type !== 'zipCode');
    }

    function toggleRestrictLocationType(type) {
        document.getElementById('forRestrictCenterPoint').classList.toggle('d-none', type !== 'resCenterPoint');
        document.getElementById('forRestrictZipCode').classList.toggle('d-none', type !== 'resZipCode');
    }

    // Helper to format a date like "2024-05-17"
    function formatDateForInput(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.getFullYear() + '-' +
            String(date.getMonth() + 1).padStart(2, '0') + '-' +
            String(date.getDate()).padStart(2, '0');
    }

    //End getting data in campaign form

    $('#calendarTable').hide();
    $('#prevWeek, #nextWeek').hide();
    $('#currentWeekDisplay').text('');

    function getDatesInRange(start, end) {
        const dates = [];
        const current = new Date(start);
        while (current <= end) {
            dates.push(new Date(current));
            current.setDate(current.getDate() + 1);
        }
        return dates;
    }

    function updateWeekButtonsVisibility() {
        if (allDatesInRange.length <= 7) {
            $('#prevWeek, #nextWeek').hide();
        } else {
            $('#prevWeek').toggle(currentWeekIndex > 0);
            $('#nextWeek').toggle((currentWeekIndex + 1) * 7 < allDatesInRange.length);
        }
    }

    function formatDateKey(date, timeStr) {
        const yyyy = date.getFullYear();
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const dd = String(date.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}_${timeStr}`;
    }


    function checkDatesAndShowCalendar() {
        const startVal = $('#spots #startDate').val();
        if (!startVal) { hideCalendar(); return; }

        const startDate = new Date(startVal);
        const today = new Date(); today.setHours(0, 0, 0, 0);

        // Only validate "start date must be today or later" if in insert mode
        if (!window.MyApp.saveStatus.spot && startDate < today) {
            Swal.fire('Invalid', 'Start date must be today or later', 'warning');
            hideCalendar(); $('#spots #startDate').val('');
            return;
        }

        const endVal = $('#spots #endDate').val();
        let endDate;

        if (endVal) {                       // user picked an explicit end date
            endDate = new Date(endVal);
            if (endDate < startDate) {
                Swal.fire('Warning', 'End date cannot be earlier than start date', 'warning');
                hideCalendar(); $('#spots #endDate').val('');
                return;
            }
        } else {                            // only start date provided
            endDate = addDays(startDate, 365);   // use +1 year *internally*
            /* do NOT write endDate back to the input; leave it empty */
        }

        /* build calendar for start → computed end */
        allDatesInRange = getDatesArray(startDate, endDate);
        currentWeekIndex = 0;
        renderCalendarForCurrentWeek();

    }

    function hideCalendar() {
        $('#calendarTable').hide();
        $('#prevWeek, #nextWeek').hide();
        $('#currentWeekDisplay').text('');
    }

    /* ---------- renderer (unchanged except for click logic) ---------- */
    function renderCalendarForCurrentWeek() {
        const $body = $('#calendarBody'), $head = $('#calendarTable thead tr');
        $body.empty(); $head.empty().append('<th>Time</th>');

        const weekDates = allDatesInRange.slice(currentWeekIndex * 7, currentWeekIndex * 7 + 7);
        weekDates.forEach(d => $head.append(`<th>${d.toLocaleDateString(undefined, { weekday: 'short', day: '2-digit', month: 'short' })}</th>`));

        for (let h = 0; h < 24; h++) {
            const t = `${h.toString().padStart(2, '0')}:00`;
            const $row = $('<tr>').append(`<td>${t}</td>`);

            weekDates.forEach(d => {
                const key = formatDateKey(d, t);
                const $cell = $('<td>')
                    .attr('title', d.toDateString())
                    .data({ date: new Date(d), time: t })
                    .toggleClass('active', !!scheduledEvents[key])
                    .html(' ')
                    .on('click', function () {
                        const k = formatDateKey($(this).data('date'), $(this).data('time'));
                        if ($(this).hasClass('active')) {
                            $(this).removeClass('active').html('');
                            delete scheduledEvents[k];
                            $(`#eventList li[data-event="${k}"]`).remove();
                        } else {
                            $(this).addClass('active').html('&nbsp;');
                            scheduledEvents[k] = true;      // ★ CHANGED
                            if (!$(`#eventList li[data-event="${k}"]`).length) {
                                const lbl = $(this).data('date').toString();
                                $('#eventList').append(`<li class="list-group-item" data-event="${k}">
                                   <small>${lbl} at ${t}</small>
                                </li>`);
                            }
                        }
                    });
                $row.append($cell);
            });
            $body.append($row);
        }

        $('#currentWeekDisplay').text(`${weekDates[0].toLocaleDateString()} - ${weekDates[weekDates.length - 1].toLocaleDateString()}`);
        $('#calendarTable').show(); updateWeekButtonsVisibility();
    }

    //function updateWeekButtonsVisibility() {
    //    if (allDatesInRange.length <= 7) { $('#prevWeek,#nextWeek').hide(); }
    //    else { $('#prevWeek').toggle(currentWeekIndex > 0); $('#nextWeek').toggle((currentWeekIndex + 1) * 7 < allDatesInRange.length); }
    //}
    /* ---------- helpers ---------- */
    function addDays(d, n) {
        const x = new Date(d);
        x.setDate(x.getDate() + n);
        return x;
    }
    function getDatesArray(start, end) {           // inclusive
        const arr = [];
        for (let d = new Date(start); d <= end; d = addDays(d, 1)) arr.push(new Date(d));
        return arr;
    }


    $('#spots #startDate, #spots #endDate').on('change', checkDatesAndShowCalendar);

    $('#prevWeek').on('click', function () {
        if (currentWeekIndex > 0) {
            currentWeekIndex--;
            renderCalendarForCurrentWeek();
        }
    });

    $('#nextWeek').on('click', function () {
        if ((currentWeekIndex + 1) * 7 < allDatesInRange.length) {
            currentWeekIndex++;
            renderCalendarForCurrentWeek();
        }
    });

    // Prreview map
    let restrictMap, restrictMarker, restrictUserMarker, restrictMapInitialized = false;
    let allowedMap, allowedMarker, allowedUserMarker, allowedMapInitialized = false;

    const mapModal = document.getElementById("mapModal");
    const previewRestrictBtn = document.getElementById("previewMapBtn");
    const previewAllowedBtn = document.getElementById("allowedPreviewMapBtn");
    const closeModal = document.getElementById("closeMapModal");

    previewRestrictBtn.addEventListener("click", () => {
        openMapModal('restrict');
    });

    previewAllowedBtn.addEventListener("click", () => {
        openMapModal('allowed');
    });

    closeModal.addEventListener("click", () => {
        closeMapModal();
    });

    window.addEventListener("click", function (event) {
        if (event.target === mapModal) {
            closeMapModal();
        }
    });

    function closeMapModal() {
        mapModal.style.display = "none";
        document.getElementById('restrictMap').style.display = 'none';
        document.getElementById('allowedMap').style.display = 'none';
    }

    function openMapModal(type) {
        mapModal.style.display = "block";

        if (type === 'restrict') {
            document.getElementById('restrictMap').style.display = 'block';
            document.getElementById('allowedMap').style.display = 'none';

            setTimeout(() => {
                if (!restrictMapInitialized) {
                    restrictMap = L.map('restrictMap').setView([37.0902, -95.7129], 4);

                    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                        attribution: '© OpenStreetMap'
                    }).addTo(restrictMap);

                    setupMapInteraction(restrictMap, 'restrictAddressInput', 'restrictDistanceInput',
                        (marker) => restrictUserMarker = marker,
                        () => restrictUserMarker,
                        'restrictLat', 'restrictLng'
                    );

                    navigator.geolocation.getCurrentPosition(async function (position) {
                        const lat = position.coords.latitude;
                        const lng = position.coords.longitude;

                        restrictMap.setView([lat, lng], 15);
                        restrictUserMarker = L.marker([lat, lng], { draggable: true }).addTo(restrictMap);

                        // Reverse geocode to get display name
                        try {
                            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
                            const data = await response.json();
                            const address = data.display_name || `${lat}, ${lng}`;
                            document.getElementById('restrictAddressInput').value = address;
                        } catch {
                            document.getElementById('restrictAddressInput').value = `${lat}, ${lng}`;
                        }

                        document.getElementById('restrictLat').value = lat;
                        document.getElementById('restrictLng').value = lng;
                        document.getElementById('restrictDistanceInput').value = 0;
                    });

                    restrictMapInitialized = true;
                } else {
                    restrictMap.invalidateSize();
                }
            }, 300);
        } else if (type === 'allowed') {
            document.getElementById('restrictMap').style.display = 'none';
            document.getElementById('allowedMap').style.display = 'block';
            +
                setTimeout(() => {
                    if (!allowedMapInitialized) {
                        allowedMap = L.map('allowedMap').setView([37.0902, -95.7129], 4);

                        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                            attribution: '© OpenStreetMap'
                        }).addTo(allowedMap);

                        setupMapInteraction(allowedMap, 'addressInput', 'distanceInput',
                            (marker) => allowedUserMarker = marker,
                            () => allowedUserMarker,
                            'centerLat', 'centerLng'
                        );

                        navigator.geolocation.getCurrentPosition(async function (position) {
                            const lat = position.coords.latitude;
                            const lng = position.coords.longitude;

                            allowedMap.setView([lat, lng], 15);
                            allowedUserMarker = L.marker([lat, lng], { draggable: true }).addTo(allowedMap);

                            try {
                                const response = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
                                const data = await response.json();
                                const address = data.display_name || `${lat}, ${lng}`;
                                document.getElementById('addressInput').value = address;
                            } catch {
                                document.getElementById('addressInput').value = `${lat}, ${lng}`;
                            }

                            document.getElementById('centerLat').value = lat;
                            document.getElementById('centerLng').value = lng;
                            document.getElementById('distanceInput').value = 0;
                        });

                        allowedMapInitialized = true;
                    } else {
                        allowedMap.invalidateSize();
                    }
                }, 300);
        }
    }

    function setupMapInteraction(mapInstance, addressInputId, distanceInputId, setMarkerCallback, getUserMarkerCallback, latInputId, lngInputId) {
        mapInstance.on('click', async function (e) {
            const latlng = e.latlng;

            // Remove existing marker if any
            if (getUserMarkerCallback()) {
                mapInstance.removeLayer(getUserMarkerCallback());
            }

            // Add new marker
            const marker = L.marker(latlng).addTo(mapInstance);
            setMarkerCallback(marker);

            // Set hidden lat/lng values
            if (latInputId && lngInputId) {
                document.getElementById(latInputId).value = latlng.lat;
                document.getElementById(lngInputId).value = latlng.lng;
            }

            // Reverse geocode
            try {
                const response = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latlng.lat}&lon=${latlng.lng}&format=json`);
                const data = await response.json();
                const address = data.display_name || "Unknown location";

                document.getElementById(addressInputId).value = address;
            } catch (err) {
                console.error('Reverse geocoding failed:', err);
                document.getElementById(addressInputId).value = `${latlng.lat}, ${latlng.lng}`;
            }

            // Optional: Set default distance if empty
            if (!document.getElementById(distanceInputId).value) {
                document.getElementById(distanceInputId).value = 0;
            }

            // Auto-close modal after location selection
            mapModal.style.display = "none";
        });
    }


    document.getElementById("mp3Input").addEventListener("change", function () {
        if (this.files.length > 3) {
            Swal.fire("Warning", "You can only select up to 3 MP3 files.", "warning");
            this.value = "";
            // Clear preview container
            document.getElementById("previewContainer").innerHTML = "";
        }
    });

    // Debounce utility to limit API calls
    function debounce(func, delay) {
        let timeout;
        return function (...args) {
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(this, args), delay);
        };
    }

    // Fetch suggestions from Nominatim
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

    // Bind to Allowed input
    const allowedInput = document.getElementById('addressInput');
    const allowedSuggestions = document.getElementById('addressSuggestions');
    const allowedLat = document.getElementById('centerLat');
    const allowedLng = document.getElementById('centerLng');

    allowedInput.addEventListener('input', debounce(() => {
        fetchAddressSuggestions(allowedInput.value, allowedSuggestions, allowedInput, allowedLat, allowedLng);
    }, 400));

    // Bind to Restricted input
    const restrictInput = document.getElementById('restrictAddressInput');
    const restrictSuggestions = document.getElementById('restrictAddressSuggestions');
    const restrictLat = document.getElementById('restrictLat');
    const restrictLng = document.getElementById('restrictLng');

    restrictInput.addEventListener('input', debounce(() => {
        fetchAddressSuggestions(restrictInput.value, restrictSuggestions, restrictInput, restrictLat, restrictLng);
    }, 400));

    // Hide suggestion box on clicking outside input
    document.addEventListener('click', function (event) {
        // Close Allowed suggestions if click is outside input and suggestion list
        if (!allowedInput.contains(event.target) && !allowedSuggestions.contains(event.target)) {
            allowedSuggestions.innerHTML = '';
        }

        // Close Restricted suggestions if click is outside input and suggestion list
        if (!restrictInput.contains(event.target) && !restrictSuggestions.contains(event.target)) {
            restrictSuggestions.innerHTML = '';
        }
    });

});