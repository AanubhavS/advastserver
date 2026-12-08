$(document).ready(function () {
    const apiConnection = getAPIConnection();
    const mobileConnection = getMobileAPIConnection();
    const jwtToken = localStorage.getItem('Token');
    const monetizeId = localStorage.getItem('monetizeEditId');
    let scheduledEvents = {};
    let allDatesInRange = [];
    let currentWeekIndex = 0;
    let editMode = false;
    let ddlPublisherChoice = new Choices('#ddlPublisher');
    $(document).on('change', '#fileUpload', function () {
        const file = $('#fileUpload')[0].files[0];
        $('#fileName').removeClass('d-none').text(file.name);
        $('#fileError').addClass('d-none');
    })
    $('input[name="Schedule"]').on('change', function () {
        if ($('#forScheduled').is(':checked')) {
            $('#SartEndDate').removeClass('d-none');
            $('#calendarTable').hide();
            $('#prevWeek, #nextWeek').hide();
            $('#currentWeekDisplay').text('');
        } else if ($('#forNow').is(':checked')) {
            $('#SartEndDate').addClass('d-none');
            const startDate = new Date();
            const endDate = new Date();
            endDate.setFullYear(startDate.getFullYear() + 1);
//            endDate.setDate(startDate.getDate() + 6);
            allDatesInRange = getDatesInRange(startDate, endDate);
            currentWeekIndex = 0;
            renderCalendarForCurrentWeek();
        }
    });

    $('#calendarTable').hide();
    $('#prevWeek').hide();
    $('#nextWeek').hide();
    $('#currentWeekDisplay').text('');
    function formatDateKey(date, timeStr) {
        const yyyy = date.getFullYear();
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const dd = String(date.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}_${timeStr}`;
    }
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

    function renderCalendarForCurrentWeek() {
        const $calendarBody = $('#calendarBody');
        const $calendarTableHead = $('#calendarTable thead tr');
        $calendarBody.empty();
        $calendarTableHead.empty();

        $calendarTableHead.append(`<th>Time</th>`);

        const start = currentWeekIndex * 7;
        const end = Math.min(start + 7, allDatesInRange.length);
        const weekDates = allDatesInRange.slice(start, end);

        for (const date of weekDates) {
            const label = date.toLocaleDateString(undefined, {
                weekday: 'short',
                day: '2-digit',
                month: 'short'
            });
            $calendarTableHead.append(`<th>${label}</th>`);
        }

        for (let hour = 0; hour < 24; hour++) {
            const timeStr = `${hour.toString().padStart(2, '0')}:00`;
            const $row = $('<tr></tr>').append(`<td>${timeStr}</td>`);

            for (const date of weekDates) {
                const dayLabel = date.toLocaleDateString(undefined, {
                    weekday: 'short',
                    day: '2-digit',
                    month: 'short'
                });

                const $cell = $('<td></td>');
                $cell.attr('title', dayLabel);
                $cell.data('date', new Date(date));
                $cell.data('time', timeStr);

                const eventKey = formatDateKey(date, timeStr);
                if (scheduledEvents[eventKey]) {
                    $cell.addClass('active');
                    $cell.data('title', '');
                    $cell.html(`<div class="event-title"></div>`);
                }
                $cell.on('click', function () {
                    const $this = $(this);
                    const day = $this.data('date');
                    const time = $this.data('time');
                    // const eventKey = `${day}_${time.replace(':', '-')}`;
                    const eventKey = formatDateKey(day, timeStr);
                    if (scheduledEvents[eventKey]) {
                        $cell.addClass('active');
                        $cell.data('title', scheduledEvents[eventKey]);
                        $cell.html(`<div class="event-title">${scheduledEvents[eventKey]}</div>`);
                    }
                    if (!$this.hasClass('active')) {
                        $this.addClass('active');
                        $this.data('title', '');
                        $this.html(`<div class="event-title"></div>`);
                        $('#eventList').append(
                            `<li class="list-group-item" data-event="${eventKey}">
                                        <strong>${day} at ${time}</strong>
                                    </li>`
                        );
                        //Swal.fire({
                        //    title: `Add Event`,
                        //    html: `
                        //    <small>${day}</small> at <small>${time}</small><br>
                        //    <input type="text" id="eventTitle" class="swal2-input" placeholder="Enter event title">
                        //`,
                        //    showCancelButton: true,
                        //    confirmButtonText: 'Save',
                        //    customClass: {
                        //        validationMessage: 'custom-validation'
                        //    },
                        //    preConfirm: () => {
                        //        const title = Swal.getPopup().querySelector('#eventTitle').value;
                        //        if (!title || title.trim() === "") {
                        //            Swal.showValidationMessage(`Please enter a valid title`);
                        //        }
                        //        return title;
                        //    }
                        //}).then((result) => {
                        //    if (result.isConfirmed) {
                        //        const title = result.value.trim();
                        //        $this.addClass('active');
                        //        $this.data('title', '');
                        //        $this.html(`<div class="event-title">${title}</div>`);
                        //        $('#eventList').append(
                        //            `<li class="list-group-item" data-event="${eventKey}">
                        //                <strong>${day} at ${time}</strong>
                        //            </li>`
                        //        );
                        //    }
                        //});
                    } else {
                        $this.removeClass('active');
                        $this.removeData('title');
                        $this.html('');
                        $(`#eventList li[data-event="${eventKey}"]`).remove();
                    }
                });

                $row.append($cell);
            }

            $calendarBody.append($row);
        }

        // Update visible range
        const weekStart = weekDates[0];
        const weekEnd = weekDates[weekDates.length - 1];
        const format = { day: '2-digit', month: 'short', year: 'numeric' };
        $('#currentWeekDisplay').text(
            `${weekStart.toLocaleDateString(undefined, format)} - ${weekEnd.toLocaleDateString(undefined, format)}`
        );

        $('#calendarTable').show();
        updateWeekButtonsVisibility();
    }
    $('#startDate').on('change', function () {
        const start = $(this).val();
        const startDate = new Date(start);
        const today = new Date();
        today.setHours(0, 0, 0, 0); // Strip time
        if (!start) {
            $(this).val('');
            $('#calendarTable').hide();
            $('#prevWeek, #nextWeek').hide();
            $('#currentWeekDisplay').text('');
            return;
        } 
        else if (startDate < today) {
            Swal.fire('Warning', "Start date cannot be earlier than today.", 'warning');
            $(this).val('');
            $('#calendarTable').hide();
            $('#prevWeek, #nextWeek').hide();
            $('#currentWeekDisplay').text('');
            return;
        }
        const endDate = new Date();
        endDate.setFullYear(startDate.getFullYear() + 1);
        allDatesInRange = getDatesInRange(startDate, endDate);
        currentWeekIndex = 0;
        renderCalendarForCurrentWeek();
    });

    function checkDatesAndShowCalendar() {
        const start = $('#startDate').val();
        const end = $('#endDate').val();

        //if (!start || !end) {
        //    $('#calendarTable').hide();
        //    $('#prevWeek, #nextWeek').hide();
        //    $('#currentWeekDisplay').text('');
        //    return;
        //}

        const startDate = new Date(start);
        let endDate = new Date(end);
        if (start !== "" && end !== "") {
            if (endDate < startDate) {
                Swal.fire('Warning', "End date cannot be earlier than the start date.", 'warning');
                $('#endDate').val('');
                $('#calendarTable').hide();
                $('#prevWeek, #nextWeek').hide();
                $('#currentWeekDisplay').text('');
                return;
            }
        }
        else if (start === "" && end === "") {
            $('#endDate').val('');
            $('#calendarTable').hide();
            $('#prevWeek, #nextWeek').hide();
            $('#currentWeekDisplay').text('');
            return;
        }
        else if (start!=="" && end === "") {
            endDate = new Date();
            endDate.setFullYear(startDate.getFullYear() + 1);
        }
        else if (start === "" && end !== "") {
            Swal.fire('Warning', "please select start date.", 'warning');
            $('#endDate').val('');
            $('#calendarTable').hide();
            $('#prevWeek, #nextWeek').hide();
            $('#currentWeekDisplay').text('');
            return;
        }
        allDatesInRange = getDatesInRange(startDate, endDate);
        currentWeekIndex = 0;
        renderCalendarForCurrentWeek();
    }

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


    $('#endDate').on('change', checkDatesAndShowCalendar);
    let ddlShowChoice = new Choices('#ddlShow');
    // let ddlPublisher = new Choices('#ddlPublisher');
    GetShowList()
    GetPublisherList()
    async function GetShowList(selectedId = null) {
        const url = apiConnection + "api/MonetizeApi/GetShows";
        try {
            const response = await fetch(url, {
                headers: {
                    "Authorization": "Bearer " + jwtToken
                }
            });
            const data = await response.json();

            if (data && data.StatusCode === 200 && data.Entity.length > 0) {
                if (ddlShowChoice) {
                    ddlShowChoice.destroy();
                }
                const ddlShow = $('#ddlShow');
                ddlShow.empty();
                if (selectedId === null) {
                    ddlShow.append('<option selected value="">Select show </option>');
                }
                else {
                    ddlShow.append('<option value="">Select show </option>');
                }
                data.Entity.forEach(show => {
                    const selected = show.Id === selectedId ? "selected" : "";
                    ddlShow.append(`<option value="${show.Id}"${selected}>${show.ShowName}</option>`);
                });
                ddlShowChoice = new Choices("#ddlShow");
            } else {
                Swal.fire("Failed", data.Message, "error");
            }
        } catch (error) {
            console.error(error);
            Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
        }
    }
    async function GetPublisherList(selectedId = null) {
        const url = apiConnection + "api/MonetizeApi/GetPublishers";
        try {
            const response = await fetch(url, {
                headers: {
                    "Authorization": "Bearer " + jwtToken
                }
            });
            const data = await response.json();

            if (data && data.StatusCode === 200 && data.Entity.length > 0) {

                if (ddlPublisherChoice) {
                    ddlPublisherChoice.destroy();
                }
                const ddlPublisher = $('#ddlPublisher');
                ddlPublisher.empty();
                if (selectedId === null) {
                    ddlPublisher.append('<option selected value="">Select publisher </option>');
                }
                else {
                    ddlPublisher.append('<option value="">Select publisher </option>');
                }
                data.Entity.forEach(publish => {
                    const selected = publish.Id === selectedId ? "selected" : "";
                    ddlPublisher.append(`<option value="${publish.Id}" ${selected}>${publish.Name}</option>`);
                });
                ddlPublisherChoice = new Choices("#ddlPublisher");
            } else {
                Swal.fire("Failed", data.Message, "error");
            }
        } catch (error) {
            console.error(error);
            Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
        }
    }
    $(document).on('click', '#btnSave', function () {
        const events = [];
        $('#calendarBody td.active').each(function () {
            const day = $(this).data('date');
            const time = $(this).data('time');
            const title = $(this).data('title');
            events.push({ ScheduleDate: day, ScheduleTime: time, Title: title });
        });

        const name = $('#name').val();
        const advertiserId = $('#ddlPublisher').val();
        const showId = $('#ddlShow').val();
        const impressions = $('input[name="numberOfImpressions"]:checked').val();
        const ecpm = $('input[type="number"]').val();
        const pacing = $('input[name="Pacing"]:checked').val();
        const file = $('#fileUpload')[0].files[0];

        const positionValues = $('#Audience input[id="pre-roll"], #Audience input[id="mid-roll"], #Audience input[id="post-roll"]')
            .filter(':checked').map((_, el) => el.value).get().join(',');
        const deviceValues = $('#Audience input[id^="for"]')
            .filter(':checked').map((_, el) => el.value).get().join(',');

        // Validate required fields
        if (!name) {
            Swal.fire('Warning', 'Please enter the name.', 'warning');
            return;
        }
        if (!advertiserId) {
            Swal.fire('Warning', 'Please select a publisher.', 'warning');
            return;
        }
        if (!showId) {
            Swal.fire('Warning', 'Please select a show.', 'warning');
            return;
        }
        if (!impressions) {
            Swal.fire('Warning', 'Please select an impression type.', 'warning');
            return;
        }
        if (!ecpm) {
            Swal.fire('Warning', 'Please enter the ECPM.', 'warning');
            return;
        }
        if (!pacing) {
            Swal.fire('Warning', 'Please select a pacing type.', 'warning');
            return;
        }
        if (!positionValues || positionValues.length === 0) {
            Swal.fire('Warning', 'Please select at least one position.', 'warning');
            return;
        }
        if (!deviceValues || deviceValues.length === 0) {
            Swal.fire('Warning', 'Please select at least one device.', 'warning');
            return;
        }


        if (!file && !editMode) {
            $('#fileError').removeClass('d-none').text('Please select a file before saving.');
            return;
        }
        if (events.length === 0) {
            Swal.fire('Warning', 'Please add schedule.', 'warning');
            return;
        }
        console.log(events)
        const validTypes = ['audio/mpeg', 'video/mp4'];
        if (!editMode) {
            if (!validTypes.includes(file.type)) {
                $('#fileError').removeClass('d-none').text('Invalid file type. Please select an mp3 or mp4 file.');
                return;
            }
        }
        $('#fileError').addClass('d-none');

        const formData = new FormData();
        if (editMode) {
            formData.append('Id', monetizeId);
        }
        formData.append('MonetizeName', name);
        formData.append('AdvertiserID', advertiserId);
        formData.append('ShowId', showId);
        formData.append('GenerateReport', $('#generateReport').is(':checked'));
        formData.append('ImpressionsID', impressions);
        formData.append('ECPM', ecpm);
        formData.append('PacingId', pacing);
        formData.append('PositionId', positionValues);
        formData.append('DevicesId', deviceValues);
        formData.append('MonetizeFile', file);
        events.forEach((event, index) => {
            const scheduleDateRaw = event.ScheduleDate; // e.g. "2025-05-18T00:00:00"
            const scheduleTimeRaw = event.ScheduleTime; // e.g. "19:57"

            // Step 1: Strip time from date
            const onlyDate = new Date(scheduleDateRaw).toISOString().split('T')[0]; // "2025-05-18"

            // Step 2: Combine manually (this is what you send to backend)
            const localDateTime = `${onlyDate} ${scheduleTimeRaw}:00`; // "2025-05-18 19:57:00"



            formData.append(`AddSchedules[${index}].Title`, '');
            formData.append(`AddSchedules[${index}].ScheduleDateTime`, localDateTime);
        });
        $.ajax({
            url: apiConnection + "api/MonetizeApi/AddMonetize",
            type: 'POST',
            data: formData,
            contentType: false,
            processData: false,
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    if (!editMode) {
                        Swal.fire("Success", response.Message, "success").then(() => {
                            window.location.href = "/MediaManager/MonetizeSettings";
                        });
                    }
                    else { Swal.fire("Success", response.Message, "success"); getMonetizeById(monetizeId) }
                    resetMonetizeForm();
                } else {
                    Swal.fire('Failed', response.Message, 'error');
                }
            },
            error: function (error) {
                console.error(error.Message);
            }
        });
    });

    function resetMonetizeForm() {
        // Reset text inputs
        $('#name').val('');
        $('#ddlPublisher').val('');
        $('#ddlShow').val('');

        // Reset checkboxes and radio buttons
        $('#generateReport').prop('checked', true); // default checked

        $('input[name="numberOfImpressions"]').prop('checked', false);
        $('#forFixed').prop('checked', true); // default selected

        $('input[name="Pacing"]').prop('checked', false);
        $('#forFast').prop('checked', true); // default selected

        $('input[name="Schedule"]').prop('checked', false);

        // Hide date pickers
        $('#SartEndDate').addClass('d-none');
        $('#startDate').val('');
        $('#endDate').val('');

        // Reset position checkboxes
        $('#pre-roll').prop('checked', true);   // default checked
        $('#mid-roll').prop('checked', false);
        $('#post-roll').prop('checked', false);

        // Reset devices checkboxes
        $('#forMobile').prop('checked', true);  // default checked
        $('#forDesktop').prop('checked', false);
        $('#forAppliances').prop('checked', false);
        $('#forSpeakers').prop('checked', false);

        // Reset eCPM input
        $('input[type="number"]').val('');

        // Clear uploaded file info
        $('#fileUpload').val('');
        $('#fileError').addClass('d-none');
        $('#fileName').addClass('d-none').text('');

        // Clear calendar and events
        $('#calendarBody').empty();
        $('#eventList').empty();
        $('#calendarTable').hide();
        // Optionally reset current week display
        $('#currentWeekDisplay').text('');
    }
    if (monetizeId) {
        getMonetizeById(monetizeId);
        editMode = true;
    }
    function formatDateForInput(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);

        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;  // YYYY-MM-DD
    }

    function getMonetizeById(monetizeId) {
        var formData = new FormData();
        formData.append('Id', monetizeId);
        $.ajax({
            url: apiConnection + "api/MonetizeApi/GetMonetizeById",
            type: 'POST',
            data: formData,
            contentType: false,
            processData: false,
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response && response.StatusCode === 200 && response.Entity) {
                    const data = response.Entity;
                    console.log(data);
                    // Basic fields
                    $('#name').val(data.Name);
                    $('input[type="number"]').val(data.ECPM);
                    //$('#ddlPublisher').val(String(data.AdvertiserID)).trigger('change');
                    //$('#ddlShow').val(String(data.ShowId)).trigger('change');
                    $('#fileName').removeClass('d-none').text(data.MonetizeFile);
                    GetPublisherList(data.AdvertiserID);
                    GetShowList(data.ShowId);


                    // Radio: Impressions
                    if (data.ImpressionsID == 1) {
                        $('#forUnlimited').prop('checked', true);
                    } else {
                        $('#forFixed').prop('checked', true);
                    }

                    // Radio: Pacing
                    if (data.PacingId == 1) {
                        $('#forFast').prop('checked', true);
                    } else {
                        $('#forEvenly').prop('checked', true);
                    }

                    // Checkbox: PositionId (can be multiple)
                    let positions = String(data.PositionId || "").split(',');
                    $('#pre-roll, #mid-roll, #post-roll').prop('checked', false);
                    positions.forEach(id => {
                        if (id === "1") $('#pre-roll').prop('checked', true);
                        if (id === "2") $('#mid-roll').prop('checked', true);
                        if (id === "3") $('#post-roll').prop('checked', true);
                    });

                    // Checkbox: DevicesId (can be multiple)
                    let devices = String(data.DevicesId || "").split(',');
                    $('#forMobile, #forDesktop, #forAppliances, #forSpeakers').prop('checked', false);
                    devices.forEach(id => {
                        if (id === "1") $('#forMobile').prop('checked', true);
                        if (id === "2") $('#forDesktop').prop('checked', true);
                        if (id === "3") $('#forAppliances').prop('checked', true);
                        if (id === "4") $('#forSpeakers').prop('checked', true);
                    });

                    $('#forScheduled').prop('checked', true);
                    $('#SartEndDate').removeClass('d-none');
                    $('#startDate').val(formatDateForInput(data.StartDate));
                    $('#endDate').val(formatDateForInput(data.EndDate));
                    // Scheduled events
                    $('#eventList').empty();
                    data.AddSchedulesList.forEach((schedule, index) => {
                        const datetime = new Date(schedule.ScheduleDateTime);

                        // Format in local time (YYYY-MM-DD)
                        const dateStr = `${datetime.getFullYear()}-${String(datetime.getMonth() + 1).padStart(2, '0')}-${String(datetime.getDate()).padStart(2, '0')}`;

                        const time = datetime.toTimeString().split(' ')[0].substring(0, 5);
                        const title = schedule.Title;
                        const key = `event_${index}`;
                        // const eventDate = new Date(evt.EventDate); // ← Convert string to Date object
                        const key1 = formatDateKey(datetime, time); // Keep your original function
                        scheduledEvents[key1] = true;
                        $('#eventList').append(`
                        <li class="list-group-item" data-event="${key}">
                            <strong>${datetime} at ${time}</strong>
                        </li>
                        
                    `);
                        checkDatesAndShowCalendar();
                        // Optionally mark it on calendar too, if calendar supports highlighting logic
                        // markCalendarCell(dateStr, time, title); 
                    });

                    console.log('Monetize loaded:', data);
                } else {
                    Swal.fire('Failed', response.Message || 'Unable to load monetize data', 'error');
                }
            },
            error: function (error) {
                console.error("Monetize load error:", error);
                Swal.fire('Error', 'Something went wrong while fetching data.', 'error');
            }
        });
    }

});
