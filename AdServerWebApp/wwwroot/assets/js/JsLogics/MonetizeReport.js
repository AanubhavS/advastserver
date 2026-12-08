$(document).ready(function () {
    const apiConnection = getAPIConnection();
    const jwtToken = localStorage.getItem('Token');
    const mobileConnection = getMobileAPIConnection();
    const userId = localStorage.getItem('UserId');
    const loginFrom = localStorage.getItem('LoginFrom');

    //Upload csv button show/hide logic
    if (loginFrom === 'Admin') {
        $('#uploadCsvBtn').removeClass('d-none'); // Show button
        $('#downloadSampleBtn').removeClass('d-none'); // Show button
    }

    //Date picker logic
    function formatDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    // Set initial values
    $('#StartDate').val(formatDate(startOfMonth));
    $('#EndDate').val(formatDate(today));

    // Set min/max limits
    const maxDate = formatDate(today);
    const minDateObj = new Date(today.getFullYear(), today.getMonth() - 13, today.getDate());
    const minDate = formatDate(minDateObj);

    $('#StartDate, #EndDate').attr('min', minDate).attr('max', maxDate);

    const stationListChoices = new Choices('#StationList', {
        removeItemButton: false,
        shouldSort: false,
        allowHTML: true
    });

    loadStationDropdown();

    document.getElementById('uploadCsvBtn').addEventListener('click', function () {
        var modal = new bootstrap.Modal(document.getElementById('csvUploadModal'));
        modal.show();
    });

    // Upload and handle override confirmation
    $('#uploadCsvConfirmBtn').on('click', function () {
        var fileInput = document.getElementById('csvFileInput');
        if (fileInput.files.length === 0) {
            Swal.fire('Warning', 'Please select a CSV file first.', 'warning');
            return;
        }

        var file = fileInput.files[0];
        var fileName = file.name;
        var fileExtension = fileName.split('.').pop().toLowerCase();

        if (fileExtension !== 'csv') {
            Swal.fire('Error', 'Only CSV files are allowed.', 'error');
            return;
        }

        var formData = new FormData();
        formData.append("File", file); // Required for UploadCsvRequest.File
        formData.append("OverrideExisting", false); // Initially false

        $.ajax({
            url: apiConnection + 'api/MonetizeApi/UploadCsv',
            method: 'POST',
            processData: false,
            contentType: false,
            headers: {
                'Authorization': 'Bearer ' + jwtToken
            },
            data: formData,
            success: function (response) {
                if (response.StatusCode === 200) {
                    if (response.Exists) {
                        Swal.fire({
                            title: "Data already exists!",
                            text: "Do you want to override today's data?",
                            icon: "warning",
                            showCancelButton: true,
                            confirmButtonText: "Yes, override it!"
                        }).then((result) => {
                            if (result.isConfirmed) {
                                // Prepare formData again with override flag = true
                                var overrideFormData = new FormData();
                                overrideFormData.append("File", file);
                                overrideFormData.append("OverrideExisting", true); // Now true

                                $.ajax({
                                    url: apiConnection + 'api/MonetizeApi/UploadCsv',
                                    method: 'POST',
                                    processData: false,
                                    contentType: false,
                                    headers: {
                                        'Authorization': 'Bearer ' + jwtToken
                                    },
                                    data: overrideFormData,
                                    success: function (res) {
                                        Swal.fire('Success', res.Message, 'success').then(() => {
                                            location.reload();
                                        });
                                    },
                                    error: function (err) {
                                        Swal.fire('Error', 'Failed to override and upload CSV.', 'error');
                                        console.error(err);
                                    }
                                });
                            }
                        });
                    } else {
                        Swal.fire('Success', response.Message, 'success').then(() => {
                            location.reload();
                        });
                    }
                } else {
                    Swal.fire('Error', response.Message || 'Unexpected status code: ' + response.StatusCode, 'error');
                }
            },
            error: function (xhr) {
                let errMessage = 'Upload failed. Please try again.';

                if (xhr.responseJSON && xhr.responseJSON.Message) {
                    // API returned JSON with Message property
                    errMessage = xhr.responseJSON.Message;
                }
                //else if (xhr.responseJSON && xhr.responseJSON.Details) {
                //    // API returned Details property (from catch block)
                //    errMessage = xhr.responseJSON.Details;
                //}
                //else if (xhr.responseText) {
                //    // Sometimes API returns raw text
                //    errMessage = xhr.responseText;
                //}
                Swal.fire({
                    icon: 'error',
                    title: 'Error',
                    html: errMessage.replace(/\n/g, '<br>')
                });
                console.error('Upload CSV Error:', xhr);
            }
        });
    });

    function loadStationDropdown() {
        stationListChoices.clearChoices();

        $.post(mobileConnection + "api/OpenAccess/GetChannelDetailsWeb")
            .done(function (stationResponse) {
                if (stationResponse?.StatusCode !== 200) {
                    Swal.fire("Error", stationResponse.Message || "No stations found.", "error");
                    return;
                }

                const allStations = stationResponse.Entity;
                const startDate = $('#StartDate').val();
                const endDate = $('#EndDate').val();

                if (loginFrom === 'Admin') {
                    // Add 'All' + actual station list
                    const stationOptions = [{
                        value: 'All',
                        label: 'All',
                        customProperties: { stationId: 'all' }
                    }, ...allStations.map(station => ({
                        value: station.ChannelName,
                        label: station.ChannelName,
                        customProperties: { stationId: station.ID }
                    }))];

                    stationListChoices.setChoices(stationOptions, 'value', 'label', true);

                    // Default to "All"
                    stationListChoices.setChoiceByValue('All');
                    loadMonetizeSummary('All', startDate, endDate, allStations.map(s => s.ChannelName));
                } else {
                    $.get(apiConnection + "api/StreamDashboardApi/GetMappedStationsByUserId", { userId: userId })
                        .done(function (mappedResponse) {
                            if (mappedResponse?.StatusCode === 200 && mappedResponse.Entity?.length > 0) {
                                const mappedIds = mappedResponse.Entity.map(id => id.toString());
                                const matchedStations = allStations.filter(station =>
                                    mappedIds.includes(station.ID.toString())
                                );

                                if (matchedStations.length === 1) {
                                    const singleStation = matchedStations[0];
                                    $('#singlestation').removeClass('d-none').text('Station: ' + singleStation.ChannelName);
                                    $('#multiplestations').addClass('d-none');
                                    loadMonetizeSummary(singleStation.ChannelName, startDate, endDate, [singleStation.ChannelName]);
                                } else if (matchedStations.length > 1) {
                                    $('#singlestation').addClass('d-none').text('');
                                    $('#multiplestations').removeClass('d-none');

                                    const stationOptions = [{
                                        value: 'All',
                                        label: 'All',
                                        customProperties: { stationId: 'all' }
                                    }, ...matchedStations.map(station => ({
                                        value: station.ChannelName,
                                        label: station.ChannelName,
                                        customProperties: { stationId: station.ID }
                                    }))];

                                    stationListChoices.setChoices(stationOptions, 'value', 'label', true);

                                    stationListChoices.setChoiceByValue('All');
                                    loadMonetizeSummary('All', startDate, endDate, matchedStations.map(s => s.ChannelName));
                                } else {
                                    Swal.fire("Info", "No matched stations found.", "info");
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


    //Cards
    function loadMonetizeSummary(stationName, startDate, endDate, allStationsArray) {
        $("#loader").show();

        $.ajax({
            url: apiConnection + "api/MonetizeApi/GetMonetizeSummary",
            method: 'POST',
            contentType: 'application/json',
            data: JSON.stringify({
                stationNames: allStationsArray,
                startDate: startDate,
                endDate: endDate
            }),
            headers: { 'Authorization': 'Bearer ' + jwtToken },
            success: function (data) {
                $('#revenueTotal').text('$' + (data.RevenueTotal ?? 0).toFixed(2));
                $('#inventoryTotal').text(data.InventoryTotal ?? 0);
                $('#fillRateTotal').text(((data.FillRateTotal ?? 0).toFixed(2)) + '%');
                $('#impressionsTotal').text(data.ImpressionsTotal ?? 0);

                renderLineChart('revenueChart', 'Revenue', data.Labels ?? [], data.Revenue ?? []);
                renderLineChart('inventoryChart', 'Inventory', data.Labels ?? [], data.Inventory ?? []);
                renderLineChart('fillRateChart', 'Fill Rate', data.Labels ?? [], data.FillRate ?? []);
                renderLineChart('impressionsChart', 'Impressions', data.Labels ?? [], data.Impressions ?? []);
            },
            error: function () {
                Swal.fire('Error', 'Failed to load monetize data.', 'error');
            },
            complete: function () {
                $("#loader").hide();
            }
        });
    }

    let chartInstances = {}; // Global object to store chart references
    function renderLineChart(canvasId, label, labels, data) {
        // Destroy existing chart if any
        if (chartInstances[canvasId]) {
            chartInstances[canvasId].destroy();
        }

        const ctx = document.getElementById(canvasId).getContext('2d');

        chartInstances[canvasId] = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: label,
                    data: data,
                    borderWidth: 2,
                    fill: false,
                    tension: 0.3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }

    //Normal start/end date & station change workflow
    function triggerSummaryLoad() {
        let selectedStation = null;
        let allStationsList = [];

        if (!$('#multiplestations').hasClass('d-none')) {
            selectedStation = $('#StationList').val();

            if (selectedStation === 'All') {
                // Get all station options from DOM, skip "All"
                allStationsList = Array.from(document.querySelectorAll('#StationList option'))
                    .filter(opt => opt.value && opt.value !== 'All')
                    .map(opt => opt.value);
            } else {
                allStationsList = [selectedStation];
            }
        } else {
            const badgeText = $('#singlestation').text();
            selectedStation = badgeText.replace("Station: ", "").trim();
            allStationsList = [selectedStation];
        }

        const startDateStr = $('#StartDate').val();
        const endDateStr = $('#EndDate').val();

        // Validate inputs
        if (!selectedStation || !startDateStr || !endDateStr) return;

        const startDate = new Date(startDateStr);
        const endDate = new Date(endDateStr);

        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
            Swal.fire('Invalid Date', 'Please select valid start and end dates.', 'warning');
            return;
        }

        if (startDate > endDate) {
            Swal.fire('Invalid Date Range', 'Start date must be earlier than or equal to end date.', 'warning');
            return;
        }

        // Final call with correct list
        loadMonetizeSummary(selectedStation, startDateStr, endDateStr, allStationsList);
    }

    $('#StationList').on('change', triggerSummaryLoad);
    document.querySelector('#StationList').addEventListener('choice', triggerSummaryLoad);

    // Trigger on date changes
    $('#StartDate, #EndDate').on('change', triggerSummaryLoad);

})