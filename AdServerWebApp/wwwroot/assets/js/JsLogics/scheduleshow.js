$(document).ready(function () {
    const apiConnection = getAPIConnection();
    const mobileConnection = getMobileAPIConnection();
    const logoutConnection = getLogoutLocation();
    const jwtToken = localStorage.getItem('Token');
    const constUserId = localStorage.getItem('UserId');
    const constLoginFrom = localStorage.getItem('LoginFrom');
    let ChannelChoices = new Choices("#ddlChannel");
    let ShowsChoices = new Choices("#ddlShows");
    let selectedDay = null, selectedHour = null;
    let isEditing = false;
    let currentScheduleId = null;
    const scheduleMap = {};
   

   

   
    GetChannel();
    //GetSaveSchedule();
    $('#scheduleModal').on('hidden.bs.modal', function () {
        $('#startTime').val('');
        $('#endTime').val('');
        $('#selectedDay').val('');
        $('#selectedHour').val('');
        $('#selectedScheduleId').val('');
        $('#btnDelete').hide().removeAttr('data-id');
        $('#btnUpdate').hide().removeAttr('data-id');
        $('#btnSave').removeClass('d-none');
        $('#ScheduleColor').val('#cc6699');
        $('#ddlShows').val('0');
        ShowsChoices.removeActiveItems();
        ShowsChoices.setChoiceByValue('0');
        currentScheduleId = null;
        isEditing = false;
    });

    function GetChannel(callback) {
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
                var releaseDayItem = $("#ddlChannel");
                if (ChannelChoices) ChannelChoices.destroy();
                releaseDayItem.empty();

                if (response && response.StatusCode === 200 && Array.isArray(response.Entity)) {
                    $.each(response.Entity, function (index, releaseDay) {
                        var option = $("<option>").attr("value", releaseDay.ID).text(releaseDay.ChannelName);
                        releaseDayItem.append(option);
                    });
                }

                releaseDayItem.prepend("<option selected value='0'>Select Channel</option>");

                ChannelChoices = new Choices("#ddlChannel", {
                    sorter: function (a, b) {
                        if (a.value === '0') return -1;
                        if (b.value === '0') return 1;
                        return parseInt(a.value) - parseInt(b.value);
                    }
                });

                if (callback) callback();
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

    generateCalendar();

    function generateCalendar() {
        const calendarBody = $('#calendarBody');
        calendarBody.empty();

        for (let hour = 0; hour < 24; hour++) {
            const row = $('<tr>');

            // Time label on the left
            const timeLabel = $('<td>').text(formatHour(hour));
            row.append(timeLabel);

            for (let day = 1; day <= 7; day++) {
                const cell = $('<td>')
                    .addClass('calendar-cell')
                    .attr('data-day', day)
                    .attr('data-hour', hour)
                    .css({ position: 'relative', height: '60px', padding: 0 })
                    .on('click', function () {
                        const selectedDay = $(this).data('day');
                        const selectedHour = $(this).data('hour');

                        // Optional: also get hovered minute if needed
                        const hoveredMinute = $(this).find('.minute-block:hover').data('minute') || 0;

                        // Show modal
                        $('#scheduleModal').modal('show');

                        // Fill modal inputs (you can change these IDs to match your modal)
                        $('#modalDay').val(selectedDay);
                        $('#modalHour').val(selectedHour);
                        $('#modalMinute').val(hoveredMinute);
                    });

                for (let minute = 0; minute < 60; minute++) {
                    const block = $('<div>')
                        .addClass('minute-block')
                        .attr('data-minute', minute)
                        .css({
                            height: '1px',
                            width: '100%',
                            position: 'absolute',
                            top: `${minute}px`,
                            left: 0,
                            zIndex: 1
                        });
                    cell.append(block);
                }

                row.append(cell);
            }

            $('#calendarTable tbody').append(row);
        }
    }


    function formatHour(hour) {
        const h = hour % 12 || 12;
        const ampm = hour < 12 ? 'AM' : 'PM';
        return `${h.toString().padStart(2, '0')}:00 ${ampm}`;
    }

    function formatTime12(time24) {
        const [h, m] = time24.split(':');
        const hour = parseInt(h);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const hour12 = hour % 12 || 12;
        return `${hour12}:${m} ${ampm}`;
    }

    $('#btnSave').on('click', function () {
        const channelId = $('#ddlChannel').val();
        const channelName = $('#ddlChannel option:selected').text();
        const ShowId = $('#ddlShows').val();
        const startTime = $('#startTime').val();
        const endTime = $('#endTime').val();
        const schedulecolor = $('#ScheduleColor').val();
        if (!channelId || channelId == "0") {
            Swal.fire("Warning", "Channel is required", "warning");
            return;
        }
        if (!ShowId || ShowId == "0") {
            Swal.fire("Warning", "Show is required", "warning");
            return;
        }
        if (!startTime || !endTime) {
            Swal.fire("Warning", "Please fill all time slot.", "warning");
            return;
        }
        if (endTime <= startTime) {
            Swal.fire("Warning", "End time must be after start time.", "warning");
            return;
        }
        const formData = new FormData();
        formData.append("ChannelId", channelId);
        formData.append("ShowId", ShowId);
        formData.append("StartTime", startTime);
        formData.append("EndTime", endTime);
        formData.append("ScheduleDay", selectedDay);
        formData.append("ScheduleDayName", getDayName(selectedDay));
        formData.append("ScheduleColor", schedulecolor);
        $.ajax({
            url: apiConnection + 'api/GeneralTaskApi/AddScheduleShow',
            type: "POST",
            data: formData,
            contentType: false,
            processData: false,
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response?.StatusCode === 200) {
                    $('#scheduleModal').modal('hide');
                    Swal.fire("Success", "Schedule saved successfully!", "success");
                    console.log(response);
                    GetSaveSchedule();
                } else {
                    Swal.fire("Warning", response.Message || "Failed to save schedule.", "warning");
                    if (response.Entity) {
                        const color = response.Entity;
                        $('#ScheduleColor').val(color);
                        $('#ScheduleColor').trigger('change');
                    }
                }
            },
            error: function (xhr) {
                Swal.fire("Error", xhr.responseJSON?.Error || "Unexpected error.", "error");
            }
        });
    });

    $('#calendarBody').on('click', '.calendar-cell, .minute-block', function (event) {
        event.stopPropagation();
        // Find the closest .calendar-cell parent of the clicked element
        const cell = $(event.target).closest('.calendar-cell');
        if (cell.length === 0) return; // Just in case no cell found

        handleCellClick(cell);
    });
    function handleCellClick(cell) {
        $('#btnDelete').removeData('id').removeAttr('data-id');
        $('#btnUpdate').removeData('id').removeAttr('data-id');

        selectedDay = cell.data('day');
        selectedHour = cell.data('hour');
        const existing = findScheduleForCell(selectedDay, selectedHour);

        if (existing) {
            // Edit Mode
            isEditing = true;
            currentScheduleId = existing.id;
            $('#modalTitle').text('Edit Schedule');
            $('#startTime').val(existing.startTime);
            $('#endTime').val(existing.endTime);
            GetChannel(() => {
                $('#ddlChannel').val(existing.channelId);
                ChannelChoices.setChoiceByValue(existing.channelId.toString());
            });
            $('#btnDelete').show().attr('data-id', existing.id);
            $('#btnUpdate').show().attr('data-id', existing.id);
            $('#btnSave').addClass('d-none');
        } else {
            // Add Mode
            isEditing = false;
            currentScheduleId = null;
            $('#modalTitle').text('Add Schedule');
            $('#startTime').val('');
            $('#endTime').val('');
            //$('#ddlChannel').val('0');
            //ChannelChoices.removeActiveItems();
            //ChannelChoices.setChoiceByValue('0');
            $('#ddlShows').val('0');
            ShowsChoices.removeActiveItems();
            ShowsChoices.setChoiceByValue('0');
            $('#btnDelete').hide();
            $('#btnUpdate').hide();
            $('#btnSave').removeClass('d-none');
            $('#scheduleModal').modal('show');
        }

        $('#scheduleModal').modal('show');  // ✅ Always show modal
    }

    function findScheduleForCell(day, hour) {
        let found = null;
        const cellStartMinutes = hour * 60; // e.g. 15:00 => 900 mins

        Object.values(scheduleMap).forEach(sch => {
            if (sch.day == day) {
                const [sh, sm] = sch.startTime.split(':').map(Number);
                const [eh, em] = sch.endTime.split(':').map(Number);

                const startMins = sh * 60 + sm;
                const endMins = eh * 60 + em;

                // ✅ schedule valid only if cellStart >= start AND cellStart < end
                if (cellStartMinutes >= startMins && cellStartMinutes < endMins) {
                    found = sch;
                }
            }
        });

        return found;
    }


    //function findScheduleForCell(day, hour) {
    
    //    const cell = $(`.calendar-cell[data-day="${day}"][data-hour="${hour}"]`);
    //    return cell.data('schedule-data') || null;
    //}

    $('#btnDelete').on('click', function () {
        const deletedId = $(this).data('id')
        if (!deletedId) return;
        const dbId = deletedId.replace('schedule-', '');

        removeScheduleHighlight(deletedId);
        delete scheduleMap[deletedId];
        currentScheduleId = null;
        isEditing = false;

        $('#scheduleModal').modal('hide');
        $('#btnDelete').removeAttr('data-id');
        $('#btnUpdate').removeAttr('data-id');

        $.ajax({
            url: `${apiConnection}api/GeneralTaskApi/DeleteScheduleShow?Id=${dbId}`,
            type: "DELETE",
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    Swal.fire('Success', response.Message, 'success');
                    generateCalendar();
                    GetSaveSchedule();
                } else {
                    Swal.fire('Failed', response.Message, 'error');
                    GetSaveSchedule();
                }
            },
            error: function (xhr) {
                Swal.fire("Error", xhr.responseJSON?.Error || "Something went wrong", "error");
                GetSaveSchedule();
            }
        });
    });

    function removeScheduleHighlight(scheduleId) {
        $('.calendar-cell').each(function () {
            if ($(this).data('schedule-id') === scheduleId) {
                $(this).removeClass('scheduled-cell')
                    .css({ backgroundColor: '', color: '' })
                    .html('')
                    .removeData('schedule-id')
                    .removeData('schedule-data');
            }
        });
    }

  $('#btnUpdate').on('click', function () {
        isEditing = true;
        $('#scheduleModal').modal('show');
    });


    function getDayName(index) {
        const days = ["", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Everyday"];
        return days[index] || '';
    }

    function GetSaveSchedule(channelId=0) {
        var StationId = $('#ddlChannel').val();
        if (StationId!= 0) {
            var id = StationId;
        }
        if (channelId>0) {
            var id = channelId;
        }
        $.ajax({
            url: `${apiConnection}api/GeneralTaskApi/GetScheduleShowByStation?id=${id}`,
            type: "GET",
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (Array.isArray(response.Entity)) {
                    console.log(response.Entity);
                    // Clear old highlights
                    $('.minute-block').css({ backgroundColor: 'transparent', zIndex: 1, color: '' }).removeData('schedule-id');
                    $('.schedule-content').remove();

                    response.Entity.forEach(s => {
                        const scheduleId = `schedule-${s.Id}`;
                        const [startHour, startMinute] = s.StartTime.split(':').map(Number);
                        const [endHour, endMinute] = s.EndTime.split(':').map(Number);

                        const schedule = {
                            id: scheduleId,
                            channelId: s.StationId,
                            showId: s.ShowId,
                            showName: s.ShowName,
                            startTime: s.StartTime,
                            endTime: s.EndTime,
                            day: s.ScheduleDayId,
                            bgcolor: s.ScheduleColour,
                            textcolor: '#000000',
                            notes: '',
                            startHour,
                            endHour
                        };

                        scheduleMap[scheduleId] = schedule;

                        for (let hour = startHour; hour <= endHour; hour++) {

                            const startM = hour === startHour ? startMinute : 0;
                            const endM = hour === endHour ? endMinute : 59;

                            const cell = $(`.calendar-cell[data-day="${s.ScheduleDayId}"][data-hour="${hour}"]`);
                            for (let m = startM; m <= endM; m++) {
                                /*  const block = cell.find(`.minute-block[data-minute="${m}"]`);*/
                                const block = cell.find(`.minute-block[data-minute="${m}"]`);
                                block.css({
                                    backgroundColor: `${s.ScheduleColour}`,
                                    color: '#000000',
                                    zIndex: 2
                                }).data('schedule-id', scheduleId)
                                    .attr('title', `${s.ShowName} (${formatTime12(s.StartTime)} - ${formatTime12(s.EndTime)})`) // ✅ Tooltip here
                                    .off('click')
                                    .on('click', function (e) {
                                        e.stopPropagation();
                                        const id = $(this).data('schedule-id');
                                        if (id) {
                                            const numericId = id.replace('schedule-', '');
                                            openScheduleModal(numericId);
                                        }
                                    });
                            }

                            // Add label at start hour
                            if (hour === startHour) {
                                const label = $(`<div class="schedule-content">`)
                                    .html(`<b>${s.ShowName}</b> - ${formatTime12(s.StartTime)} - ${formatTime12(s.EndTime)}`)
                                    .attr('data-id', s.Id)
                                    .attr('title', `${s.ShowName} (${formatTime12(s.StartTime)} - ${formatTime12(s.EndTime)})`)
                                    .css({
                                        position: 'absolute',
                                        top: `${startMinute}px`,
                                        left: '0',
                                        backgroundColor: `${s.ScheduleColour}`,
                                        color: '#000000',
                                        fontSize: '10px',
                                        padding: '1px 2px',
                                        zIndex: 3,
                                        whiteSpace: 'nowrap',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        maxWidth: '100%'
                                    })
                                    .on('click', function (e) {
                                        e.stopPropagation();
                                        const scheduleId = $(this).data('id');
                                        openScheduleModal(scheduleId);
                                    });

                                cell.append(label);


                                // Ensure highlight covers at least the label height
                                setTimeout(() => {
                                    const labelHeight = label.outerHeight(); // in px
                                    const blockHeight = cell.find('.minute-block').outerHeight() || 1; // in px
                                    const extraMinutes = Math.ceil(labelHeight / blockHeight);

                                    const effectiveEndMinute = Math.max(endMinute, startMinute + extraMinutes - 1);

                                    for (let m = startMinute; m <= effectiveEndMinute && m <= 59; m++) {
                                        /*  if (hour === endHour && m === endMinute) continue;*/
                                        if (hour === endHour && m === endMinute) continue;
                                        const block = cell.find(`.minute-block[data-minute="${m}"]`);
                                        block.css({
                                            backgroundColor: `${s.ScheduleColour}`,
                                            color: '#000000',
                                            zIndex: 2
                                        }).data('schedule-id', scheduleId);
                                    }
                                }, 0);
                            }

                        }
                    });
                }
                else {
                    generateCalendar();
                }
            }
        });
    }
    function openScheduleModal(scheduleId) {
        const fullScheduleId = `schedule-${scheduleId}`;
        const schedule = scheduleMap[fullScheduleId];
        if (!schedule) {
            Swal.fire('Warning', " Schedule data not found", 'warning');
            return;
        }
        GetChannel(function () {
            if (ShowsChoices) {
                ShowsChoices.setChoiceByValue(schedule.showId.toString());
            } else {
                $('#ddlShows').val(schedule.showId);
            }
            if (ChannelChoices) {
                ChannelChoices.setChoiceByValue(schedule.channelId.toString());
            } else {
                $('#ddlChannel').val(schedule.channelId);
            }
            $('#startTime').val(schedule.startTime);
            $('#endTime').val(schedule.endTime);
            $('#selectedDay').val(schedule.day);
            selectedDay = schedule.day;
            $('#selectedHour').val(schedule.startHour);
            $('#selectedScheduleId').val(scheduleId);
            currentScheduleId = fullScheduleId;
            $('#ScheduleColor').val(schedule.bgcolor || '#cccccc');
            $('#btnDelete').data('id', fullScheduleId).show();
            $('#btnUpdate').data('id', fullScheduleId).show();
            $('#btnSave').addClass('d-none');
            $('#scheduleModal').modal('show');
        });
    }
    $(document).on('change', '#ddlChannel', function () {
        generateCalendar();
     
        const channelid = $('#ddlChannel').val();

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

                showlist.prepend("<option selected value='0'>Select Show</option>");

                ShowsChoices = new Choices("#ddlShows", {
                    sorter: function (a, b) {
                        if (a.value === '0') return -1;
                        if (b.value === '0') return 1;
                        return parseInt(a.value) - parseInt(b.value);
                    }
                });
                GetSaveSchedule();
            },
            error: function (xhr) {
                Swal.fire("Error", xhr.responseJSON?.Error || "Something went wrong", "error");
                GetSaveSchedule();
            }
        });
    });
    $('#btnUpdate').on('click', function () {
        const updatedId = $(this).data('id')
        if (!updatedId) return;
        const updatedid = updatedId.replace('schedule-', '');

        const channelId = $('#ddlChannel').val();
        const channelName = $('#ddlChannel option:selected').text();
        const ShowId = $('#ddlShows').val();
        const startTime = $('#startTime').val();
        const endTime = $('#endTime').val();
        const schedulecolor = $('#ScheduleColor').val();
        const selectedDay = $('#selectedDay').val();
        if (!channelId || channelId == "0") {
            Swal.fire("Warning", "Channel is required", "warning");
            return;
        }
        if (!ShowId || ShowId == "0") {
            Swal.fire("Warning", "Show is required", "warning");
            return;
        }
        if (!startTime || !endTime) {
            Swal.fire("Warning", "Please fill all time slot.", "warning");
            return;
        }
        if (endTime <= startTime) {
            Swal.fire("Warning", "End time must be after start time.", "warning");
            return;
        }
        const formData = new FormData();
        formData.append("Id", updatedid);
        formData.append("ChannelId", channelId);
        formData.append("ShowId", ShowId);
        formData.append("StartTime", startTime);
        formData.append("EndTime", endTime);
        formData.append("ScheduleDay", selectedDay);
        formData.append("ScheduleDayName", getDayName(selectedDay));
        formData.append("ScheduleColor", schedulecolor);
        $.ajax({
            url: apiConnection + 'api/GeneralTaskApi/UpdateScheduleShow',
            type: "POST",
            data: formData,
            contentType: false,
            processData: false,
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response?.StatusCode === 200) {
                    $('#scheduleModal').modal('hide');
                    Swal.fire("Success", "Schedule Updated successfully!", "success");
                    console.log(response);
                    GetSaveSchedule();
                } else {
                    Swal.fire("Warning", response.Message || "Failed to save schedule.", "warning");
                    if (response.Entity) {
                        const color = response.Entity;
                        $('#ScheduleColor').val(color);
                        $('#ScheduleColor').trigger('change');
                    }
                }
            },
            error: function (xhr) {
                Swal.fire("Error", xhr.responseJSON?.Error || "Unexpected error.", "error");
            }
        });
    });

    $(document).on('change', '#ddlShows', function () {
        const channelId = $('#ddlChannel').val();
        const ShowId = $(this).val();
        $.ajax({
            url: apiConnection + 'api/GeneralTaskApi/GetScheduleShowColor?showId=' + ShowId + '&channelId=' + channelId + '&scheduleDay=' + selectedDay,
            type: "GET",
            contentType: false,
            processData: false,
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response?.StatusCode === 200) {
                   const color = response.Entity;
                    $('#ScheduleColor').val(color);
                    $('#ScheduleColor').trigger('change');
                }
            },
            error: function (xhr) {
                Swal.fire("Error", xhr.responseJSON?.Error || "Unexpected error.", "error");
            }
        })
    })
});