$(document).ready(function () {
    const apiConnection = getAPIConnection();
    const jwtToken = localStorage.getItem('Token');
    const mobileConnection = getMobileAPIConnection();
    const userId = localStorage.getItem('UserId');
    const loginFrom = localStorage.getItem('LoginFrom');

    let reportTable;
    // --- Dropdown + Radio Setup ---
    const mountChoices = new Choices('#MountList', { removeItemButton: false, shouldSort: false });
    const stationChoices = new Choices('#StationList', { removeItemButton: false, shouldSort: false });

    loadMountDropdown();
    loadStationDropdown();

    // Toggle visibility between Mount/Station dropdowns
    $('input[name="searchType"]').on('change', function () {
        const selected = $(this).val();
        if (selected === 'mount') {
            $('#mountDropdownRow').show();
            $('#stationDropdownRow').hide();
        } else {
            $('#mountDropdownRow').hide();
            $('#stationDropdownRow').show();
        }
    });

    // --- Load Mountpoints ---
    function loadMountDropdown() {
        $.ajax({
            url: apiConnection + "api/GeneralTaskApi/GetMountPointsLive",
            method: "GET",
            headers: { "Authorization": "Bearer " + jwtToken },
            success: function (response) {
                if (response.StatusCode === 200 && response.Entity?.length) {
                    // Add "All" as the first default option
                    const mountOptions = [
                        { value: "All", label: "All", selected: true }, // Default
                        ...response.Entity.map(m => ({
                            value: m.MountPoint,
                            label: m.MountPoint
                        }))
                    ];
                    mountChoices.clearChoices();
                    mountChoices.setChoices(mountOptions, 'value', 'label', true);
                } else {
                    mountChoices.setChoices([{ value: '', label: 'No mountpoints found' }]);
                }
            },
            error: function () {
                mountChoices.setChoices([{ value: '', label: 'Error loading mountpoints' }]);
            }
        });
    }

    // --- Load Stations ---
    let stationMountMap = {}; // store station → mountpoints mapping

    function loadStationDropdown() {
        $.post(mobileConnection + "api/OpenAccess/GetChannelDetailsWeb")
            .done(function (res) {
                if (res?.StatusCode === 200 && res.Entity?.length) {
                    const stationOptions = [
                        { value: "All", label: "All", selected: true } // Default option
                    ];

                    res.Entity.forEach(s => {
                        stationOptions.push({
                            value: s.ChannelName,
                            label: s.ChannelName
                        });

                        // Store mountpoint for this station (null or blank if not available)
                        stationMountMap[s.ChannelName] = s.MountPoint ?? "";
                    });

                    stationChoices.clearChoices();
                    stationChoices.setChoices(stationOptions, "value", "label", true);
                } else {
                    stationChoices.setChoices([{ value: "", label: "No stations found" }]);
                }
            })
            .fail(() => {
                stationChoices.setChoices([{ value: "", label: "Failed to load stations" }]);
            });
    }

    function initReportTable(reportData) {
        // Destroy existing table if it exists
        if ($.fn.DataTable.isDataTable("#tblGeneratedReport")) {
            $("#tblGeneratedReport").DataTable().clear().destroy();
        }

        // Initialize DataTable
        reportTable = $("#tblGeneratedReport").DataTable({
            data: reportData,
            paging: true,
            searching: true,
            ordering: true,
            pageLength: 10,
            caseInsensitive: true,
            language: {
                search: "Search :"
            },
            columns: [
                { data: "srNo" },
                { data: "mountPoint" },
                { data: "artist" },
                { data: "track" },
                { data: "startTime" },
                { data: "endTime" },
                { data: "listeners" },
                { data: "duration" },
                { data: "tlh" },
                { data: "rawMeta" }
            ]
        });
    }

    // Start Date change event
    $("#StartDate").on("change", function () {
        const startDate = new Date($(this).val());
        const endDateVal = $("#EndDate").val();

        if (endDateVal) {
            const endDate = new Date(endDateVal);

            if (startDate > endDate) {
                swal.fire("Warning", "Start Date cannot be after End Date.", "warning");
                $(this).val(""); // Clear invalid Start Date
            }
        }
    });

    // End Date change event
    $("#EndDate").on("change", function () {
        const endDate = new Date($(this).val());
        const startDateVal = $("#StartDate").val();

        if (startDateVal) {
            const startDate = new Date(startDateVal);

            if (endDate < startDate) {
                swal.fire("Warning", "End Date cannot be before Start Date.", "warning");
                $(this).val(""); // Clear invalid End Date
            }
        }
    });

    // Central Date validation function
    function validateDates() {
        const startDateVal = $("#StartDate").val();
        const endDateVal = $("#EndDate").val();

        // --- Date validation ---
        if (!startDateVal || !endDateVal) {
            swal.fire("Warning", "Please select both Start Date and End Date.", "warning");
            return false;
        }

        const startDate = new Date(startDateVal);
        const endDate = new Date(endDateVal);

        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
            swal.fire("Error", "Invalid date format.", "error");
            return false;
        }

        if (startDate > endDate) {
            swal.fire("Warning", "Start Date cannot be after End Date.", "warning");
            return false;
        }

        const today = new Date();
        if (startDate > today || endDate > today) {
            swal.fire("Info", "Dates cannot be in the future.", "info");
            return false;
        }

        // --- Dropdown validation ---
        const selectedType = $('input[name="searchType"]:checked').val();
        if (!selectedType) {
            swal.fire("Warning", "Please select search type (Mount or Station).", "warning");
            return false;
        }

        let selectedValue = "";
        if (selectedType === "mount") {
            selectedValue = $("#MountList").val();
        } else {
            selectedValue = $("#StationList").val();
        }

        if (!selectedValue || selectedValue.trim() === "") {
            swal.fire("Warning", `Please select a valid ${selectedType === "mount" ? "Mount Point" : "Station"}.`, "warning");
            return false;
        }

        return true;
    }


    // Generate Report button click
    $("#generateReportBtn").on("click", function () {
        if (!validateDates()) return;

        const startDate = $("#StartDate").val();
        const endDate = $("#EndDate").val();

        let searchType = $('input[name="searchType"]:checked').val();
        let searchValues = [];

        if (searchType === "mount") {
            const selected = mountChoices.getValue(true); // get selected value(s)
            searchValues = Array.isArray(selected) ? selected : [selected];

            if (searchValues.includes("All")) {
                // Get all mountpoints from DOM safely
                const allMounts = $("#MountList option")
                    .map(function () {
                        const val = $(this).val();
                        return val && val !== "All" ? val : null;
                    })
                    .get();

                searchValues = allMounts.length ? allMounts : [""];
            }

            // ensure at least empty value
            searchValues = searchValues.length ? searchValues : [""];
        }

        else if (searchType === "station") {
            const stationValue = $("#StationList").val();

            if (!stationValue) {
                searchValues = [""]; // no station selected → pass empty
            }
            else if (stationValue === "All") {
                const mounts = Object.values(stationMountMap).filter(v => v && v.trim() !== "");
                searchValues = mounts.length ? mounts : [""]; // if all mounts empty → pass empty
            }
            else {
                const mount = stationMountMap[stationValue];
                searchValues = mount && mount.trim() !== "" ? [mount] : [""]; // if mountpoint null → pass empty
            }
        }

        $.ajax({
            url: apiConnection + "api/GeneralTaskApi/GetSoundExchangeData",
            type: "GET",
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            data: {
                startDate,
                endDate,
                searchType,
                searchValues: searchValues.join(",")
            },
            success: function (response) {
                if (response && response.StatusCode === 200 && response.Entity?.length) {
                    const reportData = response.Entity;
                    $("#reportSection").show();
                    initReportTable(reportData);
                } else {
                    const reportData = response.Entity;
                    $("#reportSection").show();
                    initReportTable(reportData);
                }
            },
            error: function (err) {
                Swal.fire("Error", "Something went wrong while fetching data", "error");
                console.error(err);
            }
        });
    });

    // Export button click
    $("#exportSoundExBtn").on("click", function () {
        if (!validateDates()) return;

        const startDate = $("#StartDate").val();
        const endDate = $("#EndDate").val();

        let searchType = $('input[name="searchType"]:checked').val();
        let searchValues = [];

        if (searchType === "mount") {
            const selected = mountChoices.getValue(true);
            searchValues = Array.isArray(selected) ? selected : [selected];

            if (searchValues.includes("All")) {
                const allMounts = $("#MountList option")
                    .map(function () {
                        const val = $(this).val();
                        return val && val !== "All" ? val : null;
                    })
                    .get();

                searchValues = allMounts.length ? allMounts : [""];
            }

            searchValues = searchValues.length ? searchValues : [""];
        } else if (searchType === "station") {
            const stationValue = $("#StationList").val();

            if (!stationValue) {
                searchValues = [""];
            } else if (stationValue === "All") {
                const mounts = Object.values(stationMountMap).filter(v => v && v.trim() !== "");
                searchValues = mounts.length ? mounts : [""];
            } else {
                const mount = stationMountMap[stationValue];
                searchValues = mount && mount.trim() !== "" ? [mount] : [""];
            }
        }

        // Build URL including all parameters
        const url = `${apiConnection}api/GeneralTaskApi/ExportSoundExchangeData` +
            `?startDate=${encodeURIComponent(startDate)}` +
            `&endDate=${encodeURIComponent(endDate)}` +
            `&searchType=${encodeURIComponent(searchType)}` +
            `&searchValues=${encodeURIComponent(searchValues.join(","))}`;

        $.ajax({
            url: url,
            type: "GET",
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            xhrFields: {
                responseType: 'blob' // important for file downloads
            },
            success: function (data, status, xhr) {
                const blob = new Blob([data], { type: "text/csv" });
                const downloadUrl = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = downloadUrl;

                // Get filename from header or default
                const disposition = xhr.getResponseHeader("Content-Disposition");
                let filename = "SoundExchangeReport.csv";
                if (disposition && disposition.includes("filename=")) {
                    filename = disposition.split("filename=")[1].split(";")[0].replace(/"/g, "").trim();
                }

                a.download = filename;
                document.body.appendChild(a);
                a.click();
                a.remove();
                URL.revokeObjectURL(downloadUrl);
            },
            error: function () {
                Swal.fire("Error", "Failed to export report.", "error");
            }
        });
    });



});
