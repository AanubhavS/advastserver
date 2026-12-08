$(document).ready(function () {
    const apiConnection = getAPIConnection(); // Your base API URL
    const jwtToken = localStorage.getItem('Token');
    const mobileConnection = getMobileAPIConnection();
    const userId = localStorage.getItem('UserId');
    const loginFrom = localStorage.getItem('LoginFrom');
    let lastStationData = { StationNames: [], MountPoints: [] };
    let allStationData = { StationNames: [], MountPoints: [] };

    function refreshDashboardData() {
        if (lastStationData.StationNames.length && lastStationData.MountPoints.length) {
            fetchDashboardData(lastStationData);
        } else {
            const allChoices = stationListChoices._store?.choices || [];
            const selectedValues = (typeof stationListChoices.getValue === 'function')
                ? stationListChoices.getValue(true)
                : $('#StationList').val();

            let selectedList = [];
            if (selectedValues === 'All' || (Array.isArray(selectedValues) && selectedValues.includes('All'))) {
                selectedList = allChoices.filter(c => c.value !== 'All' && c.customProperties);
            } else {
                selectedList = allChoices.filter(c =>
                    Array.isArray(selectedValues) ? selectedValues.includes(c.value) : c.value === selectedValues
                );
            }

            lastStationData.StationNames = selectedList.map(c => c.customProperties?.stationName).filter(Boolean);
            lastStationData.MountPoints = selectedList.map(c => c.customProperties?.mountPoint).filter(Boolean);

            fetchDashboardData(lastStationData);
        }
    }

    const stationListChoices = new Choices('#StationList', {
        removeItemButton: false,
        shouldSort: false,
        allowHTML: true
    });
    GetStationList();
    //fetchDashboardData(selectedName); // just re-fetch dashboard stats
    //refreshDashboardData(); // initial fetch
    setInterval(refreshDashboardData, 30000); // auto refresh every 30 seconds

    // Health Badges (Audio Streams, Metadata)
    // Fetch all dashboard data from single endpoint
    function fetchDashboardData(arg) {
        const offsetMinutes = new Date().getTimezoneOffset() * -1; // optional, keep if needed by backend
        const allChoices = stationListChoices._store?.choices || [];

        let stationNames = [];
        let mountPoints = [];

        // If passed object { StationNames, MountPoints }
        if (arg && typeof arg === 'object' && (arg.StationNames || arg.MountPoints)) {
            stationNames = Array.isArray(arg.StationNames) ? arg.StationNames : (typeof arg.StationNames === 'string' ? arg.StationNames.split(',').map(s => s.trim()) : []);
            mountPoints = Array.isArray(arg.MountPoints) ? arg.MountPoints : [];
            // If stationNames provided but mountPoints empty, try to map mountPoints from choices
            if (stationNames.length && mountPoints.length === 0) {
                mountPoints = stationNames.map(name => {
                    const match = allChoices.find(c => c.value === name);
                    return match?.customProperties?.mountPoint ?? null;
                }).filter(Boolean);
            }
        } else if (Array.isArray(arg)) {
            stationNames = arg;
            mountPoints = stationNames.map(name => {
                const match = allChoices.find(c => c.value === name);
                return match?.customProperties?.mountPoint ?? null;
            }).filter(Boolean);
        } else if (typeof arg === 'string') {
            stationNames = arg.split(',').map(s => s.trim()).filter(Boolean);
            mountPoints = stationNames.map(name => {
                const match = allChoices.find(c => c.value === name);
                return match?.customProperties?.mountPoint ?? null;
            }).filter(Boolean);
        } else {
            // derive from current selection
            const selectedValues = (typeof stationListChoices.getValue === 'function')
                ? stationListChoices.getValue(true)
                : $('#StationList').val();

            let selectedList = [];
            if (selectedValues === 'All' || (Array.isArray(selectedValues) && selectedValues.includes('All'))) {
                selectedList = allChoices.filter(c => c.value !== 'All' && c.customProperties);
            } else {
                selectedList = allChoices.filter(c =>
                    Array.isArray(selectedValues) ? selectedValues.includes(c.value) : c.value === selectedValues
                );
            }

            stationNames = selectedList.map(c => c.customProperties?.stationName).filter(Boolean);
            mountPoints = selectedList.map(c => c.customProperties?.mountPoint).filter(Boolean);
        }

        // safety
        stationNames = stationNames || [];
        mountPoints = mountPoints || [];

        const payload = {
            StationNames: stationNames,
            MountPoints: mountPoints,
            ClientOffsetMinutes: offsetMinutes
        };

        lastStationData = payload; // Store last request payload
        console.log('Fetching dashboard for:', payload);

        $.ajax({
            url: apiConnection + 'api/StreamDashboardApi/MainDashboardDataFromDb',
            method: 'POST',
            contentType: 'application/json',
            data: JSON.stringify(payload),
            dataType: 'json',
            success: function (response) {
                if (response.message === "No data found.") {
                    Swal.fire("Info", "No station data found.", "info");
                    return;
                }

                // Bind card lists
                if (Array.isArray(response.stations)) {
                    const stations = response.stations;

                    renderStationsList(stations, '.total-listening-hours-list', 'totalListeningHours', 100);
                    renderStationsList(stations, '.average-time-spent-list', 'averageListeningMinutes', 100);
                    renderStationsList(stations, '.session-starts-list', 'sessionStarts', 40);
                }

                // Update nowStatus if present (only if single station)
                const nowStatus = response.nowStatus;
                if (nowStatus) {
                    const audioStatus = nowStatus.isOnline === true;
                    updateBadge($("#audioStatusBadge"), audioStatus);

                    const hasMetadata = nowStatus.hasMetadata === true;
                    updateBadge($("#metadataStatusBadge"), hasMetadata);
                }

            },
            error: function (xhr, status, error) {
                console.error("Error fetching dashboard data:", error);
            }
        });
    }

    function GetStationList() {
        stationListChoices.clearChoices();

        $.post(mobileConnection + "api/OpenAccess/GetChannelDetailsWeb")
            .done(function (stationResponse) {
                if (stationResponse?.StatusCode !== 200) {
                    Swal.fire("Error", stationResponse.Message || "No stations found.", "error");
                    return;
                }

                const allStations = stationResponse.Entity || [];

                // build choices but display only the ChannelName (UI unchanged)
                const stationOptions = [
                    { value: 'All', label: 'All', customProperties: { stationName: 'All', mountPoint: 'All', stationId: null } },
                    ...allStations.map(station => ({
                        value: station.ChannelName,
                        label: station.ChannelName, // UI shows only name
                        customProperties: {
                            stationName: station.ChannelName,
                            mountPoint: station.MountPoint, // <<-- ensure API returns MountPoint property
                            stationId: station.ID
                        }
                    }))
                ];

                // Set choices
                stationListChoices.setChoices(stationOptions, 'value', 'label', true);

                // If Admin, show all stations and fetch initial data
                if (loginFrom === 'Admin') {
                    if (allStations.length > 0) {
                        stationListChoices.setChoiceByValue('All');

                        const stationNames = allStations.map(s => s.ChannelName);
                        const mountPoints = allStations.map(s => s.MountPoint); 
                        const stationIds = allStations.map(s => s.ID);

                        allStationData = { StationNames: stationNames, MountPoints: mountPoints, StationIds: stationIds };
                        fetchDashboardData({ StationNames: stationNames, MountPoints: mountPoints });

                        GetCampaignsStatus(stationIds);
                    }
                } else {
                    // If not Admin, fetch mapped station IDs
                    $.get(apiConnection + "api/StreamDashboardApi/GetMappedStationsByUserId", { userId: userId })
                        .done(function (mappedResponse) {
                            if (mappedResponse?.StatusCode === 200 && mappedResponse.Entity?.length > 0) {
                                const mappedIds = mappedResponse.Entity.map(id => String(id));
                                // filter choices by mapped stationId
                                const allChoices = stationListChoices._store?.choices || [];
                                const matchedChoices = allChoices.filter(c =>
                                    c.customProperties && mappedIds.includes(String(c.customProperties.stationId))
                                );

                                // Build choices only from matched
                                const matchStationOptions = [
                                    { value: 'All', label: 'All', customProperties: { stationName: 'All', mountPoint: 'All', stationId: null } },
                                    ...matchedChoices.map(c => ({
                                        value: c.value,
                                        label: c.label,
                                        customProperties: c.customProperties
                                    }))
                                ];

                                stationListChoices.setChoices(matchStationOptions, 'value', 'label', true);

                                if (matchedChoices.length === 1) {
                                    const single = matchedChoices[0];
                                    $('#singlestation').removeClass('d-none').text('Station:' + single.customProperties.stationName);
                                    $('#multiplestations').addClass('d-none');

                                    fetchDashboardData({
                                        StationNames: [single.customProperties.stationName],
                                        MountPoints: [single.customProperties.mountPoint]
                                    });

                                    const stationIds = matchedChoices.map(c => c.customProperties.stationId);
                                    GetCampaignsStatus(stationIds);
                                } else if (matchedChoices.length > 1) {
                                    $('#singlestation').addClass('d-none').text('');
                                    $('#multiplestations').removeClass('d-none');
                                    stationListChoices.setChoiceByValue('All');
                                    $('#StationList').prop('disabled', false);

                                    const stationNames = matchedChoices.map(c => c.customProperties.stationName);
                                    const mountPoints = matchedChoices.map(c => c.customProperties.mountPoint);
                                    const stationIds = matchedChoices.map(c => c.customProperties.stationId);

                                    allStationData = { StationNames: stationNames, MountPoints: mountPoints, StationIds: stationIds };
                                    fetchDashboardData({ StationNames: stationNames, MountPoints: mountPoints });

                                    GetCampaignsStatus(stationIds);
                                }
                            } else {
                                Swal.fire("Info", "No mapped stations found for this user.", "info");
                            }
                        })
                        .fail(() => {
                            Swal.fire("Error", "Failed to fetch user-mapped stations.", "error");
                        });
                }
            })
            .fail(() => {
                Swal.fire('Failed', 'Unable to fetch station list.', 'error');
            });
    }

    function GetCampaignsStatus(stationIds) {
        if (!Array.isArray(stationIds) || stationIds.length === 0) return;

        $.ajax({
            url: apiConnection + "api/Campaign/GetCampaignsStatus",
            type: 'GET',
            data: { stationIds: stationIds.join(',') },
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                const hasAnyActive = Array.isArray(response) && response.some(r => r.HasActive === true);
                const $badge = $("#CampaignsStatus");
                $badge.removeClass("bg-success bg-danger");
                $badge.addClass(hasAnyActive ? "bg-success" : "bg-danger");
            },
            error: function () {
                $("#CampaignsStatus").removeClass("bg-success").addClass("bg-danger");
            }
        });
    }

    // Utility: Update badge color
    function updateBadge($el, isHealthy) {
        $el.removeClass("bg-success bg-danger bg-warning");
        $el.addClass(isHealthy ? "bg-success" : "bg-danger");
    }

    // Dynamic List Renderer (shared for all lists)
    function renderStationsList(services, containerSelector, valueKey = null, maxValueOverride = null, sortBy = 'count') {
        const listContainer = $(containerSelector);
        listContainer.empty();

        if (!Array.isArray(services) || services.length === 0) {
            listContainer.append(`
         <li class="bg-transparent text-white d-flex justify-content-between align-items-center mb-2">
             <div>
                <p class="mb-0">
                    <span class="me-2">No data available</span>
                </p>
            </div>
         </li>
        `);
            adjustListHeight(listContainer); // adjust height even if no data
            return;
        }

        // Create paired entries so name and count stay together
        const entries = services.map(s => {
            const name = s.channelName || s.unique_id || s.name || s.stationName || 'Unknown';
            const raw = valueKey ? (s[valueKey] ?? 0) : (s.connections ?? s.totalConnections ?? s.sessions ?? 0);
            const count = Number(raw) || 0;
            return { service: s, name, count };
        });

        // Determine the max used for progress bars
        const maxCount = (typeof maxValueOverride === 'number' && !isNaN(maxValueOverride))
            ? maxValueOverride
            : Math.max(...entries.map(e => e.count), 0);

        // Sort entries: by count desc (default) or by name asc if requested
        if (sortBy === 'name') {
            entries.sort((a, b) => a.name.localeCompare(b.name));
        } else {
            entries.sort((a, b) => {
                if (b.count !== a.count) return b.count - a.count; // primary: count desc
                return a.name.localeCompare(b.name); // tie-breaker: name asc
            });
        }

        // Render sorted entries
        entries.forEach((entry, index) => {
            const name = entry.name === 'KBYGFM' ? 'WABC' : entry.name;
            const count = entry.count;

            const progressWidth = maxCount > 0 ? (count / maxCount) * 100 : 0;
            let progressColor = 'bg-success';
            if (progressWidth <= 25) progressColor = 'bg-danger';
            else if (progressWidth <= 40) progressColor = 'bg-warning';

            const li = `
        <li class="bg-transparent text-white d-flex justify-content-between align-items-center mb-2">
            <div style="max-width: 150px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${name}">
                <p class="mb-0">
                    <span class="me-2">${index + 1}</span> ${name}
                </p>
            </div>

          <div class="d-flex align-items-center gap-2" style="min-width:120px; justify-content:flex-end;">
            <div class="progress flex-grow-1" style="height: 6px; max-width:80px;">
                <div class="progress-bar ${progressColor}" style="width: ${progressWidth.toFixed(0)}%"></div>
            </div>
            <span class="badge bg-primary text-black" style="min-width:45px; text-align:center;">
                ${count}
            </span>
          </div>
        </li>
        `;
            listContainer.append(li);
        });

        // Adjust height after items are rendered
        adjustListHeight(listContainer);
    }

    $('#StationList').on('change', function () {
        const allChoices = stationListChoices._store?.choices || [];
        const selectedValues = (typeof stationListChoices.getValue === 'function')
            ? stationListChoices.getValue(true)
            : $(this).val();

        let selectedList = [];

        if (selectedValues === 'All' || (Array.isArray(selectedValues) && selectedValues.includes('All'))) {
            // Reuse saved allStationData
            fetchDashboardData(allStationData);
            GetCampaignsStatus(allStationData.StationIds);
            return;
        }

        selectedList = allChoices.filter(c =>
            Array.isArray(selectedValues) ? selectedValues.includes(c.value) : c.value === selectedValues
        );

        const stationNamesToSend = selectedList.map(c => c.customProperties?.stationName).filter(Boolean);
        const mountPointsToSend = selectedList.map(c => c.customProperties?.mountPoint).filter(Boolean);
        const stationIdsToSend = selectedList.map(c => c.customProperties?.stationId).filter(Boolean);

        console.log("Selected StationNames:", stationNamesToSend);
        console.log("Selected MountPoints:", mountPointsToSend);

        fetchDashboardData({ StationNames: stationNamesToSend, MountPoints: mountPointsToSend });
        GetCampaignsStatus(stationIdsToSend);
    });

    function adjustListHeight(listContainer) {
        const liElements = listContainer.children();
        const liCount = liElements.length;
        const maxRows = 3;

        if (liCount === 0) return;

        // Calculate real row height based on first <li>
        const rowHeight = liElements.first().outerHeight(true); // includes margin

        // Set max height
        const maxHeight = Math.min(liCount, maxRows) * rowHeight;

        listContainer.css({
            'max-height': maxHeight + 'px',
            'overflow-y': liCount > maxRows ? 'auto' : 'hidden',
            'display': 'block',
            'box-sizing': 'border-box'
        });
    }


});
