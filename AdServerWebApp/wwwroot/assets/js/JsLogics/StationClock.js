$(document).ready(function () {
    debugger;
    const apiConnection = getAPIConnection();
    const jwtToken = localStorage.getItem('Token');
    const mobileConnection = getMobileAPIConnection();
    const UserId = localStorage.getItem('UserId');
    const loginrole = localStorage.getItem('LoginFrom');
    let selectedStationId = [];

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
                    fetchChannelData(2);
                }
            },
            error: function (error) {
                console.error(error.Message);
            }
        })
    }
    else {
        fetchChannelData(1);
    }
    function fetchChannelData(flag) {
        $("#loader").show();
        function processStations(stations) {
            let stationNames = [];
            let mountPoints = [];

            stations.forEach(st => {
                stationNames.push(st.ChannelName || "");
                mountPoints.push(st.MountPoint || null); 
            });
            fetchStationStatusFromDb(stationNames, mountPoints, function (statusList) {
                stations.forEach(st => {
                    let status = statusList.find(s =>
                        s.ChannelName?.toLowerCase() === (st.ChannelName || "").toLowerCase() ||
                        s.MountPoint?.toLowerCase() === (st.MountPoint || "").toLowerCase()
                    );

                    if (status) {
                        st.EncoderStatus = status.EncoderStatus;
                        st.MetaDataStatus = status.MetaStatus;
                        st.CurrentListenerCount = status.CurrentListenerCount;
                        st.PeakListenerCount = status.PeakListenerCount;
                    }
                });

                renderClockCards(stations);
                $("#loader").hide();
            });
        }
        if (flag === 1) {
            $.ajax({
                url: mobileConnection + 'api/OpenAccess/GetAllChannelDataClock',
                method: 'POST',
                contentType: false,
                success: function (response) {
                    console.log(response);

                    if (response.StatusCode === 200) {
                        processStations(response.Details);
                    } else {
                        $('#stationClockContainer').html('<p class="text-white">No data found</p>');
                    }
                    $("#loader").hide();
                },
                error: function () {
                    $('#stationClockContainer').html('<p class="text-danger">Failed to load data.</p>');
                    $("#loader").hide();
                }
            });
        }
        else {
            const formData = new FormData();
            selectedStationId.forEach(id => formData.append('Ids', id));

            $.ajax({
                url: mobileConnection + 'api/OpenAccess/GetChannelDataClock',
                type: 'POST',
                headers: {
                    Authorization: 'Bearer ' + jwtToken
                },
                data: formData,
                processData: false,
                contentType: false,
                success(response) {
                    if (response.StatusCode === 200) {
                        processStations(response.Details);
                    } else {
                        $('#stationClockContainer').html('<p class="text-white">No data found</p>');
                    }
                    $("#loader").hide();
                },
                error(err) {
                    console.error('Failed to fetch channel data:', err);
                    $("#loader").hide();
                }
            });
        }
    }

    function renderClockCards(data) {
        const container = $('#stationClockContainer');
        container.empty();

        data.forEach(station => {
            let encoderBadge = station.EncoderStatus === true ? "bg-success" : "bg-danger";
            let metaBadge = station.MetaDataStatus === true ? "bg-success" : "bg-danger";

            let encoderBadgeText = station.EncoderStatus === true ? "Connected" : "Disconnected";

            let metaBadgeText = station.MetaDataStatus === true ? "Connected" : "Disconnected";
            encoderBadge = station.ChannelName.toLowerCase() === "kbygfm2" ? "bg-success" : encoderBadge;
            metaBadge = station.ChannelName.toLowerCase() === "kbygfm2" ? "bg-success" : metaBadge;
            encoderBadgeText = station.ChannelName.toLowerCase() === "kbygfm2" ? "Connected" : encoderBadgeText;
            metaBadgeText = station.ChannelName.toLowerCase() === "kbygfm2" ? "Connected" : metaBadgeText;


            const card = `
                <div class="col-sm-6 col-lg-4 col-xl-3">
                    <a  data-stationid="${station.ChannelId}" class="clock_card card h-100">
                        <div class="card-body d-flex flex-column">
                            <div class="d-flex justify-content-between">
                                <h6>${station.ChannelName}</h6>
                                <div>
                                    <p class="mb-0">Encoder Status</p>
                                    <div class="d-flex align-items-center gap-2">
                                        <p class="text-primary mb-0">${encoderBadgeText}</p>
                                        <div class="custom_badge ${encoderBadge}"></div>
                                    </div>
                                </div>
                            </div>

                            <div class="flex-grow-1">
                                <img src="${station.Logo}" alt="" class="station_logo type_2">
                            </div>

                            <div class="d-flex justify-content-between">
                                <p>
                                    Current listener
                                    <span class="text-primary d-block">
                                        ${station.CurrentListenerCount}/${station.PeakListenerCount}
                                    </span>
                                </p>
                                <div>
                                    <p class="mb-0">Metadata Capture</p>
                                    <div class="d-flex align-items-center gap-2">
                                        <p class="text-primary mb-0">${metaBadgeText}</p>
                                        <div class="custom_badge ${metaBadge}"></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </a>
                </div>
            `;
            container.append(card);
        });
    }
    $(document).on('click', '.clock_card', function () {
        var editId = $(this).data('stationid');
        localStorage.setItem("EditStationId", editId);
        window.location.href = "/Home/ClockStation";
    });

    function fetchStationStatusFromDb(stationNames, mountPoints, callback) {
        $.ajax({
            url: apiConnection + "api/ClockApi/StationClockDataFromDb",
            type: "POST",
            contentType: "application/json",
            data: JSON.stringify({
                StationNames: stationNames,
                MountPoints: mountPoints
            }),
            headers: { Authorization: "Bearer " + jwtToken },
            success: function (response) {
                if (response.StatusCode === 200) {
                    callback(response.Details || []);
                } else {
                    console.error("No status data found from DB");
                    callback([]);
                }
            },
            error: function () {
                console.error("Failed to fetch status from DB");
                callback([]);
            }
        });
    }

});