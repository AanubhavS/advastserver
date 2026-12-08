$(document).ready(function () {
    const apiConnection = getAPIConnection();
    const jwtToken = localStorage.getItem('Token');
    const userId = localStorage.getItem('UserId');
    const constLoginFromLayout = localStorage.getItem('LoginFrom');
    const mobileConnection = getMobileAPIConnection();
    const UserId = localStorage.getItem('UserId');
    let UserStationId = [];
    let info1Choices = new Choices("#info1");
    let info2Choices = new Choices("#info2");
    let info3Choices = new Choices("#info3");
    let info4Choices = new Choices("#info4");
    let info5Choices = new Choices("#info5");
    let clockTypeChoices = new Choices("#clockType");
    let audioMeterChoices = new Choices("#audioMeter");
    const defaultValues = {
        "#info1": "1",
        "#info2": "2",
        "#info3": "3",
        "#info4": "4",
        "#info5": "5"
    };
    let totalStaticConnection = 0;
    let currentAudio = null;
    let userInteracted = false;
    $(document).one('click', function () {
        userInteracted = true;
    });
    let savedChannelIds = [];
    let viewdetailId = 0;
    const clockBody = $('.clock_body');
    let channelId = localStorage.getItem("EditStationId");
    initializeChoicesDropdowns();
    if (constLoginFromLayout != 'Admin') {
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
                        UserStationId.push(id);
                    }
                }
            },
            error: function (error) {
                console.error(error.Message);
            }
        })
    }
    $(document).on('change', '#clockType', function () {
        const type = $(this).val();
        const isAnalog = type === '1';
        if (isAnalog) {
            $('.clock').removeClass('d-none');
            $('.digital-time').addClass('d-none');
            clockBody.css('background', $('#analogPageBgColor').val());
            clockBody.css('--clock-dial', $('#analogDialBgColor').val());
            clockBody.css('--clock-minutes', $('#analogHourMinutesHandColor').val());
            $('.custom_dial_number').css('color', $('#analogHourMinutesHandColor').val());
            clockBody.css('--clock-seconds', $('#analogSecondHandColor').val());
            $('.info-heading').css('color', $('#dataFieldheader').val());
            $('.card-text').css('color', $('#dataFieldvalue').val());
            const bezelColor = $('#showAnalogBezel').prop('checked') ? $('#analogBezelColor').val() : 'transparent';
            clockBody.css('--clock-bezal', bezelColor);

        } else {
            $('.clock').addClass('d-none');
            $('.digital-time').removeClass('d-none');
            clockBody.css('background', $('#digitalBgColor').val());
            $('#time_between, #time, #time_sec, #date').css('color', $('#digitalDigitColor').val());
            $('.info-heading').css('color', $('#dataFieldheader').val());
            $('.card-text').css('color', $('#dataFieldvalue').val());
        }
    });
    $(document).on('input change', '#digitalBgColor', function () {
        clockBody.css('background', $(this).val())
    })
    $('#analogPageBgColor').on('input change', function () {
        clockBody.css('background', $(this).val());
    });
    $('#analogDialBgColor').on('input change', function () {
        clockBody.css('--clock-dial', $(this).val());
    });
    $('#analogHourMinutesHandColor').on('input change', function () {
        clockBody.css('--clock-minutes', $(this).val());
        $('.custom_dial_number').css('color', $(this).val())
    });
    $('#analogSecondHandColor').on('input change', function () {
        clockBody.css('--clock-seconds', $(this).val());
    });
    $('#analogBezelColor').on('input change', function () {
        clockBody.css('--clock-bezal', $(this).val());
    });
    $(document).on('input change', '#digitalDigitColor', function () {
        $('#time_between, #time, #time_sec, #date').css('color', $(this).val());
    });
    $('#showAnalogBezel').on('change', function () {
        const newColor = this.checked ? $('#analogBezelColor').val() || '#91a81b' : 'transparent';
        $('.clock_body').css('--clock-bezal', newColor);
    });
    $('#dataFieldheader').on('input change', function () {
        $('.info-heading').css('color', $(this).val());
    });
    $('#dataFieldvalue').on('input change', function () {
        $('.card-text').css('color', $(this).val());
    });

    $(document).on('change', '.viewdetail', function () {
        const $this = $(this);
        const $row = $this.closest('tr');
        const $selectTr = $row.find('.select_tr');
        const $audioMeter = $row.find('.audionmeter');

        if ($this.is(':checked')) {

            $('.viewdetail').not($this).prop('checked', false).each(function () {
                const otherRow = $(this).closest('tr');
                const otherSelectTr = otherRow.find('.select_tr');
                otherSelectTr.prop('disabled', false);
            });

            $selectTr.prop('checked', true).prop('disabled', true);
            $row.addClass("tr_selected");
        } else {

            if (!$audioMeter.is(':checked')) {
                $selectTr.prop('disabled', false);
            }
        }
    });


    $(document).on('change', '.audionmeter', function () {
        const $this = $(this);
        const $row = $this.closest('tr');
        const $selectTr = $row.find('.select_tr');
        const $viewDetail = $row.find('.viewdetail');

        if ($this.is(':checked')) {
            $selectTr.prop('checked', true).prop('disabled', true);
            $row.addClass('tr_selected');
        } else {

            if (!$viewDetail.is(':checked')) {
                $selectTr.prop('disabled', false);
            }
        }
    });

    $('#boxBackground').on('input change', function () {
        $('.stationCard1').css('background', $(this).val());
        $('.stationCard').css('background', $(this).val());
    });
    async function startupFunctions() {
        try {
            $('.clock_settiongs_btn').removeClass('d-none');
            if (constLoginFromLayout === "Admin") {
                $('.clock_settiongs_btn').removeClass('d-none');
                
            } else {
                $('.clock_settiongs_btn').addClass('d-none');
            }
            await GetChannelList();         
            await GetInfoTypes();  
                     
            await GetSaveSettings();       
            await setFallbackCenterDynamically();
        } catch (error) {
            console.error("Error loading startup functions:", error);
        }
    }

    // Initial delay of 1 second
    setTimeout(() => {
        startupFunctions();

        // Repeat every 30 seconds (30000 ms)
        //  setInterval(startupFunctions, 30000);
    }, 1000);
    let isMouseDown = false, offset = {};

    $("#clockModalHeader").css("cursor", "move");

    $("#clockModalHeader").on("mousedown", function (e) {
        isMouseDown = true;
        let modal = $("#clockModal .modal-dialog");
        offset = {
            x: e.pageX - modal.offset().left,
            y: e.pageY - modal.offset().top
        };
    });

    $(document).on("mousemove", function (e) {
        if (isMouseDown) {
            $("#clockModal .modal-dialog").offset({
                top: e.pageY - offset.y,
                left: e.pageX - offset.x
            });
        }
    });

    $(document).on("mouseup", function () {
        isMouseDown = false;
    });
    $('#clockModal').on('hidden.bs.modal', function () {
        $("#clockModal .modal-dialog").css({ top: "", left: "", transform: "" });
    });
    async function GetChannelList() {
        const url = mobileConnection + "api/OpenAccess/GetChannelDetailsWeb";
        try {
            const response = await fetch(url, {
                method: 'POST'
            });
            const data = await response.json();
            if (data && data.StatusCode === 200 && data.Entity.length > 0) {
                $('#clockStationBody').empty();
                for (var i = 0; i < data.Entity.length; i++) {
                    var newdata = data.Entity[i];
                    var row = `
                    <tr >
                       <td>
                           <div class="td_checkbox d-flex gap-2">
                               <input class="form-check-input select_tr"
                                      type="checkbox" value="${newdata.ID}" >
                               <span>
                                  ${newdata.ChannelName}
                               </span>
                           </div>
                       </td>
                       <td>
                           <input type="checkbox" 
                                  class="form-check-input viewdetail"
                                   value="${newdata.ID}">
                       </td>
                       <td>
                           <input type="checkbox" 
                                  class="form-check-input audionmeter"
                                  value="${newdata.ID}">
                       </td>
                   </tr>
                    `;
                    $('#clockStationBody').append(row);
                }
            } else {
                Swal.fire("Error", "Station list not found", "error");

            }
        } catch (error) {
            console.error(error);
            Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
        }
    }

    //$('body').on('click', '#btnSaveSetting', function () {
    //    alert('ok');
    //});
    let fallbackCenter = { lat: 39.8283, lng: -98.5795 };
    $('body').on('click', '#btnSaveSetting', async function () {
        let checkedItems = [];

        $('#clockStationBody .select_tr:checked').each(function () {
            const $row = $(this).closest('tr');
            const id = $(this).val().trim();
            const viewDetail = $row.find('.viewdetail').is(':checked');
            const audioMeter = $row.find('.audionmeter').is(':checked');

            checkedItems.push({
                CheckedId: id,
                ViewDetail: viewDetail,
                AudioMeter: audioMeter
            });
        });
        const formData = new FormData();
        const clockType = $('#clockType').val();
        var settingboxColor = $('#boxBackground').val();
        formData.append('UserId', userId);
        formData.append('ClockType', clockType);
        for (let i = 1; i <= 5; i++) {
            const selectedValue = $('#info' + i).val();
            formData.append('InfoType' + i, selectedValue === '' || selectedValue === 'none' ? null : selectedValue);
        }
        formData.append('HeadingColor', $('#dataFieldheader').val());
        formData.append('ValueFieldColor', $('#dataFieldvalue').val());
        formData.append('AudioMeter', $('#audioMeter').val() === "1");
        formData.append('AnalogPageBackgroundColor', $('#analogPageBgColor').val());
        formData.append('AnalogDialBgcolor', $('#analogDialBgColor').val());
        formData.append('AnalogHoursMinutesHandColor', $('#analogHourMinutesHandColor').val());
        formData.append('AnalogSecondColor', $('#analogSecondHandColor').val());
        formData.append('AnalogBezelColor', $('#analogBezelColor').val());
        formData.append('AnalogShowBezel', $('#showAnalogBezel').prop('checked'));
        formData.append('DigitalPageBackgroundColor', $('#digitalBgColor').val());
        formData.append('DigitalDigitColor', $('#digitalDigitColor').val());
        formData.append('DigitalShowInactiveSegment', false);
        formData.append('DigitalBezelColor', null);
        formData.append('StationSettingBoxColor', settingboxColor);

        checkedItems.forEach((item, index) => {
            formData.append(`StationSetting[${index}].clickedId`, item.CheckedId);
            formData.append(`StationSetting[${index}].detailView`, item.ViewDetail);
            formData.append(`StationSetting[${index}].audioMeter`, item.AudioMeter);
        });
        $.ajax({
            url: apiConnection + 'api/ClockApi/SaveClockSettings',
            type: 'POST',
            headers: {
                Authorization: 'Bearer ' + jwtToken
            },
            data: formData,
            processData: false,
            contentType: false,
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    Swal.fire('Success', response.Message, 'success').then(() => {
                        GetSaveSettings();
                        $('#clockModal').modal('hide');
                    });
                }
                else {
                    Swal.fire('Failed', response.Message, 'error');
                }
            },
            error: function (err) {
                console.error(err.Message);
            }
        });
    });
    async function setFallbackCenterDynamically() {
        try {
            const response = await fetch('https://ipapi.co/json/');
            const data = await response.json();

            if (data && data.latitude && data.longitude) {
                fallbackCenter = {
                    lat: parseFloat(data.latitude),
                    lng: parseFloat(data.longitude)
                };
                console.log("Updated fallbackCenter from IP:", fallbackCenter);
            } else {
                console.warn("Location data not available. Using default fallback.");
            }
        } catch (error) {
            console.error("Failed to fetch IP-based location. Using default:", error);
        }
    }
    window.initMap = function () {
        (async () => {
            await setFallbackCenterDynamically();
            const mapContainer = document.getElementById("mapClock");

            if (!mapContainer) {
                console.error("mapClock element not found!");
                return;
            }

            const map = new google.maps.Map(mapContainer, {
                center: fallbackCenter,
                zoom: 6
            });

            window.myMapInstance = map;
        })();
    };

    async function GetInfoTypes() {
        $.ajax({
            url: apiConnection + 'api/ClockApi/GetInformationType',
            type: 'GET',
            headers: {
                Authorization: 'Bearer ' + jwtToken
            },
            success: function (response) {
                const dropdowns = [
                    { id: "#info1", instance: info1Choices },
                    { id: "#info2", instance: info2Choices },
                    { id: "#info3", instance: info3Choices },
                    { id: "#info4", instance: info4Choices },
                    { id: "#info5", instance: info5Choices },
                ];

                if (response && response.StatusCode === 200 && response.Entity?.length > 0) {
                    dropdowns.forEach((drop, index) => {
                        const $el = $(drop.id);

                        if (drop.instance) {
                            drop.instance.destroy();
                        }

                        $el.empty();
                        $el.append("<option value='' disabled>Select Info Type</option>");

                        $.each(response.Entity, function (i, type) {
                            $el.append(
                                $("<option>")
                                    .attr("value", type.Id)
                                    .text(type.Name || type.InfoName)
                            );
                        });

                        // Set value before initializing
                        if (defaultValues[drop.id]) {
                            $el.val(defaultValues[drop.id]);
                        }

                        // Reinitialize Choices
                        const newInstance = new Choices(drop.id, {
                            shouldSort: false,
                            searchEnabled: false
                        });

                        switch (drop.id) {
                            case "#info1": info1Choices = newInstance; break;
                            case "#info2": info2Choices = newInstance; break;
                            case "#info3": info3Choices = newInstance; break;
                            case "#info4": info4Choices = newInstance; break;
                            case "#info5": info5Choices = newInstance; break;
                        }

                        if (index === dropdowns.length - 1) {
                            BindClockSettings(window.defaultInfoData);
                        }
                    });
                }
            },
            error: function (err) {
                console.error(err);
                Swal.fire('Error', 'Failed to load information types.', 'error');
            }
        });
    }


    async function GetSaveSettings() {
        $.ajax({
            url: apiConnection + 'api/ClockApi/GetSaveClockSetting?userId=' + userId,
            type: 'GET',
            headers: {
                Authorization: 'Bearer ' + jwtToken
            },
            success(response) {
                if (response && response.StatusCode === 200 && response.Entity) {
                    console.log(response.Entity);
                    const data = response.Entity;
                    if (data != null) {
                        BindClockSettings(response.Entity);
                    }
                }

            },
            error(err) {
                console.error('Failed to load saved clock settings:', err);
                Swal.fire('Error', 'Failed to load saved clock settings.', 'error');
            }
        });
    }


    $(document).on('click', '#btnResetSetting', function () {

        $.ajax({
            url: apiConnection + 'api/ClockApi/ResetClockSettings?userId=' + userId,
            type: 'POST',
            headers: {
                Authorization: 'Bearer ' + jwtToken
            },
            processData: false,
            contentType: false,
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    Swal.fire('Success', response.Message, 'success').then(() => {
                        GetSaveSettings();
                        $('#clockModal').modal('hide');
                    });
                }
                else {
                    Swal.fire('Failed', response.Message, 'error');
                }
            },
            error: function (err) {
                console.error(err.Message);
            }
        });
    });
    function BindClockSettings(data) {
        $("#loader").show();
        if (!data) { $("#loader").hide(); return; }
        for (let i = 1; i <= 5; i++) {
            const selector = '#info' + i;
            const valueToSelect = data['InfoType' + i] ? data['InfoType' + i].toString() : defaultValues[selector]; // fallback to default
            let instance = null;

            switch (selector) {
                case '#info1': instance = info1Choices; break;
                case '#info2': instance = info2Choices; break;
                case '#info3': instance = info3Choices; break;
                case '#info4': instance = info4Choices; break;
                case '#info5': instance = info5Choices; break;
            }

            if (instance) {
                instance.removeActiveItems();
                instance.setChoiceByValue(valueToSelect);
            }
        }
        savedChannelIds = [];
        viewdetailId = 0;
        clockTypeChoices.setChoiceByValue(data.ClockType.toString());
        $('#clockType').trigger('change');
        $('#dataFieldheader').val(data.HeadingColor);
        $('#dataFieldvalue').val(data.ValueFieldColor);

        audioMeterChoices.setChoiceByValue(data.AudioMeter);
        $('#analogPageBgColor').val(data.AnalogPageBackgroundColor);
        $('#analogDialBgColor').val(data.AnalogDialBgcolor);
        $('#analogHourMinutesHandColor').val(data.AnalogHoursMinutesHandColor);
        $('#analogSecondHandColor').val(data.AnalogSecondColor);
        $('#analogBezelColor').val(data.AnalogBezelColor);
        $('#showAnalogBezel').prop('checked', data.AnalogShowBezel === true);
        $('#digitalBgColor').val(data.DigitalPageBackgroundColor);
        $('#digitalDigitColor').val(data.DigitalDigitColor);
        if (data.ClockType == 1) {
            clockBody.css('background', data.AnalogPageBackgroundColor)
            clockBody.css('--clock-dial', data.AnalogDialBgcolor);
            clockBody.css('--clock-minutes', data.AnalogHoursMinutesHandColor);
            $('.custom_dial_number').css('color', data.AnalogHoursMinutesHandColor);
            clockBody.css('--clock-bezal', data.AnalogBezelColor);
            clockBody.css('--clock-seconds', data.AnalogSecondColor);
            const bezelColor = $('#showAnalogBezel').prop('checked') ? data.AnalogBezelColor : 'transparent';
            clockBody.css('--clock-bezal', bezelColor);

        } else {
            clockBody.css('background', data.DigitalPageBackgroundColor);
            $('#time_between, #time, #time_sec, #date').css('color', data.DigitalDigitColor);
        }
        $('#boxBackground').val(data.StationSettingBoxColor);
        $('#clockStationBody .select_tr').prop('checked', false).prop('disabled', false).closest('tr').removeClass('tr_selected');
        $('#clockStationBody .viewdetail').prop('checked', false);
        $('#clockStationBody .audionmeter').prop('checked', false);
        $('#ClockStationCard').empty();
        if (constLoginFromLayout == "Admin" || constLoginFromLayout == "Group Admin") {
            
            if (Array.isArray(data.SaveStationSetting) && data.SaveStationSetting.length > 0) {
                data.SaveStationSetting.forEach(item => {
                    const clickedId = item.clickedId.toString();
                    savedChannelIds.push(clickedId);
                    if (item.detailView === true) {
                        if (UserStationId.length > 0) {
                            const stringUserStationIds = UserStationId.map(id => id.toString());
                            viewdetailId = stringUserStationIds.includes(clickedId) ? clickedId : 0;
                        } else {
                            viewdetailId = clickedId;
                        }
                    }

                    console.log('viewdetailId :' + viewdetailId);
                    const $row = $('#clockStationBody .select_tr').filter(function () {
                        return $(this).val().toString().trim() === clickedId;
                    }).closest('tr');

                    if ($row.length) {
                        const $selectTr = $row.find('.select_tr');
                        const $viewDetail = $row.find('.viewdetail');
                        const $audioMeter = $row.find('.audionmeter');

                        $selectTr.prop('checked', true);
                        $row.addClass('tr_selected');

                        if (item.detailView === true) {
                            $viewDetail.prop('checked', true);
                            $selectTr.prop('disabled', true);
                        }

                        if (item.audioMeter === true) {
                            $audioMeter.prop('checked', true);
                        }
                    }
                });

                const totalCheckboxes = $('#clockStationBody .select_tr').length;
                const checkedCheckboxes = $('#clockStationBody .select_tr:checked').length;

                $('#selectAll').prop('checked', totalCheckboxes > 0 && totalCheckboxes === checkedCheckboxes);
                if (savedChannelIds.length > 0) {
                    GetSaveChannels(savedChannelIds, 1);
                }

            }
            else {
                if (savedChannelIds.length == 0) {

                    GetSaveChannels(savedChannelIds, 2);
                }
            }
        }
        else {
            
            GetSaveChannels(savedChannelIds, 2);

            
        }
    }
    function GetSaveChannels(savedChannelIds, flag) {
        if (channelId) {
            if (savedChannelIds.length === 0 || !savedChannelIds.includes(channelId)) {
                savedChannelIds.push(channelId);
            }
        }
        const formData = new FormData();
        savedChannelIds.forEach(id => formData.append('Ids', id));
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
                        st.ListenersYesterdaySameTime = status.ListenersYesterdaySameTime;
                    }
                });

                renderStationCards(stations, flag);
            });
        }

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
                var data = response.Details;
                processStations(data);
                //renderStationCards(data, flag);
            },
            error(err) {
                console.error('Failed to fetch channel data:', err);
            }
        });
    }
    async function renderStationCards(data, flag) {
        var boxcolor = $('#boxBackground').val();
        const container = $('#ClockStationCard');
        const container2 = $('#ViewDetailCard');
        container.empty();
        container2.empty();
        if (UserStationId.length > 0) {
            data = data.filter(station => UserStationId.includes(station.ChannelId));
        }
        let mainCardId = !viewdetailId || viewdetailId === 0
            ? localStorage.getItem("EditStationId")
            : viewdetailId;
        console.log(data);
        for (const station of data) {
            let encoderBadge = station.EncoderStatus ? "bg-success" : "bg-danger";
            let metaBadge = station.MetaDataStatus ? "bg-success" : "bg-danger";
            let isEncoderConnected = station.EncoderStatus ? "Connected" : "Disconnected";
            let isMetaConnected = station.MetaDataStatus ? "Connected" : "Disconnected";

            const lowerName = station.ChannelName.toLowerCase();
            if (lowerName === "kbygfm2") {
                isEncoderConnected = "Connected";
                isMetaConnected = "Connected";
                encoderBadge = "bg-success";
                metaBadge = "bg-success";
            }

            if (station.ChannelId == mainCardId) {
                let countToShow = station.CurrentListenerCount;

                if (lowerName.includes("kbygfm2")) {
                    countToShow = await loadMapIfKbygfm(station.MountPoint);
                } else {
                    await loadMapIfKbygfm(station.MountPoint);
                }
                //${ countToShow } /${station.PeakListenerCount}
                const viewDetailCard = `
                <div class="card-body stationCard1" style="background:${boxcolor}" data-id="${station.ChannelId}" data-audio="${station.Link}">
                    <div class="d-flex justify-content-between">
                        <h6>${station.ChannelName}</h6>
                        <div>
                            <p class="mb-0">Encoder Status</p>
                            <div class="d-flex align-items-center gap-2">
                                <p class="text-primary mb-0">${isEncoderConnected}</p>
                                <div class="custom_badge ${encoderBadge}"></div>
                            </div>
                        </div>
                    </div>
                    <div style="margin-top: 2.5rem !important"><img src="${station.Logo}" alt="" class="station_logo type_2"></div>
                    <div class="d-flex justify-content-between" style="margin-top: 2.5rem !important">
                        <p>
                            Current listener
                            <span class="text-primary d-block currClass">
                                
                            </span>
                        </p>
                        <div>
                            <p class="mb-0">Metadata Capture</p>
                            <div class="d-flex align-items-center gap-2">
                                <p class="text-primary mb-0">${isMetaConnected}</p>
                                <div class="custom_badge ${metaBadge}"></div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
                container2.append(viewDetailCard);
            }
            //else {
            //    const regularCard = `
            //    <div class="col">
            //        <div class="clock_card card h-100 stationCard" style="background:${boxcolor}" data-id="${station.ChannelId}" data-audio="${station.Link}">
            //            <div class="card-body">
            //                <div class="d-flex justify-content-between">
            //                    <h6>${station.ChannelName}</h6>
            //                    <div>
            //                        <p class="mb-0">Encoder Status</p>
            //                        <div class="d-flex align-items-center gap-2">
            //                            <p class="text-primary mb-0">${isEncoderConnected}</p>
            //                            <div class="custom_badge ${encoderBadge}"></div>
            //                        </div>
            //                    </div>
            //                </div>
            //                <div style="margin-top: 2.5rem !important"><img src="${station.Logo}" alt="" class="station_logo type_2"></div>
            //                <div class="d-flex justify-content-between" style="margin-top: 2.5rem !important">
            //                    <p>
            //                        Current listener
            //                        <span class="text-primary d-block">
            //                            ${station.CurrentListenerCount}/${station.PeakListenerCount}
            //                        </span>
            //                    </p>
            //                    <div>
            //                        <p class="mb-0">Metadata Capture</p>
            //                        <div class="d-flex align-items-center gap-2">
            //                            <p class="text-primary mb-0">${isMetaConnected}</p>
            //                            <div class="custom_badge ${metaBadge}"></div>
            //                        </div>
            //                    </div>
            //                </div>
            //            </div>
            //        </div>
            //    </div>
            //`;
            //    container.append(regularCard);
            //}
        }

        const selectedStation = data.find(x => x.ChannelId == mainCardId);
       
        if (flag == 2) {
            SetSelectedInfoTexts(selectedStation);
            tryPlayInitialStation(selectedStation);
            $("#DetailCard").removeClass('d-none');
            $("#ClockStationCard").addClass('d-none');
            $("#loader").hide();
        } else {
            SetSelectedInfoTexts(selectedStation);
            tryPlayInitialStation(selectedStation);
            $("#DetailCard").addClass('d-none');
            $("#ClockStationCard").removeClass('d-none');
            $("#loader").hide();
        }
    }


    function SetSelectedInfoTexts(station) {
        var headercolor = $('#dataFieldheader').val();
        var valuecolor = $('#dataFieldvalue').val();

        const selectedInfoTexts = {};

        for (let i = 1; i <= 5; i++) {
            let instance = null;
            switch (i) {
                case 1: instance = info1Choices; break;
                case 2: instance = info2Choices; break;
                case 3: instance = info3Choices; break;
                case 4: instance = info4Choices; break;
                case 5: instance = info5Choices; break;
            }
            if (instance) {
                let selected = instance.getValue();
                let value = instance.getValue(true);
                let label = selected.length > 0 ? selected.label : null;
                selectedInfoTexts['info' + i] = {
                    value: value,
                    label: selected.label
                };
            }
        }
        $('#DetailCard').empty();
        for (let i = 1; i <= 5; i++) {
            const infodata = selectedInfoTexts['info' + i];

            if (infodata && infodata.value !== 1 && infodata.label !== 'None') {
                switch (infodata.label) {
                    case "Current listeners":
                        const currentListeners = station.CurrentListenerCount || 0;
                        const yesterdayListeners = station.ListenersYesterdaySameTime || 0;

                        let percentage, arrow;

                       if (yesterdayListeners === 0 && currentListeners === 0) {
                            percentage = 0;
                            arrow = "";
                        } else if (yesterdayListeners === 0 && currentListeners > 0) {
                            percentage = 100;
                            arrow = "⬆️";
                        } else {
                            const diff = currentListeners - yesterdayListeners;
                            percentage = ((Math.abs(diff) / yesterdayListeners) * 100).toFixed(1);
                            arrow = diff >= 0 ? "⬆️" : "⬇";
                        }
                        $('.currClass').text(`${percentage}% ${arrow}`);
                        row = `
                            <div class="col d-flex justify-content-start">
                                <div class="d-flex flex-column">
                                    <h4 class="info-heading" style="color:${headercolor}">${infodata.label}</h4>
                                    <p class="card-text" style="color:${valuecolor}">
                                        ${percentage}% ${arrow}
                                    </p>
                                </div>
                            </div>
                        `;
                    break;

                    case "Encoder status":
                        const encoderBadge = station.EncoderStatus === true ? "bg-success" : "bg-danger";
                        const encoderText = station.EncoderStatus === true ? "Connected" : "Disconnected";
                        row = `
                    <div class="col d-flex justify-content-start">
                        <div class="d-flex flex-column">
                            <h4 class="info-heading"  style="color:${headercolor}">${infodata.label}</h4>
                            <div class="d-flex align-items-center gap-2">
                                <p class="mb-0 card-text"  style="color:${valuecolor}">Connected</p>
                                <div class="custom_badge bg-success"></div>
                            </div>
                        </div>
                    </div>
                `;
                        break;

                    case "Metadata capture":
                        const metaBadge = station.MetaDataStatus === true ? "bg-success" : "bg-danger";
                        const metaText = station.MetaDataStatus === true ? "Connected" : "Disconnected";
                        row = `
                    <div class="col d-flex justify-content-start">
                        <div class="d-flex flex-column">
                            <h4 class="info-heading"  style="color:${headercolor}">${infodata.label}</h4>
                            <div class="d-flex align-items-center gap-2">
                                <p class="mb-0 card-text"  style="color:${valuecolor}">${metaText}</p>
                                <div class="custom_badge ${metaBadge}"></div>
                            </div>
                        </div>
                    </div>
                `;
                        break;
                  
                    default:
                        // Generic label if no match (optional)
                        row = `
                    <div class="col d-flex justify-content-start">
                        <div class="d-flex flex-column">
                            <h4 class="info-heading" style="color:${headercolor}">${infodata.label}</h4>
                            <p class="card-text" style="color:${valuecolor}">N/A</p>
                        </div>
                    </div>
                `;
                }
                if (infodata.label != "Oldest listener") 
                    { $('#DetailCard').append(row); }
            }
        }

    }
    function tryPlayInitialStation(station) {
        if (userInteracted && station?.Link) {
            if (currentAudio) {
                currentAudio.pause();
                currentAudio.currentTime = 0;
            }
            currentAudio = new Audio(station.Link);
            currentAudio.play().catch(err => console.warn("Initial audio play failed:", err));
        }
    }
    $(document).off('click').on('click', '.stationCard', function () {
        const clickedCard = $(this);
        const clickedChannelId = clickedCard.data('id');
        const clickedAudio = clickedCard.data('audio');
        const boxcolor = $('#boxBackground').val();
        const detailCard = $('#ViewDetailCard .stationCard1');
        const detailChannelId = detailCard.data('id');

        // Swap old detailCard back into list
        if (detailCard.length > 0) {
            const oldAudio = detailCard.data('audio');
            const oldStationHtml = `
            <div class="col">
                <div class="clock_card card h-100 stationCard" style="background:${boxcolor}" data-id="${detailChannelId}" data-audio="${oldAudio}">
                    <div class="card-body">
                        ${detailCard.html()}
                    </div>
                </div>
            </div>
        `;
            $('#ClockStationCard').append(oldStationHtml);
        }

        // Create new detailCard
        const newDetailCardHtml = `
        <div class="card-body stationCard1" style="background:${boxcolor}" data-id="${clickedChannelId}" data-audio="${clickedAudio}">
            ${clickedCard.find('.card-body').html()}
        </div>
    `;
        $('#ViewDetailCard').html(newDetailCardHtml);

        // Remove from list
        clickedCard.closest('.col').remove();

        // Load map if needed
        loadMapIfKbygfm(clickedCard.find("h6").text());

        // Pause current audio
        if (currentAudio && !currentAudio.paused) {
            currentAudio.pause();
            currentAudio.currentTime = 0;
        }

        // Play new audio
        if (clickedAudio) {
            currentAudio = new Audio(clickedAudio);
            currentAudio.play().catch(err => console.warn("Audio failed to play:", err));
        }
    });
    $(document).on('click', '.stationCard1', function () {
        const audioUrl = $(this).data('audio');
        if (!audioUrl) return;

        if (!currentAudio || currentAudio.src !== audioUrl) {
            if (currentAudio) {
                currentAudio.pause();
                currentAudio.currentTime = 0;
            }
            currentAudio = new Audio(audioUrl);
            currentAudio.play().catch(err => console.warn("Audio failed to play:", err));
        } else {
            if (currentAudio.paused) {
                currentAudio.play().catch(err => console.warn("Resume failed:", err));
            } else {
                currentAudio.pause();
            }
        }
    });


    let mapInstance = null;
    async function loadMapIfKbygfm(channelName) {
        const mapElement = document.getElementById("mapClock");
        if (!mapElement || !channelName) return 0;
        try {
            const res = await fetch(apiConnection + 'api/ClockApi/GetConnection?channelName=' + channelName, {
                headers: {
                    'Authorization': 'Bearer ' + jwtToken
                }
            });

            const response = await res.json();

            if (response && response.Entity && Array.isArray(response.Entity)) {
                initMapWithLocations(response.Entity);
                totalStaticConnection = response.Id;
                return response.Total || 0;
            } else {
                mapInstance = new google.maps.Map(mapElement, {
                    zoom: 6,
                    center: fallbackCenter,
                });

                return 0;
            }
        } catch (err) {
            console.error("Map API Error", err);
            return 0;
        }
        //if (channelName.toLowerCase().includes("kbygfm2") || channelName.toLowerCase().includes("wabc")) {
            
        //} else {
        //    mapInstance = new google.maps.Map(mapElement, {
        //        zoom: 6,
        //        center: fallbackCenter,
        //    });
        //    return 0;
        //}
    }
    function initializeChoicesDropdowns() {
        destroyAllChoices(); // Clean old instances

        info1Choices = new Choices("#info1", { removeItemButton: true, shouldSort: false });
        info2Choices = new Choices("#info2", { removeItemButton: true, shouldSort: false });
        info3Choices = new Choices("#info3", { removeItemButton: true, shouldSort: false });
        info4Choices = new Choices("#info4", { removeItemButton: true, shouldSort: false });
        info5Choices = new Choices("#info5", { removeItemButton: true, shouldSort: false });
    }

    function destroyAllChoices() {
        if (info1Choices) info1Choices.destroy();
        if (info2Choices) info2Choices.destroy();
        if (info3Choices) info3Choices.destroy();
        if (info4Choices) info4Choices.destroy();
        if (info5Choices) info5Choices.destroy();
    }

    //function loadMapIfKbygfm(channelName, callback) {
    //    const mapElement = document.getElementById("mapClock");
    //    if (!mapElement || !channelName) {
    //        if (callback) callback(0);
    //        return;
    //    }

    //    if (channelName.toLowerCase().includes("kbygfm") || channelName.toLowerCase().includes("wabc")) {
    //        fetch(apiConnection + 'api/ClockApi/GetConnection', {
    //            headers: {
    //                'Authorization': 'Bearer ' + jwtToken
    //            }
    //        })
    //            .then(res => res.json())
    //            .then(response => {
    //                if (response && response.Data && Array.isArray(response.Data)) {
    //                    initMapWithLocations(response.Data);
    //                    totalStaticConnection = response.Total;
    //                    if (callback) callback(response.Total || 0);
    //                } else {
    //                    if (callback) callback(0);
    //                }
    //            })
    //            .catch(err => {
    //                console.error("Map API Error", err);
    //                if (callback) callback(0);
    //            });
    //    } else {
    //        mapInstance = new google.maps.Map(mapElement, {
    //            zoom: 6,
    //            center: fallbackCenter,
    //        });
    //        if (callback) callback(0);
    //    }
    //}


    function initMapWithLocations(locations) {
        const mapElement = document.getElementById("mapClock");
        if (!mapElement) {
            console.error("Map element not found");
            return;
        }

        const map = new google.maps.Map(mapElement, {
            zoom: 6,
            center: fallbackCenter, // India default center
        });
        const infoWindow = new google.maps.InfoWindow();
        locations.forEach(loc => {
            const lat = parseFloat(loc.Geo.Latitude);
            const lng = parseFloat(loc.Geo.Longitude);

            if (!isNaN(lat) && !isNaN(lng)) {
                const marker = new google.maps.Marker({
                    position: { lat, lng },
                    map: map,
                    title: `${loc.Geo.City || ""}, ${loc.Country || ""} (${loc.IP || ""})`
                });
                const content = `
                                <div class="custom-info-window">
                                    <h6 class="mb-2 pe-3">${loc.Geo.City}</h6>
                                    <p class="mb-2 fw-bold">${loc.Country}</p>
                                    <div>
                                        <span>Connected from IP: </span> <span class="text-wrap fw-bold">${loc.IP}</span>
                                    </div>
                                </div>
                            `;

                marker.addListener('click', function () {
                    infoWindow.setContent(content);
                    infoWindow.open(map, marker);
                });
            } else {
                console.warn("Invalid lat/lng for:", loc);
            }
        });

    }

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