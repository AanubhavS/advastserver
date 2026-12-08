$(document).ready(function () {
    const apiConnection = getAPIConnection();
    const mobileConnection = getMobileAPIConnection();
    const logoutConnection = getLogoutLocation();
    const jwtToken = localStorage.getItem('Token');
    const constUserId = localStorage.getItem('UserId');
    const constLoginFrom = localStorage.getItem('LoginFrom');

    var ShowsChoices = new Choices('#ddlShows', {
        allowHTML: true
    });
    var channellist = new Choices('#ddlChannel', {
        allowHTML: true
    });
    $('#custom').change(function () {
        if ($(this).is(':checked')) {
            $('#datebox, #timebox').removeClass('d-none');
        } else {
            $('#datebox, #timebox').addClass('d-none');
        }
    });
    let countdown = 60;
    function updateCountdownDisplay() {
        $('#refreshCountdown').text(countdown + 's');
    }

    GetChannel();
    function GetChannel() {
        var url = mobileConnection + "api/OpenAccess/GetChannelDetailsWeb";
        $.ajax({
            url: url,
            type: "POST",
            processData: false,
            contentType: false,
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                console.log(response);
                var releaseDayItem = $("#ddlChannel");
                if (channellist) channellist.destroy();
                releaseDayItem.empty();
                releaseDayItem.append("<option selected value='0'>Select Channel</option>");
                $.each(response.Entity, function (index, releaseDay) {
                    var option = $("<option>")
                        .attr("value", releaseDay.ID)
                        .attr("data-mount", releaseDay.MountPoint)
                        .text(releaseDay.ChannelName);

                    if (index === 0) {
                        option.attr("selected", "selected");
                    }

                    releaseDayItem.append(option);
                });
                channellist = new Choices("#ddlChannel", {
                    sorter: function (a, b) {
                        if (a.value === '0') return -1;
                        if (b.value === '0') return 1;
                        return parseInt(a.value) - parseInt(b.value);
                    }
                });
                var channelid = $('#ddlChannel').val();
                GetShowList(channelid);
                updateStats();
            },

            error: function (error) {
                if (error?.responseJSON?.StatusCode === 500) {
                    Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
                } else {
                    location.href = logoutConnection;
                }
            }
        });
    }
    $(document).on('change', '#ddlChannel', function () {

        const channelid = $('#ddlChannel').val();
        GetShowList(channelid);
        updateStats();
        if ($('#custom').is(':checked')) {
            $('#datebox, #timebox').addClass('d-none').val('');

                $('#custom').prop('checked', false);
        }
        updateChart8();
        updateChart90();
    });
    function GetShowList(channelid) {
        $.ajax({
            url: apiConnection + 'api/GeneralTaskApi/GetShowListByStation?id=' + channelid,
            type: "POST",
            contentType: false,
            processData: false,
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                var showlist = $("#ddlShows");
                if (ShowsChoices) ShowsChoices.destroy();
                showlist.empty();

                if (response && response.StatusCode === 200 && Array.isArray(response.Entity)) {
                    $.each(response.Entity, function (index, item) {
                        var option = $("<option>").attr("value", item.Id).text(item.ShowName);
                        showlist.append(option);
                    });
                }

                showlist.prepend("<option selected value='0'>All</option>");

                ShowsChoices = new Choices("#ddlShows", {
                    sorter: function (a, b) {
                        if (a.value === '0') return -1;
                        if (b.value === '0') return 1;
                        return parseInt(a.value) - parseInt(b.value);
                    }
                });
                updateChart24();
                updateChartLastHour();
                updateChart8();
                updateChart90();
            },
            error: function (xhr) {
                Swal.fire("Error", xhr.responseJSON?.Error || "Something went wrong", "error");
            }
        });
    }
    $(document).on('click', '#btn24Hour', function () {
        $('#chart24Hour').removeClass('d-none');
        $(this).addClass('btn-primary').removeClass('btn-outline-secondary');
        $('#chart1Hour').addClass('d-none');
        $('#btn1Hour').removeClass('btn-primary').addClass('btn-outline-secondary');
        $('#hours').html('24');
    });
    $(document).on('click', '#btn1Hour', function () {
        $('#chart1Hour').removeClass('d-none');
        $(this).addClass('btn-primary').removeClass('btn-outline-secondary');
        $('#chart24Hour').addClass('d-none');
        $('#btn24Hour').removeClass('btn-primary').addClass('btn-outline-secondary');
        $('#hours').html('1');
    });
    $(document).on('click', '#btn8days', function () {
        $('#chart8Days').removeClass('d-none');
        $(this).addClass('btn-primary').removeClass('btn-outline-secondary');
        $('#chart90Days').addClass('d-none');
        $('#btn90days').removeClass('btn-primary').addClass('btn-outline-secondary');
        $('#days').html('8');
    });
    $(document).on('click', '#btn90days', function () {
        $('#chart90Days').removeClass('d-none');
        $(this).addClass('btn-primary').removeClass('btn-outline-secondary');
        $('#chart8Days').addClass('d-none');
        $('#btn8days').removeClass('btn-primary').addClass('btn-outline-secondary');
        $('#days').html('90');
    });
    function startCountdownTimer() {
        setInterval(function () {
            countdown--;
            if (countdown < 0) {
                countdown = 60;
              
                updateChart24();
                updateChart8();
                updateStats();
                updateChartLastHour();
                updateChart90();
            }
            updateCountdownDisplay();
        }, 6000); 
    }
    startCountdownTimer();
    //const mediumColors = [
    //    '#FFA07A', '#FF8C00', '#DA70D6', '#20B2AA', '#87CEEB',
    //    '#40E0D0', '#00CED1', '#6495ED', '#1E90FF', '#4169E1',
    //    '#6A5ACD', '#7B68EE', '#8A2BE2', '#9932CC', '#BA55D3',
    //    '#DB7093', '#CD5C5C', '#F4A460', '#D2B48C', '#BDB76B',
    //    '#9ACD32', '#6B8E23', '#3CB371', '#2E8B57'
    //];

    //const groupColors = [
    //    '#FF7F50', '#FFA500', '#FF69B4', '#00BFFF', '#9370DB', '#3CB371'
    //];

    const datasetCount = 6;

    // Generate last 8 days labels
    const days = [];
    const today = new Date();
    for (let i = 7; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const day = d.getDate().toString().padStart(2, '0');
        const month = d.toLocaleString('default', { month: 'short' });
        days.push(`${day}-${month}`);
    }

    
    const ctx24 = document.getElementById('chart24Hour').getContext('2d');
    let labels24 =[];
    let data24 = [];

    const chart24 = new Chart(ctx24, {
        type: 'bar',
        data: {
            labels: labels24,
            datasets: [{
                label: 'Listeners',
                data: data24,
                backgroundColor: '#5D2F77',
                borderRadius: 2,
                barPercentage: 1.0,
                categoryPercentage: 1.0
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: ctx => `Listeners: ${ctx.raw}`,
                        afterLabel: ctx => `Time: ${chart24.data.labels[ctx.dataIndex]}`
                    }
                }
            },
            scales: {
                x: {
                    ticks: {
                        maxRotation: 0,
                        minRotation: 0,
                        autoSkip: false,
                        callback: function (val, index) {
                            return index % 12 === 0 ? this.getLabelForValue(val) : '';
                        }
                    }
                },
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1000
                    }
                }
            }
        }
    });
    $('#ddlShows').on('change', function () {
        countdown = 60;
        updateCountdownDisplay();
        updateStats();
        updateChart24();
        updateChart8();
        updateChartLastHour();
        updateChart90();
    });
    $('.applyClick').on('click', function () {
        const selectedDate = $('#customDate').val(); 
        const selectedTime = $('#customTime').val(); 

        // Step 1: Validate selection
        if (!selectedDate || !selectedTime) {
            Swal.fire({
                icon: 'warning',
                title: 'Missing Input',
                text: 'Please select both date and time.',
            });
            return;
        }

        // Step 2: Validate date is before current time
        const selectedDateTime = new Date(`${selectedDate}T${selectedTime}`);
        const now = new Date();

        if (selectedDateTime >= now) {
            Swal.fire({
                icon: 'error',
                title: 'Invalid Date/Time',
                text: 'Selected date and time must be before the current time.',
            });
            return;
        }
        const formattedDateTime = formatDateTime(selectedDateTime);

      
        countdown = 60;
        updateCountdownDisplay();
        updateChart24(formattedDateTime);
        updateChartLastHour(formattedDateTime);
        updateChart8(formattedDateTime);
        updateChart90(formattedDateTime);
    });


    function updateChart24(startDateTime) {
        var selectedOption = $('#ddlChannel option:selected');
        var channel = selectedOption.data("mount");
        var channelid = $('#ddlChannel').val();
        var show = $("#ddlShows").val();
        if (channel == 'Select Channel') {
            return;
        }
        if (show > 0) {
            var formData = new FormData();
            formData.append("ChannelId", channelid);
            formData.append("ShowId", show);
            formData.append("ChannelMountPoint", channel);
            formData.append("startDateTime", startDateTime??'');
            $.ajax({
                url: apiConnection + 'api/StreamDashboardApi/GetListeners24HourByShow',
                type: "POST",
                data: formData,
                processData: false,
                contentType: false,
                success: function (data) {
                    console.log(data);
                    chart24.data.labels = data.map(x => x.TimeLabel);
                    chart24.data.datasets[0].data = data.map(x => x.ListenerCount);
                    chart24.data.datasets[0].backgroundColor = data.map(x => x.BarColor);
                    chart24.update();
                },
                error: function (err) {
                    console.error("Error fetching chart data", err);
                }
            });
           
        }
        else {
            let url = `api/StreamDashboardApi/GetListeners24Hour?mountPoint=${channel}&channelId=${channelid}`;
            if (startDateTime) url += `&startDateTime=${encodeURIComponent(startDateTime)}`;
        $.ajax({
            url:apiConnection + url,
            method: 'GET',
            success: function (data) {
                console.log(data);
                chart24.data.labels = data.map(x => x.TimeLabel);
                chart24.data.datasets[0].data = data.map(x => x.ListenerCount);
                //chart24.data.datasets[0].backgroundColor = chart24.data.labels.map(
                //    (_, i) => mediumColors[i % mediumColors.length]
                //);
                chart24.data.datasets[0].backgroundColor = data.map(x => x.BarColor);
                chart24.update();
            },
            error: function (err) {
                console.error("Error fetching chart data", err);
            }
        });
        }
    }
  

   
    //const ctx8 = document.getElementById('chart8Days').getContext('2d');
    //let datasets8 = [];
    //for (let i = 0; i < datasetCount; i++) {
    //    datasets8.push({
    //        label: 'Show ' + (i + 1),
    //        data: days.map(() => Math.floor(Math.random() * 8000 + 3000)),
    //        backgroundColor: groupColors[i % groupColors.length],
    //        barPercentage: 0.9,
    //        categoryPercentage: 0.8
    //    });
    //}

    //const chart8 = new Chart(ctx8, {
    //    type: 'bar',
    //    data: {
    //        labels: days,
    //        datasets: datasets8,

    //    },
    //    options: {
    //        responsive: true,
    //        plugins: {
    //            legend: { display: false }
    //        },
    //        scales: {
    //            y: {
    //                beginAtZero: true,
    //                ticks: {
    //                    stepSize: 2000
    //                }
    //            }
    //        }
    //    }
    //});

   


    //function updateChart8() {
    //    //chart8.data.datasets.forEach(ds => {
    //    //    ds.data = days.map(() => Math.floor(Math.random() * 8000 + 3000));
    //    //});
    //    chart8.data.datasets.forEach(ds => {
    //        ds.data = generateSmooth8DayData();
    //    });
    //    chart8.update();
    //}
    //function generateSmooth8DayData(base = 3000, variance = 1000, trend = 300) {
    //    const data = [];
    //    for (let i = 0; i < 8; i++) {
    //        const value = base + i * trend + Math.floor(Math.random() * variance);
    //        data.push(value);
    //    }
    //    return data;
    //}
  
   

    function updateStats() {

        var selectedOption = $('#ddlChannel option:selected');
        var channel = selectedOption.data("mount");
        $.ajax({
            url: apiConnection + `api/StreamDashboardApi/GetConcurrentListeners?mountPoint=${channel}`,
            method: 'GET',
            success: function (data) {
                console.log(data);
                const arrow = data.Current >= data.Yesterday ? "↑" : "↓";
                const colorClass = data.Current >= data.Yesterday ? "text-success" : "text-muted";

                $('#currentTime').text(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
                $('#currentListeners').html(`${arrow} ${data.Current.toLocaleString()}`)
                    .removeClass("text-success text-danger text-muted")
                    .addClass(colorClass);
                $('#Avg').text(data.TodayAvg.toLocaleString());
                $('#High').text(data.TodayHigh.toLocaleString());
                $('#Low').text(data.TodayLow.toLocaleString());

            },
            error: function (err) {
                console.error("Error fetching chart data", err);
            }
        })
      
    }
   
    
    const ctx1h = document.getElementById('chart1Hour').getContext('2d');
    const chart1h = new Chart(ctx1h, {
        type: 'bar',
        data: {
            labels: [], // will be filled dynamically
            datasets: [{
                label: 'Listeners (Last 1 Hour)',
                data: [],
                backgroundColor: [], // colors will be set from API (BarColor)
                borderRadius: 2,
                barPercentage: 1.0,
                categoryPercentage: 1.0
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: ctx => `Listeners: ${ctx.raw}`,
                        afterLabel: ctx => `Time: ${chart1h.data.labels[ctx.dataIndex]}`
                    }
                }
            },
            scales: {
                x: {
                    ticks: {
                        maxRotation: 0,
                        minRotation: 0,
                        autoSkip: false,
                        callback: function (val, index) {
                            // Show every 2nd tick (so it's not overcrowded for 12 bars)
                            return index % 2 === 0 ? this.getLabelForValue(val) : '';
                        }
                    }
                },
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 2000,
                        callback: function (value) {
                            return Number.isInteger(value) ? value : value.toFixed(0);
                        }
                    }
                }
            }
        }
    });


    function updateChartLastHour(startDateTime = null) {
        var selectedOption = $('#ddlChannel option:selected');
        var channel = selectedOption.data("mount");
        var channelid = selectedOption.val();
        var show = $('#ddlShows option:selected').val();
        if (channel === 'Select Channel') return;
        if (show > 0) {
            var formData = new FormData();
            formData.append("ChannelId", channelid);
            formData.append("ShowId", show);
            formData.append("ChannelMountPoint", channel);
            formData.append("startDateTime", startDateTime ?? '');
            $.ajax({
                url: apiConnection + 'api/StreamDashboardApi/GetListenersLastHourByShow',
                type: "POST",
                data: formData,
                processData: false,
                contentType: false,
                success: function (data) {
                    chart1h.data.labels = data.map(x => x.TimeLabel);
                    chart1h.data.datasets[0].data = data.map(x => x.ListenerCount);

                    chart1h.data.datasets[0].backgroundColor = data.map(x => x.BarColor);
                    chart1h.update();
                },
                error: function (err) {
                    console.error("Error fetching chart data", err);
                }
            });

        } else {
            let url = `api/StreamDashboardApi/GetListenersLastHour?mountPoint=${channel}&channelId=${channelid}`;
            if (startDateTime) url += `&startDateTime=${startDateTime}`;
            $.ajax({
                url: apiConnection + url,
                method: 'GET',
                success: function (data) {
                    chart1h.data.labels = data.map(x => x.TimeLabel);
                    chart1h.data.datasets[0].data = data.map(x => x.ListenerCount);
                    chart1h.data.datasets[0].backgroundColor = data.map(x => x.BarColor);
                    chart1h.update();
                },
                error: function (err) {
                    console.error("Error fetching last hour data", err);
                }
            });
        }
    }
    const ctx8 = document.getElementById('chart8Days').getContext('2d');



    //const chart8 = new Chart(ctx8, {
    //    type: 'bar',
    //    data: {
    //        labels: [],
    //        datasets: [] // only one dataset
    //    },
    //    options: {
    //        responsive: true,
    //        plugins: {
    //            legend: { display: true } // show label if you want
    //        },
    //        scales: {
    //            y: {
    //                beginAtZero: true,
    //                ticks: {
    //                    stepSize: 2000
    //                }
    //            }
    //        }
    //    }
    //});
    //const chart8 = new Chart(ctx8, {
    //    type: 'bar',
    //    data: {
    //        labels: [],
    //        datasets: [{
    //            label: 'Listeners',
    //            data: [],
    //            backgroundColor: '#5D2F77',
    //            borderRadius: 2,
    //            barPercentage: 0.5,
    //            categoryPercentage: 0.5
    //        }]
    //    },
    //    options: {
    //        responsive: true,
    //        plugins: {
    //            legend: { display: false } 
    //        },
    //        scales: {
    //            y: {
    //                beginAtZero: true,
    //                ticks: {
    //                    stepSize: 2000
    //                }
    //            }
    //        }
    //    }
    //});

    const chart8 = new Chart(ctx8, {
        type: 'bar',
        data: {
            labels: [],
            datasets: []
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        title: function (tooltipItems) {
                            return tooltipItems[0].dataset.label;
                        },
                        label: function (ctx) {
                            return "Listeners: " + ctx.raw;
                        },
                        afterLabel: function (ctx) {
                            return "Time: " + chart8.data.labels[ctx.dataIndex];
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { stepSize: 2000 }
                }
            }
        }
    });

    
    function updateChart8(startDateTime) {
        var selectedOption = $('#ddlChannel option:selected');
        var channel = selectedOption.data("mount");
        var channelid = $('#ddlChannel').val();
        var show = $("#ddlShows").val();

        if (channel == 'Select Channel') {
            return;
        }

     
        if (show > 0) {
            var formData = new FormData();
            formData.append("ChannelId", channelid);
            formData.append("ShowId", show);
            formData.append("ChannelMountPoint", channel);
            formData.append("startDateTime", startDateTime ?? '');

            $.ajax({
                url: apiConnection + 'api/StreamDashboardApi/GetTotalListenersLast8daysByShow',
                type: "POST",
                data: formData,
                processData: false,
                contentType: false,
                success: function (data) {
                    console.log("8 days show data:", data);

                    chart8.data.labels = data.map(x => x.TimeLabel);

                    chart8.data.datasets = [{
                        label: "Selected Show",
                        data: data.map(x => x.ListenerCount),
                        backgroundColor: data.map(x => x.BarColor),
                        borderRadius: 2,
                        barPercentage: 0.9,
                        categoryPercentage: 0.8
                    }];

                    chart8.update();
                },
                error: function (err) {
                    console.error("Error fetching 8 days chart data", err);
                }
            });
        }

        // ================== CASE 2: ALL SHOWS ==================
        else {
            let url = `api/StreamDashboardApi/GetTotalListenersLast8days?mountPoint=${channel}&channelId=${channelid}`;
            if (startDateTime) url += `&startDateTime=${encodeURIComponent(startDateTime)}`;

            $.ajax({
                url: apiConnection + url,
                method: 'GET',
                success: function (data) {
                    console.log("8 days channel data:", data);

                    // 1. Collect labels
                    const labels = data.map(x => x.Date || x.date);
                    chart8.data.labels = labels;

                    // 2. Collect unique show names
                    const showNames = [...new Set(data.flatMap(d => (d.Listeners || d.listeners).map(l => l.ShowName || l.showName)))];

                    const datasets = showNames.map(show => {
                        // Fill data & colors for this show
                        const showData = data.map(day => {
                            const entry = (day.Listeners || day.listeners).find(l => (l.ShowName || l.showName) === show);
                            return entry ? (entry.ListenerCount || entry.listenerCount) : 0;
                        });

                        const showColors = data.map(day => {
                            const entry = (day.Listeners || day.listeners).find(l => (l.ShowName || l.showName) === show);
                            return entry ? (entry.BarColor || entry.barColor) : "#121212";
                        });

                        return {
                            label: show,
                            data: showData,
                            backgroundColor: showColors,   // 👈 multiple colors now
                            borderRadius: 2,
                            barPercentage: 0.9,
                            categoryPercentage: 0.8
                        };
                    });

                    // 4. Update chart
                    chart8.data.datasets = datasets;
                    chart8.update();
                },
                error: function (err) {
                    console.error("Error fetching 8 days chart data", err);
                }
            });
        }
    }


    const ctx90 = document.getElementById('chart90Days').getContext('2d');
    const chart90 = new Chart(ctx90, {
        type: 'bar',
        data: {
            labels: [],
            datasets: []
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                
            },
            scales: {
                x: {
                    ticks: {
                        maxRotation: 90,
                        minRotation: 45,
                        autoSkip: false,
                        callback: function (val, index) {
                            return index % 5 === 0 ? this.getLabelForValue(val) : '';
                        }
                    }
                },
                y: {
                    beginAtZero: true,
                    ticks: { stepSize: 2000 }
                }
            }
        }
    });

    function updateChart90(startDateTime) {
        var selectedOption = $('#ddlChannel option:selected');
        var channel = selectedOption.data("mount");
        var channelid = $('#ddlChannel').val();
        var show = $("#ddlShows").val();

        if (channel == 'Select Channel') {
            return;
        }

        if (show > 0) {
            var formData = new FormData();
            formData.append("ChannelId", channelid);
            formData.append("ShowId", show);
            formData.append("ChannelMountPoint", channel);
            formData.append("startDateTime", startDateTime ?? '');

            $.ajax({
                url: apiConnection + 'api/StreamDashboardApi/GetTotalListenersLast90daysByShow',
                type: "POST",
                data: formData,
                processData: false,
                contentType: false,
                success: function (data) {
                    console.log("90 days show data:", data);

                    // Labels = TimeLabel
                    chart90.data.labels = data.map(x => x.TimeLabel);

                    chart90.data.datasets = [{
                        label: "Selected Show",
                        data: data.map(x => x.ListenerCount),
                        backgroundColor: data.map(x => x.BarColor),
                        borderRadius: 2,
                        barPercentage: 0.9,
                        categoryPercentage: 0.9
                    }];

                    chart90.update();
                },
                error: function (err) {
                    console.error("Error fetching 90 days chart data", err);
                }
            });
        }

    
        else {
            let url = `api/StreamDashboardApi/GetTotalListenersLast90daysWithShows?mountPoint=${channel}&channelId=${channelid}`;
            if (startDateTime) {
                url += `&startDateTime=${encodeURIComponent(startDateTime)}`;
            }

            $.ajax({
                url: apiConnection + url,
                method: 'GET',
                success: function (data) {
                    console.log("90 days channel data:", data);

                    const labels = data.map(x => x.Date || x.date);
                    chart90.data.labels = labels;

                
                    const showNames = [...new Set(data.flatMap(d => (d.Listeners || d.listeners).map(l => l.ShowName || l.showName)))];

                
                   const datasets = showNames.map(show => {
                // Fill data for this show
                const showData = data.map(day => {
                    const entry = (day.Listeners || day.listeners).find(l => (l.ShowName || l.showName) === show);
                    return entry ? (entry.ListenerCount || entry.listenerCount) : 0;
                });

                // Fill colors for this show (per day)
                const showColors = data.map(day => {
                    const entry = (day.Listeners || day.listeners).find(l => (l.ShowName || l.showName) === show);
                    return entry ? (entry.BarColor || entry.barColor) : "#121212";
                });

                return {
                    label: show,
                    data: showData,
                    backgroundColor: showColors,   // ✅ now per-day colors
                    borderRadius: 2,
                    barPercentage: 0.9,
                    categoryPercentage: 0.9
                };
            });

                  
                    chart90.data.datasets = datasets;
                    chart90.update();
                },
                error: function (err) {
                    console.error("Error fetching 90 days chart data", err);
                }
            });
        }
    }


    function formatDateTime(date) {
        const pad = (n) => (n < 10 ? "0" + n : n);
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
            `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
    }
});
