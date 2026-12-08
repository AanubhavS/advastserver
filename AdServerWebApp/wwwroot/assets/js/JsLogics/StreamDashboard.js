$(document).ready(function () {
    let listenerChart = null;
    const constLoginFromLayout = localStorage.getItem('LoginFrom');
    const constUserName = localStorage.getItem('UserName');
    let totalListeningHours;
    let averageListeningMinutes;
    let activeSessions;
    let sessionStarts;
    const apiConnection = getAPIConnection();
    const mobileConnection = getMobileAPIConnection();
    const loginFrom = localStorage.getItem('LoginFrom');
    const userId = localStorage.getItem('UserId');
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
    let sessCount = 0;
    // Initial call and auto-refresh
    //fetchDashboardData();
    GetStationList(); // Load station dropdown on page load
    setInterval(refreshDashboardData, 30000); // auto refresh every 30 seconds

    function fetchDashboardData(arg) {
        const offsetMinutes = new Date().getTimezoneOffset() * -1;
        const allChoices = stationListChoices._store?.choices || [];

        let stationNames = [];
        let mountPoints = [];

        // if arg is an object with StationNames/MountPoints, use it (prefer passed mountpoints)
        if (arg && typeof arg === 'object' && (arg.StationNames || arg.MountPoints)) {
            stationNames = Array.isArray(arg.StationNames) ? arg.StationNames : (typeof arg.StationNames === 'string' ? arg.StationNames.split(',').map(s => s.trim()) : []);
            mountPoints = Array.isArray(arg.MountPoints) ? arg.MountPoints : [];

            // If stationNames provided but mountPoints missing, attempt to map them using choices
            if (stationNames.length && mountPoints.length === 0) {
                mountPoints = stationNames.map(name => {
                    const match = allChoices.find(c => c.value === name);
                    return match?.customProperties?.mountPoint ?? null;
                }).filter(Boolean);
            }
        } else if (Array.isArray(arg)) {
            stationNames = arg;
            // map mountPoints from choices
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
            // derive from current selection element
            const selectedValues = typeof stationListChoices.getValue === 'function' ? stationListChoices.getValue(true) : $('#StationList').val();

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

        // final safety: ensure arrays are not null
        stationNames = stationNames || [];
        mountPoints = mountPoints || [];
        const payload = {
            StationNames: stationNames,
            MountPoints: mountPoints,
            ClientOffsetMinutes: offsetMinutes
        };

        lastStationData = payload; // Store last request payload
        console.log('Fetching dashboard for:', payload);
        // DEBUG: view payload in Network tab
        console.log('Sending dashboard request -> StationNames:', stationNames, 'MountPoints:', mountPoints);

        $.ajax({
            url: apiConnection + 'api/StreamDashboardApi/DashboardDataFromDb',
            method: 'POST',
            contentType: 'application/json',
            data: JSON.stringify({
                StationNames: stationNames,
                MountPoints: mountPoints,
                ClientOffsetMinutes: offsetMinutes
            }),
            success: function (response) {
                console.log("Dashboard data response:", response);

                // Extract chart data from first station only (or modify to average/mix later)
                if (Array.isArray(response.connectionHistory) && response.connectionHistory.length > 0) {
                    // Use first station’s history as the reference timeline
                    const baseHistory = response.connectionHistory[0].history || [];
                    const labels = baseHistory.map(p => p.time);
                    const data = new Array(labels.length).fill(0);

                    // Sum values from all stations aligned with base timeline
                    response.connectionHistory.forEach(station => {
                        if (Array.isArray(station.history)) {
                            station.history.forEach((p, idx) => {
                                data[idx] += parseInt(p.value) || 0;
                            });
                        }
                    });

                    renderChart(labels, data);
                } else {
                    renderChart([], [], "No Data");
                }

                // Default placeholders
                $('#topStationTlhCardText').text("No data");
                $('#activeSessionsCardCount').text("0");
                $('#sessionStartsTodayCardCount').text("0");
                $('#bounceRateCard').text("0 %");
                $('#totalListeningHoursCard').text("0 Hours");
                $('#avgListeningTimeCard').text("0 Minutes");

                // Bind Cumulative Stats
                if (response.stationsCumulative) {
                    $('#activeSessionsCardCount').text(response.stationsCumulative.ActiveSessions);
                    sessCount = response.stationsCumulative.ActiveSessions;
                    $('#sessionStartsTodayCardCount').text(response.stationsCumulative.SessionStarts);
                    $('#avgListeningTimeCard').text(response.stationsCumulative.AverageListeningMinutes + " Minutes");
                    $('#bounceRateCard').text((response.stationsCumulative.BounceRate ?? 0) + ' %');
                }

                // Bind Per-Station Stats
                if (Array.isArray(response.stations)) {
                    const stations = response.stations;

                    if (stations.length > 0) {
                        const topStation = stations.reduce((max, s) =>
                            (s.totalListeningHours > max.totalListeningHours ? s : max), stations[0]);

                        const topStationName = topStation.stationName;
                        const displayText = `${topStationName}, ${topStation.totalListeningHours.toLocaleString()} Hours`;

                        $('#topStationTlhCardText').text(displayText);
                        $('#totalListeningHoursCard').text(topStation.totalListeningHours.toLocaleString());
                    }

                    renderStationsList(stations, '.total-listening-hours-list', 'totalListeningHours', 100);
                    renderStationsList(stations, '.average-time-spent-list', 'averageListeningMinutes', 100);
                    renderStationsList(stations, '.active-sessions-list', 'activeSessions', 10);
                    renderStationsList(stations, '.session-starts-list', 'sessionStarts', 40);
                }
            },
            error: function (xhr, status, error) {
                console.error("Dashboard fetch failed:", error);
            }
        });
    }

    // Chart rendering logic
    function renderChart(labels, data) {
        const ctx = document.getElementById('listenerHistoryChart').getContext('2d');

        if (listenerChart) {
            listenerChart.destroy();
        }

        listenerChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Listeners',
                    data: data,
                    backgroundColor: 'rgba(54, 162, 235, 0.2)',
                    borderColor: 'rgba(54, 162, 235, 1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0,
                    pointRadius: 3,

                    pointBackgroundColor: 'rgba(54, 162, 235, 1)',
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    title: {
                        display: true,
                        text: 'Listeners over last 12 hours',
                        font: {
                            size: 16,
                            weight: 'bold'
                        }
                    },
                    legend: {
                        display: false
                    }
                },
                scales: {
                    x: {
                        ticks: {
                            maxRotation: 0,
                            minRotation: 0
                        }
                    },
                    y: {
                        beginAtZero: true,
                        ticks: {
                            stepSize: 1, // Force steps of 1
                            callback: function (value) {
                                return Number.isInteger(value) ? value : null;
                            }
                        }
                    }
                }
            }
        });
    }

    // Generic list rendering for top 3 services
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

        // Step 1: Build array of { name, count, service }
        let entries = services.map(s => {
            const name = s.channelName || s.unique_id || s.name || s.stationName || 'Unknown';
            const raw = valueKey ? (s[valueKey] ?? 0) : (s.connections ?? s.totalConnections ?? s.sessions ?? 0);
            const count = Number(raw) || 0;
            return { service: s, name, count };
        });

        // Step 2: Sort entries by count DESC (highest first)
        entries.sort((a, b) => {
            if (b.count !== a.count) return b.count - a.count; // sort by count
            return a.name.localeCompare(b.name); // tie-breaker: alphabetical
        });

        // Step 3: Find max count for progress bars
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

        // Step 4: Render sorted list
        entries.forEach((entry, index) => {
            let name = entry.name === 'KBYGFM' ? 'WABC' : entry.name;
            let count = entry.count;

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
                <span class="badge bg-primary text-black" style="min-width:45px; text-align:center;">${count}</span>
            </div>
        </li>
        `;

            listContainer.append(li);
        });

        // Adjust height after items are rendered
        adjustListHeight(listContainer);
    }

    // Update total session starts card (from chart data)
    function updateSessionStartsCard(data) {
        const totalSessionStarts = data.reduce((sum, count) => sum + count, 0);
        $('#sessionStartsTodayCardCount').text(totalSessionStarts.toLocaleString());
    }

    // Update active session count
    function updateActiveSessionsUI(activeSessions) {
        let displayValue = activeSessions;

        //if (constLoginFromLayout === "User") {
        //    const randomAdd = Math.floor(Math.random() * 31) + 100; // 100 to 130
        //    displayValue += randomAdd;
        //}

        $("#activeSessionsCardCount").text(displayValue);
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
                // create choices but display only the name
                const stationOptions = [
                    { value: 'All', label: 'All', customProperties: { stationName: 'All', mountPoint: 'All' } },
                    ...allStations.map(station => ({
                        value: station.ChannelName,
                        label: station.ChannelName, // UI shows only name
                        customProperties: {
                            stationName: station.ChannelName,
                            mountPoint: station.MountPoint, // <-- make sure your API returns this property
                            stationId: station.ID
                        }
                    }))
                ];

                // Set choices once (will be filtered for Admin / non-Admin below)
                stationListChoices.setChoices(stationOptions, 'value', 'label', true);

                // If Admin, show all stations
                if (loginFrom === 'Admin') {
                    if (allStations.length > 0) {
                        stationListChoices.setChoiceByValue('All');

                        const stationNames = allStations.map(s => s.ChannelName);
                        const mountPoints = allStations.map(s => s.MountPoint);
                        allStationData = { StationNames: stationNames, MountPoints: mountPoints};
                        // send both arrays
                        fetchDashboardData({ StationNames: stationNames, MountPoints: mountPoints });
                    }
                } else {
                    // If not Admin, fetch mapped station IDs
                    $.get(apiConnection + "api/StreamDashboardApi/GetMappedStationsByUserId", { userId: userId })
                        .done(function (mappedResponse) {
                            if (mappedResponse?.StatusCode === 200 && mappedResponse.Entity?.length > 0) {
                                const mappedIds = mappedResponse.Entity.map(id => id.toString());
                                // get choices from Choices store and filter by mappedIds (matching station.ID)
                                const allChoices = stationListChoices._store?.choices || [];
                                const matchedChoices = allChoices.filter(c =>
                                    c.customProperties && mappedIds.includes(String(c.customProperties.stationId))
                                );

                                const matchStationOptions = [
                                    { value: 'All', label: 'All', customProperties: { stationName: 'All', mountPoint: 'All' } },
                                    ...matchedChoices.map(c => ({
                                        value: c.value,
                                        label: c.label,
                                        customProperties: c.customProperties
                                    }))
                                ];

                                // replace choices with matched ones
                                stationListChoices.setChoices(matchStationOptions, 'value', 'label', true);

                                if (matchedChoices.length === 1) {
                                    const single = matchedChoices[0];
                                    $('#singlestation').removeClass('d-none').text('Station:' + single.customProperties.stationName);
                                    $('#multiplestations').addClass('d-none');

                                    fetchDashboardData({
                                        StationNames: [single.customProperties.stationName],
                                        MountPoints: [single.customProperties.mountPoint]
                                    });
                                } else if (matchedChoices.length > 1) {
                                    $('#singlestation').addClass('d-none').text('');
                                    $('#multiplestations').removeClass('d-none');
                                    stationListChoices.setChoiceByValue('All');
                                    $('#StationList').prop('disabled', false);

                                    const stationNames = matchedChoices.map(c => c.customProperties.stationName);
                                    const mountPoints = matchedChoices.map(c => c.customProperties.mountPoint);
                                    allStationData = { StationNames: stationNames, MountPoints: mountPoints};
                                    fetchDashboardData({ StationNames: stationNames, MountPoints: mountPoints });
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


    //$('#StationList').on('change', function () {
    //    const selectedId = $(this).val();
    //    console.log("Selected Station ID:", selectedId);
    //    fetchDashboardData(selectedId); // Call data fetch when user selects station
    //});

    $('#StationList').on('change', function () {
        const allChoices = stationListChoices._store?.choices || [];
        const selectedValues = (typeof stationListChoices.getValue === 'function')
            ? stationListChoices.getValue(true)
            : $(this).val();

        let selectedList = [];

        if (selectedValues === 'All' || (Array.isArray(selectedValues) && selectedValues.includes('All'))) {
            // Reuse saved allStationData
            fetchDashboardData(allStationData);
            return;
        }

        selectedList = allChoices.filter(c =>
            Array.isArray(selectedValues) ? selectedValues.includes(c.value) : c.value === selectedValues
        );
        const stationNamesToSend = selectedList.map(c => c.customProperties?.stationName).filter(Boolean);
        const mountPointsToSend = selectedList.map(c => c.customProperties?.mountPoint).filter(Boolean);

        console.log("Selected StationNames:", stationNamesToSend);
        console.log("Selected MountPoints:", mountPointsToSend);

        fetchDashboardData({ StationNames: stationNamesToSend, MountPoints: mountPointsToSend });
    });

    //$('#StationList').on('change', function () {
    //    const selectedName = $(this).val();
    //    console.log("Selected Station Name:", selectedName);
    //    fetchDashboardData(selectedName); // 🔁 Now passes name
    //});

    function adjustListHeight(listContainer) {
        const liElements = listContainer.children();
        const liCount = liElements.length;
        const maxRows = 10;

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
