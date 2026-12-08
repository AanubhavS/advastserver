$(document).ready(function () {
    debugger;
    const apiConnection = getAPIConnection();
    const jwtToken = localStorage.getItem('Token');
    const mobileConnection = getMobileAPIConnection();
    const userId = localStorage.getItem('UserId');
    const loginFrom = localStorage.getItem('LoginFrom');

    $('.stationManagement').DataTable({
        scrollX: true
    });
    let clickedStationId = 0;
    GetStationList();
    $(document).on('click', '#AddStation', function () {
        window.location.href = "/Station/AddStation";
    });
    $(document).on('click', '.btn-delete-row', function () {
        Swal.fire({
            title: "Are you sure?",
            text: "You want to delete the station.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#d33",
            confirmButtonText: "Yes, delete it!",
            cancelButtonText: "Cancel"
        }).then((result) => {
            if (result.isConfirmed) {
                let GroupId = $(this).data('stationid');
                $.ajax({
                    url: mobileConnection + `api/OpenAccess/DeleteChannelDetailsByIdWeb?Id=${GroupId}`,
                    type: "POST",
                    contentType: false,
                    processData: false,
                    success: function (response) {

                        if (response && response.StatusCode === 200) {
                            Swal.fire("Success", response.Message, "success");
                            GetStationList();
                        }
                        else {
                            Swal.fire('Failed', response.Message, 'error');
                        }
                    },
                    error: function (error) {
                        if (error?.responseJSON?.StatusCode === 500) {
                            Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
                            // Handle error appropriately
                        } else {
                            Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
                            // location.href = logoutConnection;
                        }
                    }
                });
            }
        });
    });
    function GetStationList() {
        var url = mobileConnection + "api/OpenAccess/GetChannelDetailsWeb?channelType=All";

        $.ajax({
            url: url,
            type: "POST",
            processData: false,
            contentType: false,
            success: function (response) {
                console.log(response);
                if (response && response.StatusCode === 200) {
                    let stations = response.Entity || [];

                    // If not Admin, filter stations by user mapping
                    if (loginFrom !== 'Admin') {
                        $.get(apiConnection + "api/StreamDashboardApi/GetMappedStationsByUserId", { userId: userId })
                            .done(function (mappedResponse) {
                                if (mappedResponse?.StatusCode === 200 && mappedResponse.Entity?.length > 0) {
                                    const mappedIds = mappedResponse.Entity.map(id => String(id));
                                    stations = stations.filter(s => mappedIds.includes(String(s.ID)));
                                } else {
                                    Swal.fire("Info", "No mapped stations found for this user.", "info");
                                    stations = [];
                                }
                                renderStationsTable(stations);
                            })
                            .fail(() => {
                                Swal.fire("Error", "Failed to fetch user-mapped stations.", "error");
                            });
                    } else {
                        // For Admin show all stations
                        renderStationsTable(stations);
                    }
                } else {
                    Swal.fire("Error", response.Message, "error");
                }
            },
            error: function (error) {
                if (error?.responseJSON?.StatusCode === 500) {
                    console.error(error.responseJSON.Message);
                    Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
                }
            }
        });

        // extracted table rendering logic into a helper
        function renderStationsTable(stations) {
            if (stations.length > 0) {
                if ($.fn.DataTable.isDataTable('.stationManagement')) {
                    currentPageIndex = $('.stationManagement').DataTable().page.info().page;
                    $('.stationManagement').DataTable().destroy();
                }
                $("#tblStationListBody").empty();
                if (!stations || stations.length === 0) {
                    // Show no station found
                    var newRow = `
                            <tr class="text-center">
                               <td colspan="8" > No station found </td>
                            </tr>
                        `;
                    $("#tblStationListBody").append(newRow);
                    return;
                }
                let completedCount = 0;

                for (let i = 0; i < stations.length; i++) {
                    const data = stations[i];
                    const date = new Date(data.CreatedAt);
                    const formattedDate =
                        ("0" + (date.getMonth() + 1)).slice(-2) + "/" +
                        ("0" + date.getDate()).slice(-2) + "/" +
                        date.getFullYear();

                    const renderRow = (groupName, count) => {
                        const newRow = `
                        <tr data-Id='${data.ID}'>
                            <td>${i + 1}</td>
                            <td><a data-stationid="${data.ID}" style="cursor: pointer;" class="text-primary channel-name">${data.ChannelName}</a></td>
                            <td>${data.Description}</td>
                            <td>${groupName}</td>
                            <td>${formattedDate}</td>
                            <td><span class="badge bg-success">Source Active</span></td>
                            <td><span class="text-success"><i class="bi bi-circle-fill me-1"></i>Active</span></td>
                            <td>
                                        
                                <button class="btn btn-sm btn-outline-secondary btn_icon btn-edit-row" title="Edit" data-stationid="${data.ID}">
                                    <i class="bi bi-pencil-square"></i>
                                </button>
                                <button class="btn btn-sm btn-outline-danger btn_icon btn-delete-row" data-stationid="${data.ID}" title="Delete">
                                    <i class="bi bi-trash"></i>
                                </button>
                            </td>
                        </tr>`;
                        $("#tblStationListBody").append(newRow);
                        completedCount++;
                        if (completedCount === stations.length) {
                            $('.stationManagement').DataTable({ scrollX: true }).page(currentPageIndex).draw(false);
                        }
                    };

                    // group details API call
                    let urlStr = "";
                    if (data.ExternalGroup !== null) {
                        urlStr = apiConnection + 'api/StationApi/GetGroupDetailsById?GroupId=' + data.ExternalGroup + '&StationId=' + data.ID;
                    } else {
                        urlStr = apiConnection + 'api/StationApi/GetGroupDetailsById?GroupId=&StationId=' + data.ID;
                    }
                    $.ajax({
                        url: urlStr,
                        type: 'POST',
                        headers: { "Authorization": "Bearer " + jwtToken },
                        success: function (groupRes) {
                            const groupName = groupRes?.Entity?.Name || "N/A";
                            const serverCount = groupRes?.Id || 0;
                            renderRow(groupName, serverCount);
                        },
                        error: function () {
                            renderRow("N/A");
                        }
                    });
                }
            }
        }
    }

    var selectedStationIds = [];

    $(document).on('click', '.btn-add-server', function () {
        clickedStationId = $(this).data('stationid');
        var url = apiConnection + "api/StationApi/GetServerDetails?StationId=" + clickedStationId;

        $.ajax({
            url: url,
            type: "POST",
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    var stationBody = $("#tblServerListBody");
                    stationBody.empty();
                    selectedStationIds = []; // Reset for new user

                    response.Entity.forEach((data, index) => {
                        if (data.Checked && !selectedStationIds.includes(data.Id)) {
                            selectedStationIds.push(data.Id);
                        }

                        var row = `<tr>
                        <td>${index + 1}</td>
                        <td><span class="text-break">${data.Name}</span></td>
                        <td><input type="checkbox" class="station-checkbox" data-stationid="${data.Id}"></td>
                    </tr>`;
                        console.log(row);
                        stationBody.append(row);
                    });

                    // Destroy and reinitialize DataTable
                    if ($.fn.DataTable.isDataTable('#tblStationList')) {
                        $('#tblStationList').DataTable().destroy();
                    }

                    let table = $('#tblStationList').DataTable({
                        paging: true,
                        searching: true,
                        ordering: true,
                        responsive: true,
                        drawCallback: function () {
                            // Restore checkbox states
                            $('.station-checkbox').each(function () {
                                const stationId = $(this).data('stationid');
                                $(this).prop("checked", selectedStationIds.includes(stationId));
                            });

                            // Set Select All checkbox state
                            const allCheckboxes = $('.station-checkbox').length;
                            const checkedCount = $('.station-checkbox:checked').length;
                            $('#selectAllServer').prop('checked', allCheckboxes > 0 && allCheckboxes === checkedCount);
                        }
                    });

                    // Add select all header if not already added
                    //if ($("#tblStationList thead tr th input#selectAllServer").length === 0) {
                    //    $("#tblStationList thead tr th:last-child").html('<input type="checkbox" id="selectAllServer"/>');
                    //}

                    $('.btn-save').attr('data-stationid', clickedStationId);
                    $('.modal').modal('show');
                } else {
                    $("#tblServerListBody").html('<tr><td colspan="3">No data found</td></tr>');
                }
            }
        });
    });

    // Checkbox change tracking
    $(document).on("change", ".station-checkbox", function () {
        const stationId = $(this).data("stationid");
        if ($(this).is(":checked")) {
            if (!selectedStationIds.includes(stationId)) {
                selectedStationIds.push(stationId);
            }
        } else {
            selectedStationIds = selectedStationIds.filter(id => id !== stationId);
        }

        // Update Select All checkbox state
        const allCheckboxes = $('.station-checkbox').length;
        const checkedCount = $('.station-checkbox:checked').length;
        $('#selectAllServer').prop('checked', allCheckboxes > 0 && allCheckboxes === checkedCount);
    });

    // Select all functionality (all pages)
    $(document).on("change", "#selectAllServer", function () {
        var isChecked = $(this).is(":checked");

        // Select all rows in DataTable (even across pages)
        var table = $('#tblServerList').DataTable();
        table.rows().every(function () {
            var $checkbox = $(this.node()).find('.station-checkbox');
            const stationId = $checkbox.data("stationid");

            $checkbox.prop("checked", isChecked);
            if (isChecked) {
                if (!selectedStationIds.includes(stationId)) {
                    selectedStationIds.push(stationId);
                }
            } else {
                selectedStationIds = selectedStationIds.filter(id => id !== stationId);
            }
        });
    });


    $(document).on('click', '.close-btn', function () {
        $('.modal').find('input[type="checkbox"]').prop('checked', false);
    });
    $(document).on('click', '.btn-save', function () {
        var Ids = clickedStationId;
        var ServerId = [];
        if (!Ids) {
            Swal.fire("Error", "Invalid User ID", "error");
            return;
        }

        if (selectedStationIds.length === 0) {
            Swal.fire("Warning", "Please select at least one Server.", "warning");
            return;
        }

        var formData = new FormData();
        formData.append('StationId', Ids);
        selectedStationIds.forEach((id, index) => {
            formData.append(`ServerId[${index}]`, id);
        });

        $.ajax({
            url: apiConnection + "api/StationApi/MapServerToStation", // <-- update to actual API
            type: "POST",
            data: formData,
            contentType: false,
            processData: false,
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    $('.modal').modal('hide');
                    Swal.fire("Success", response.Message, "success");
                    selectedStationIds = []; // reset after saving
                } else {
                    Swal.fire("Error", response.Message, "error");
                }
            },
            error: function (error) {
                console.error(error?.responseJSON?.Message || error);
                Swal.fire("Error", "Internal Server Error", "error");
            }
        });
    });
    $(document).on('click', '.channel-name', function () {
        var editId = $(this).data('stationid');
        localStorage.setItem("EditStationId", editId);
        window.location.href = "/Station/EditStation";
    });
    $(document).on('click', '.btn-edit-row', function () {
        var editId = $(this).data('stationid');
        localStorage.setItem("EditStationId", editId);
        window.location.href = "/Station/EditStation";
    });
    $('[data-bs-toggle="tooltip"]').tooltip();
    //$(document).on('click', '.btn-add-row', function () {
    //    var stationId = $(this).data('stationid');
    //    localStorage.setItem('ClickedStationId', stationId);
    //    window.location.href = "/publisher/PublisherSetting";
    //})
    $(document).on('change', '.channel-type-radio', function () {
        $('.channel-type-radio').not(this).prop('checked', false); // Uncheck all others

        const selectedType = $(this).data('type'); // 'All', 'Mobile', 'Stream'
        fetchChannelDataByType(selectedType);
    });
    function fetchChannelDataByType(channelType) {
        const mobileConnection = getMobileAPIConnection(); // Already defined
        const url = `${mobileConnection}api/OpenAccess/GetChannelDetailsWeb?channelType=${channelType}`;

        $.ajax({
            url: url,
            type: "POST",
            processData: false,
            contentType: false,
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    console.log("Fetched channels of type:", channelType);
                    console.table(response.Entity); // You can use this to refresh UI if needed
                    // Optional: Update UI
                    updateStationList(response.Entity);
                } else {
                    Swal.fire("Error", response.Message, "error");
                }
            },
            error: function () {
                Swal.fire("Error", "Failed to fetch channel data.", "error");
            }
        });
    }
    function updateStationList(stations) {
        if ($.fn.DataTable.isDataTable('.stationManagement')) {
            currentPageIndex = $('.stationManagement').DataTable().page.info().page;
            $('.stationManagement').DataTable().destroy();
        }

        $("#tblStationListBody").empty();

        let completedCount = 0;

        for (let i = 0; i < stations.length; i++) {
            const data = stations[i];
            const date = new Date(data.CreatedAt);
            const formattedDate = ("0" + (date.getMonth() + 1)).slice(-2) + "/" +
                ("0" + date.getDate()).slice(-2) + "/" +
                date.getFullYear();

            const renderRow = (groupName, count) => {
                const newRow = `
            <tr data-Id='${data.ID}'>
                <td>${i + 1}</td>
                <td><a data-stationid="${data.ID}" style="cursor: pointer;" class="text-primary channel-name">${data.ChannelName}</a></td>
                <td>${data.Description}</td>
                <td>${groupName}</td>
                <td>${formattedDate}</td>
                <td><span class="badge bg-success">Source Active</span></td>
                <td><span class="text-success"><i class="bi bi-circle-fill me-1"></i>Active</span></td>
                <td>
                    <button class="btn btn-sm btn-outline-primary btn_icon btn-add-server mb-1" data-stationid="${data.ID}" title="View Servers">
                            Servers <span>(0)</span>
                    </button><br />
                    <button class="btn btn-sm btn-outline-secondary btn_icon btn-edit-row" title="Edit" data-stationid="${data.ID}">
                        <i class="bi bi-pencil-square"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger btn_icon btn-delete-row" data-stationid="${data.ID}" title="Delete">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>`;
                $("#tblStationListBody").append(newRow);

                completedCount++;
                if (completedCount === stations.length) {
                    $('.stationManagement').DataTable({ scrollX: true }).page(currentPageIndex || 0).draw(false);
                }
            };

            // Call group API
            let urlStr = "";
            if (data.ExternalGroup !== null) {
                urlStr = apiConnection + 'api/StationApi/GetGroupDetailsById?GroupId=' + data.ExternalGroup + '&StationId=' + data.ID;
            } else {
                urlStr = apiConnection + 'api/StationApi/GetGroupDetailsById?GroupId=&StationId=' + data.ID;
            }

            $.ajax({
                url: urlStr,
                type: 'POST',
                headers: { "Authorization": "Bearer " + jwtToken },
                success: function (groupRes) {
                    const groupName = groupRes?.Entity?.Name || "N/A";
                    const serverCount = groupRes?.Id || 0;
                    renderRow(groupName, serverCount);
                },
                error: function () {
                    renderRow("N/A", 0);
                }
            });
        }
    }

});