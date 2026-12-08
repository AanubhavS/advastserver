$(document).ready(function () {
    const apiConnection = getAPIConnection();
    const jwtToken = localStorage.getItem('Token');
    let existingFiles = [];  // files fetched from DB
    let newFiles = [];       // files selected via input
    const mobileConnection = getMobileAPIConnection();
    //let existingAudioFiles = [];
    window.stationChoices = new Choices('#StationList', {
        searchEnabled: true,
        placeholderValue: 'Select a station',

    });
   
    const UserId = localStorage.getItem('UserId');
    const loginrole = localStorage.getItem('LoginFrom');
    const isGroupAdminInitial = loginrole === 'Group Admin';
    let selectedStationId = [];
   
    $('.general').on('click', function () {

        $('.general').css('border-bottom', '2px solid var(--bs-primary)');
        $('.client, .spots, .additional').css('border-bottom', 'none');

        $('#generalSettings').removeClass('d-none');
        $('#clientInformation, #spots, #additionalOptions').addClass('d-none');
    });

    $('.client').on('click', function () {
        $('.client').css('border-bottom', '2px solid var(--bs-primary)');
        $('.general, .spots, .additional').css('border-bottom', 'none');

        $('#clientInformation').removeClass('d-none');
        $('#generalSettings, #spots, #additionalOptions').addClass('d-none');
    });

    $('.spots').on('click', function () {
        $('.spots').css('border-bottom', '2px solid var(--bs-primary)');
        $('.general, .client, .additional').css('border-bottom', 'none');

        $('#spots').removeClass('d-none');
        $('#generalSettings, #clientInformation, #additionalOptions').addClass('d-none');
    });

    $('.additional').on('click', function () {
        $('.additional').css('border-bottom', '2px solid var(--bs-primary)');
        $('.general, .client, .spots').css('border-bottom', 'none');

        $('#additionalOptions').removeClass('d-none');
        $('#generalSettings, #clientInformation, #spots').addClass('d-none');
    });
    $('input[name="address"]').change(function () {
        var selectedValue = $(this).val();
        if (selectedValue === "centerPoint") {
            $("#forCenterPoint").removeClass('d-none');
            $("#forZipCode").addClass('d-none');
        } else if (selectedValue === "zipCode") {
            $("#forCenterPoint").addClass('d-none');
            $("#forZipCode").removeClass('d-none');
        }
    });
    $('input[name="restrictAddress"]').change(function () {
        var selectedValue = $(this).val();
        if (selectedValue === "resCenterPoint") {
            $("#forRestrictCenterPoint").removeClass('d-none');
            $("#forRestrictZipCode").addClass('d-none');
        } else if (selectedValue === "resZipCode") {
            $("#forRestrictCenterPoint").addClass('d-none');
            $("#forRestrictZipCode").removeClass('d-none');
        }
    });
    function formatBytes(bytes) {
        const kb = bytes / 1024;
        const mb = kb / 1024;
        return mb > 1 ? mb.toFixed(1) + ' MB' : kb.toFixed(1) + ' KB';
    }
    $('#browseBtn').on('click', function () {
        $('#mp3Input').click();
    });
    $('#mp3Input').on('change', function () {
        const files = Array.from(this.files);
        const $container = $('#previewContainer');

        files.forEach(file => {
            if (file.size > 10 * 1024 * 1024) {
                Swal.fire('Warning', file.name + " is larger than 10MB and was skipped.", 'warning');
                return;
            }

            newFiles.push(file); // track new file

            const index = newFiles.length - 1;
            const $fileDiv = $(`
            <div class="p-2 rounded d-flex justify-content-between align-items-center mb-2 text-light">
                <div>
                    <div class="fw-semibold">${file.name}</div>
                    <small class="text-muted">${formatBytes(file.size)} • estimating...</small>
                </div>
                <button class="btn btn-sm btn-outline-danger" data-type="new" data-index="${index}">
                    <i class="bi bi-trash"></i>
                </button>
            </div>
        `);

            const audio = new Audio(URL.createObjectURL(file));
            audio.addEventListener('loadedmetadata', function () {
                const duration = Math.floor(audio.duration);
                const mins = Math.floor(duration / 60);
                const secs = duration % 60;
                $fileDiv.find('small').text(`${formatBytes(file.size)} • ${mins}:${secs.toString().padStart(2, '0')} duration`);
            });

            $container.append($fileDiv);
        });

        this.value = ''; // allow re-selecting same file
    });
    $('#previewContainer').on('click', 'button[data-type]', function () {
        const type = $(this).data('type');
        const index = parseInt($(this).data('index'));

        if (type === 'new') {
            newFiles.splice(index, 1);
        } else if (type === 'existing') {
            existingFiles.splice(index, 1);
        }

        // Re-render everything
        renderPreview();
    });

    function renderPreview() {
        const $container = $('#previewContainer').empty();

        existingFiles.forEach((f, i) => {
            const $fileDiv = $(`
            <div class="p-2 rounded d-flex justify-content-between align-items-center mb-2 text-light">
                <div>
                    <div class="fw-semibold">${f.FileName}</div>
                    <small class="text-muted">${formatBytes(f.SizeInBytes || 0)} • estimating...</small>
                </div>
                <button class="btn btn-sm btn-outline-danger" data-type="existing" data-index="${i}">
                    <i class="bi bi-trash"></i>
                </button>
            </div>
        `);

            const audio = new Audio(f.FilePath);
            audio.addEventListener('loadedmetadata', function () {
                const duration = Math.floor(audio.duration);
                const mins = Math.floor(duration / 60);
                const secs = duration % 60;
                $fileDiv.find('small').text(`${formatBytes(f.SizeInBytes || 0)} • ${mins}:${secs.toString().padStart(2, '0')} duration`);
            });

            $container.append($fileDiv);
        });

        newFiles.forEach((file, i) => {
            const $fileDiv = $(`
            <div class="p-2 rounded d-flex justify-content-between align-items-center mb-2 text-light">
                <div>
                    <div class="fw-semibold">${file.name}</div>
                    <small class="text-muted">${formatBytes(file.size)} • estimating...</small>
                </div>
                <button class="btn btn-sm btn-outline-danger" data-type="new" data-index="${i}">
                    <i class="bi bi-trash"></i>
                </button>
            </div>
        `);

            const audio = new Audio(URL.createObjectURL(file));
            audio.addEventListener('loadedmetadata', function () {
                const duration = Math.floor(audio.duration);
                const mins = Math.floor(duration / 60);
                const secs = duration % 60;
                $fileDiv.find('small').text(`${formatBytes(file.size)} • ${mins}:${secs.toString().padStart(2, '0')} duration`);
            });

            $container.append($fileDiv);
        });
    }
    // date-change listener inside #generalSettings
    $('#generalSettings #startDate, #generalSettings #endDate').on('change', function () {

        /* ---------- start date must exist ---------- */
        const $start = $('#generalSettings #startDate');
        const $end = $('#generalSettings #endDate');
        const startVal = $start.val();
        if (!startVal) return;                                 // nothing to validate yet

        const startDate = new Date(startVal);
        const today = new Date(); today.setHours(0, 0, 0, 0);

        if (startDate < today) {
            Swal.fire('Warning', 'Start date must be today or later', 'warning');
            $start.val('');                                    // ← clear invalid value
            return;
        }

        /* ---------- end-date (only if field filled & not “no expiration”) ---------- */
        const endVal = $end.val();
        const noExpChk = $('#generalSettings #noExpiration');

        if (endVal || !(noExpChk.length && noExpChk.is(':checked'))) {
            const endDate = new Date(endVal);
            if (endDate < startDate) {
                Swal.fire('Warning', 'End date cannot be earlier than start date', 'warning');
                $end.val('');                                  // ← clear invalid value
            }
        }
    });



    //Cancel button work
    //General setting cancel btn
    $('#generalSettings .btn-secondary').on('click', function () {
        // Clear all input values inside #generalSettings
        $('#generalSettings').find('input[type="text"], input[type="number"], input[type="date"]').val('');

        // Reset radio buttons: set CPM as checked (default)
        $('#generalSettings input[name="costType"][id="cpm"]').prop('checked', true);

        // Uncheck "No Expiration" checkbox
        $('#noExpiration').prop('checked', false);
    });
    //Client info cancel btn
    $('#clientInformation .btn-secondary').on('click', function () {
        // Clear all input values inside #clientInformation
        $('#clientInformation').find('input').val('');
    });
    //Additional info cancel btn
    $('#additionalOptions .btn-secondary').on('click', function () {
        // Clear the text input
        $('#additionalOptions #destinationUrl').val('');

        // Reset radio buttons: set 'Enabled' as checked (default)
        $('#additionalOptions input[name="activeType"][id="activeenable"]').prop('checked', true);
    });
    //Spot details cancel btn
    $(document).on('click', '#CancelBtn', function () {
        if (isSpotInitalSaved) {
            // Reset only these fields after save
            $('#addressInput, #distanceInput, #zipCodeInput, #restrictAddressInput, #restrictDistanceInput, #restrictZipCodeInput').val('');

            // Reset radio buttons
            $('input[name="address"]').prop('checked', false);
            $('input[name="address"][value="centerPoint"]').prop('checked', true);

            $('input[name="restrictAddress"]').prop('checked', false);
            $('input[name="restrictAddress"][value="resCenterPoint"]').prop('checked', true);

            // Clear dynamic tables
            $('#allowedCenterPoint tbody').empty();
            $('#allowedZipCode tbody').empty();
            $('#restrictedCenterPoint tbody').empty();
            $('#restrictedZipCode tbody').empty();

            // Restore UI sections visibility
            $('#forZipCode').addClass('d-none');
            $('#forCenterPoint').removeClass('d-none');
            $('#forRestrictZipCode').addClass('d-none');
            $('#forRestrictCenterPoint').removeClass('d-none');

        } else {
            // Full reset (your previous full reset code here)
            $('#startDate, #endDate, #addressInput, #distanceInput, #zipCodeInput, #restrictAddressInput, #restrictDistanceInput, #restrictZipCodeInput').val('');

            $('input[name="address"]').prop('checked', false);
            $('input[name="address"][value="centerPoint"]').prop('checked', true);

            $('input[name="restrictAddress"]').prop('checked', false);
            $('input[name="restrictAddress"][value="resCenterPoint"]').prop('checked', true);

            $('#allowedCenterPoint tbody').empty();
            $('#allowedZipCode tbody').empty();
            $('#restrictedCenterPoint tbody').empty();
            $('#restrictedZipCode tbody').empty();

            $('#eventList').empty();
            $('#previewContainer').empty();

            $('#calendarBody').empty();

            $('#currentWeekDisplay').text('');

            $('#calendarTable').hide();

            $('#forZipCode').addClass('d-none');
            $('#forCenterPoint').removeClass('d-none');
            $('#forRestrictZipCode').addClass('d-none');
            $('#forRestrictCenterPoint').removeClass('d-none');
            $('#startDate, #endDate').prop('disabled', false).prop('readonly', false);

            // reset saved flag just in case
            isSpotInitalSaved = false;
        }
    });

    // Save General Settings
    $('#generalSettings .btn-primary').on('click', async function () {
        // Get values by ID
        const campaignId = $('#campaignId').val() || 0;   // hidden input → number-or-0
        const campaignName = $('#generalSettings #campaignName').val();  // Get campaign name by ID
        const costType = $('input[name="costType"]:checked').next('label').text();  // Get the label text of the selected radio button
        const costValue = $('#generalSettings #costValue').val();  // Get the cost value by ID
        const startDate = $('#generalSettings #startDate').val();  // Get the campaign start date by ID
        let endDate = $('#generalSettings #endDate').val();  // Get the campaign end date by ID
        const maxImpressions = $('#generalSettings #maxImpressions').val();  // Get max impressions by ID
        const noExpiration = $('#noExpiration').is(':checked') ? true : false;

        if (noExpiration) {
            endDate = null;
        }
        // Individual field validation
        if (!campaignName) {
            Swal.fire('Warning', 'Campaign Name is required.', 'warning');
            return;
        }

        if (!costType) {
            Swal.fire('Warning', 'Please select a Cost Type.', 'warning');
            return;
        }

        if (!costValue) {
            Swal.fire('Warning', 'Cost Value is required.', 'warning');
            return;
        }

        if (!startDate) {
            Swal.fire('Warning', 'Start Date is required.', 'warning');
            return;
        }

        if (!noExpiration && !endDate) {
            Swal.fire('Warning', 'Please enter End Date or select No Expiration.', 'warning');
            return;
        }
        if (!maxImpressions) {
            Swal.fire('Warning', 'Please enter max impression.', 'warning');
            return;
        }
        // Date validations
        const today = new Date();
        today.setHours(0, 0, 0, 0); // set to midnight to compare only date part

        const start = new Date(startDate);
        //if (start <= today) {
        //    Swal.fire('Warning', 'Start date must be today or after today.', 'warning');
        //    return;
        //}
        const stationId = stationChoices.getValue(true);
        if (!noExpiration && endDate) {
            const end = new Date(endDate);
            if (end < start) {
                Swal.fire('Warning', 'End date cannot be earlier than start date.', 'warning');
                return;
            }
        }
        const isPreRoll = $('#preRoll').is(':checked');
        const isMidRoll = $('#midRoll').is(':checked');
        const data = {
            campaignId,
            campaignName,
            costType,
            costValue,
            startDate,
            endDate,
            maxImpressions,
            noExpiration,
            stationId,
            isPreRoll,   
            isMidRoll    
        };

        console.log('Saving General Settings:', data);

        try {
            // Perform the API call with fetch
            const response = await fetch(apiConnection + "api/campaign/add", {
                method: 'POST',
                headers: {
                    'Authorization': 'Bearer ' + jwtToken,  // Add Authorization header
                    'Content-Type': 'application/json'  // Set content type to JSON
                },
                body: JSON.stringify(data)  // Convert data to JSON string
            });
            const result = await response.json();

            if (response.ok) {

                // Handle success response
                if (result.StatusCode === 200) {
                    Swal.fire('Success', 'General Settings Saved!', 'success');
                    // Store CampaignId in hidden field
                    $('#campaignId').val(result.Id);
                    // Initialize global object if needed
                    window.MyApp = window.MyApp || {};
                    window.MyApp.saveStatus = window.MyApp.saveStatus || {};
                    window.MyApp.saveStatus.general = true; // set flag directly
                    // Switch tab to "Client"
                    $('.client').css('border-bottom', '2px solid var(--bs-primary)');
                    $('.general, .spots, .additional').css('border-bottom', 'none');

                    $('#clientInformation').removeClass('d-none');
                    $('#generalSettings, #spots, #additionalOptions').addClass('d-none');
                } else {
                    Swal.fire('Error', result.message, 'error');
                }
            } else {
                Swal.fire('Error', result.message, 'error');
            }
        } catch (error) {
            // Handle errors
            console.error('Error saving campaign settings:', error);
            Swal.fire('Error', 'Something went wrong. Please try again.', 'error');
        }
        //Swal.fire('Success', 'General Settings Saved!', 'success');
    });

    // Save Client Contact Information
    $('#clientInformation .btn-primary').on('click', async function () {
        const clientName = $('#clientName').val();
        const contactName = $('#primaryContactName').val();
        const email = $('#clientEmailAddress').val();
        const phone = $('#clientPhoneNumber').val();
        const address = $('#clientMailingAddress').val();
        const campaignIdStr = $('#campaignId').val();

        // Convert campaignId to integer
        const campaignId = parseInt(campaignIdStr);

        // Basic validation
        if (!clientName) {
            Swal.fire('Warning', 'Client Name is required.', 'warning');
            return;
        }
        if (!contactName) {
            Swal.fire('Warning', 'Contact Name is required.', 'warning');
            return;
        }
        if (!email) {
            Swal.fire('Warning', 'Email is required.', 'warning');
            return;
        }

        // Email format validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            Swal.fire('Warning', 'Please enter a valid email address.', 'warning');
            return;
        }

        if (!phone) {
            Swal.fire('Warning', 'Phone is required.', 'warning');
            return;
        }

        // Phone number format validation: only digits and 8 to 15 in length
        const phoneRegex = /^\d{8,15}$/;
        if (!phoneRegex.test(phone)) {
            Swal.fire('Warning', 'Phone number must be between 8 to 15 digits.', 'warning');
            return;
        }

        if (!address) {
            Swal.fire('Warning', 'Address is required.', 'warning');
            return;
        }

        if (isNaN(campaignId)) {
            Swal.fire('Warning', 'Campaign ID not found, please save general setting first then add client.', 'warning');
            return;
        }

        const clientIdStr = $('#clientId').val(); // assuming hidden field or input
        const clientId = parseInt(clientIdStr) || 0; // default to 0 if not provided

        const data = {
            clientId,
            campaignId,
            clientName,
            contactName,
            email,
            phone,
            address
        };

        console.log('Saving Client Contact Information:', data);

        try {
            const response = await fetch(apiConnection + "api/campaign/SaveClient", {
                method: 'POST',
                headers: {
                    'Authorization': 'Bearer ' + jwtToken,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok && result.StatusCode === 200) {
                Swal.fire('Success', 'Client Information Saved!', 'success');
                // Ensure window.MyApp and saveStatus exist
                window.MyApp = window.MyApp || {};
                window.MyApp.saveStatus = window.MyApp.saveStatus || {};
                window.MyApp.saveStatus.client = true;  // set flag directly
                $('.spots').css('border-bottom', '2px solid var(--bs-primary)');
                $('.general, .client, .additional').css('border-bottom', 'none');

                $('#spots').removeClass('d-none');
                $('#generalSettings, #clientInformation, #additionalOptions').addClass('d-none');
            } else {
                Swal.fire('Error', result.message || 'Failed to save client info.', 'error');
            }
        } catch (error) {
            console.error('Error saving client info:', error);
            Swal.fire('Error', 'Something went wrong. Please try again.', 'error');
        }
    });

    // Save Additional Options
    $('#additionalOptions .btn-primary').on('click', async function () {
        const destinationUrl = $('#additionalOptions #destinationUrl').val();
        const activeLabel = $('input[name="activeType"]:checked').next('label').text().trim();
        const campaignIdStr = $('#campaignId').val();
        const campaignId = parseInt(campaignIdStr);
        const optionIdStr = $('#optionId').val(); // assuming hidden field or input
        const optionId = parseInt(optionIdStr) || 0; // default to 0 if not provided
        if (isNaN(campaignId)) {
            Swal.fire('Warning', 'Campaign ID not found, Please save general setting first.', 'warning');
            return;
        }
        if (!destinationUrl) {
            Swal.fire('Warning', 'Please provide Destination URL', 'warning');
            return;
        }
        // Use boolean for activeType
        const activeType = (activeLabel === "Enabled");

        const data = {
            optionId,
            campaignId,
            destinationUrl,
            activeType
        };

        console.log('Saving Additional Options:', data);

        try {
            const response = await fetch(apiConnection + "api/campaign/SaveAdditionalOptions", {
                method: 'POST',
                headers: {
                    'Authorization': 'Bearer ' + jwtToken,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok && result.StatusCode === 200) {
                // Initialize window.MyApp.saveStatus if it doesn't exist
                window.MyApp = window.MyApp || {};
                window.MyApp.saveStatus = window.MyApp.saveStatus || {};
                Swal.fire('Success', 'Additional Options Saved!', 'success').then(() => {
                    window.MyApp.saveStatus.option = true;
                    window.location.href = '/home/campaignmanagement';
                });
            } else {
                Swal.fire('Error', result.message || 'Failed to save additional options.', 'error');
            }
        } catch (error) {
            console.error('Error saving additional options:', error);
            Swal.fire('Error', 'Something went wrong. Please try again.', 'error');
        }
    });

    // Save Spots (if necessary)
    let currentSpotId = null;
    let isSpotInitalSaved = false;

    document.getElementById("saveSchedule").addEventListener("click", async function () {
        const campaignId = parseInt($('#campaignId').val());
        const spotId = parseInt($('#spotId').val());   // make sure the input’s id="spotId"
        const spotstartDateVal = $('#spots #startDate').val();
        const spotendDateVal = $('#spots #endDate').val();

        // === Basic Validations ===
        if (!campaignId || isNaN(campaignId)) {
            Swal.fire('Warning', 'Campaign ID is missing. Please save general settings first', 'warning');
            return;
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0); // Remove time

        const startDate = new Date(spotstartDateVal);
        const endDate = new Date(spotendDateVal);

        // === Events Validation ===
        const eventsRaw = collectWeeklyEvents();
        if (!eventsRaw || eventsRaw.length === 0) {
            Swal.fire('Warning', 'Please add at least one event before saving.', 'warning');
            return;
        }

        const formattedEvents = eventsRaw.map(e => ({
            eventDate: e.date,
            timeSlot: e.time,
            /*title: e.title || ''*/
        }));

        const step1Request = {
            campaignId: campaignId,
            startDate: spotstartDateVal,
            endDate: spotendDateVal || null,  // pass null if empty string
            events: formattedEvents
        };

        try {
            const response = await fetch(apiConnection + "api/campaign/CreateSpotStep1", {
                method: "POST",
                headers: {
                    'Authorization': 'Bearer ' + jwtToken,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(step1Request)
            });

            const result = await response.json();

            if (response.ok) {
                if (result.StatusCode === 200) {
                    currentSpotId = result.Id;
                    if (result.Entity !== null && Array.isArray(result.Entity) && result.Entity.length > 0) {
                        const errors = result.Entity.join('<br>');
                        Swal.fire({
                            title: 'Some Events Skipped',
                            html: errors,
                            icon: 'warning'
                        });
                    } else {
                        Swal.fire('Success', 'Spot Events Saved', 'success');
                    }

                    // Make sure saveStatus exists
                    window.MyApp.saveStatus = window.MyApp.saveStatus || {};

                    // Set the spot flag to true
                    window.MyApp.saveStatus.spot = true;
                    isSpotInitalSaved = true;
                } else {
                    Swal.fire('Error', result.Message || result.message || 'Unknown error', 'error');
                }
            } else {
                Swal.fire('Error', result.Message || result.message || 'Failed to save Events', 'error');
            }
        } catch (error) {
            console.error('Error saving Spot events:', error);
            Swal.fire('Error', 'Something went wrong. Please try again.', 'error');
        }
    });


    document.getElementById("saveDetails").addEventListener("click", async function () {
        const spotIdValue = $('#spotId').val();

        if (spotIdValue && !isNaN(parseInt(spotIdValue))) {
            currentSpotId = parseInt(spotIdValue);
        }

        if (!currentSpotId) {
            Swal.fire('Warning', 'Please save the event schedule first.', 'warning');
            return;
        }

        const allowed = collectLocationData('Allowed');      // ← rows from the active Allowed picker
        const restricted = collectLocationData('Restricted');   // ← rows from the active Restricted picker
        // In other JS files
        const existingAudioFiles = window.MyApp.existingAudioFiles;

        const step2Request = {
            spotId: currentSpotId,
            allowedLocations: allowed,
            restrictedLocations: restricted,
            existingAudioFiles: existingAudioFiles
        };

        const formData = new FormData();
        formData.append("request", JSON.stringify(step2Request));

        const totalFilesCount = (existingAudioFiles?.length ?? 0) + newFiles.length;

        if (totalFilesCount > 3) {
            Swal.fire("Warning", "You can only upload up to 3 MP3 files in total.", "warning");
            return;
        }

        for (let i = 0; i < newFiles.length; i++) {
            if (newFiles[i].size > 10 * 1024 * 1024) {
                Swal.fire("Warning", `${newFiles[i].name} exceeds 10MB.`, "warning");
                return;
            }
            formData.append("audioFiles", newFiles[i]);
        }



        try {
            const response = await fetch(apiConnection + "api/campaign/SaveSpotDetails", {
                method: "POST",
                headers: {
                    'Authorization': 'Bearer ' + jwtToken
                },
                body: formData
            });

            const result = await response.json();

            if (response.ok && result.StatusCode === 200) {
                Swal.fire('Success', 'Spot details and audio files saved successfully!', 'success');
                $('.additional').css('border-bottom', '2px solid var(--bs-primary)');
                $('.general, .client, .spots').css('border-bottom', 'none');

                $('#additionalOptions').removeClass('d-none');
                $('#generalSettings, #clientInformation, #spots').addClass('d-none');
            } else {
                Swal.fire('Error', result.Message || 'Unknown error occurred', 'error');
            }
        } catch (error) {
            console.error('Error:', error);
            Swal.fire('Error', 'Something went wrong. Please try again.', 'error');
        }
    });

    //Back button logic
    $('#backBtn').on('click', function (e) {
        /* which sections still false? */
        const unsaved = Object.entries(window.MyApp.saveStatus || {})
            .filter(([_, v]) => !v)
            .map(([k]) => k);

        if (unsaved.length === 0) return;          // everything saved → carry on

        e.preventDefault();                        // stop navigation
        const list = unsaved.join(', ');           // e.g. "client, spot"

        Swal.fire({
            icon: 'warning',
            title: 'Unsaved changes',
            html: `${list} data not saved.<br>Save now or come back later?`,
            showCancelButton: true,
            confirmButtonText: 'Save later',
            cancelButtonText: 'Save now'
        }).then(res => {
            if (res.isConfirmed) {
                window.location.href = '/home/CampaignManagement';
            }
            // else stay on the page and let user finish saving
        });
    });


    // Placeholder: replace with your actual logic
    function convertDayToDate(dayShortName) {
        const today = new Date();
        const dayMap = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 0 };

        const targetDay = dayMap[dayShortName];
        const resultDate = new Date(today);

        resultDate.setDate(today.getDate() + ((7 + targetDay - today.getDay()) % 7));
        resultDate.setHours(0, 0, 0, 0);

        return resultDate.toISOString(); // Format suitable for backend
    }
    // Helper to collect events from calendar
    function collectWeeklyEvents() {
        const events = [];

        $('#calendarBody td.active').each(function () {
            const $cell = $(this);
            const dateObj = $cell.data('date');
            const time = $cell.data('time');

            if (!(dateObj instanceof Date) || isNaN(dateObj)) return;

            const year = dateObj.getFullYear();
            const month = String(dateObj.getMonth() + 1).padStart(2, '0');
            const day = String(dateObj.getDate()).padStart(2, '0');
            const localDate = `${year}-${month}-${day}`;

            events.push({
                date: localDate, // correct local date
                time: time
            });
        });

        return events;
    }


    /* ----------------------------------------------------
   Collect ONLY the active picker’s rows (Allowed/Restricted)
   ---------------------------------------------------- */
    function collectLocationData(section) {

        /* ➊ Which radio is checked? .......................... */
        const radioSelector = section === 'Allowed'
            ? "input[name='address']:checked"
            : "input[name='restrictAddress']:checked";

        const pickerValue = $(radioSelector).val();      // 'centerPoint' | 'zipCode' | 'resCenterPoint' | 'resZipCode'

        /* ➋ Pick the correct table by ID ..................... */
        const tableId = (function () {
            switch (pickerValue) {
                case 'centerPoint': return '#forCenterPoint';
                case 'zipCode': return '#forZipCode';
                case 'resCenterPoint': return '#forRestrictCenterPoint';
                case 'resZipCode': return '#forRestrictZipCode';
                default: return null;
            }
        })();

        if (!tableId) return [];          // safety guard

        /* ➌ Collect rows ..................................... */
        const rows = [];
        if (pickerValue.toLowerCase().includes('centerpoint')) {
            $(`${tableId} table tbody tr`).each(function () {
                const $tdAddress = $(this).find('td:eq(1)');
                rows.push({
                    locationType: section,
                    addressOrZip: $tdAddress.clone()    // clone so we don't affect the DOM
                        .children('input').remove().end()  // remove hidden inputs text from result
                        .text().trim(),
                    distanceInMiles: parseFloat($(this).find('td:eq(2)').text()) || null,
                    latitude: $tdAddress.find('input[name$="Lat[]"]').val() || null,
                    longitude: $tdAddress.find('input[name$="Lng[]"]').val() || null
                });
            });
        } else { // Zip Code picker
            $(`${tableId} table tbody tr`).each(function () {
                rows.push({
                    locationType: section,
                    addressOrZip: $(this).find('td:eq(1)').text().trim(),
                    distanceInMiles: null,
                    latitude: null,
                    longitude: null
                });
            });
        }
        return rows;
    }


    /* ===========================================================
    1)  DUPLICATE-CHECK HELPER  (returns {found, inTable})
    =========================================================== */
    function dupExists(tables /* [{sel, label}] */, colIdx, value) {
        value = value.trim().toLowerCase();
        for (const { sel, label } of tables) {
            const hit = $(`${sel} tbody tr`).toArray().some(tr =>
                $(tr).find(`td:eq(${colIdx})`).text().trim().toLowerCase() === value
            );
            if (hit) return { found: true, inTable: label };
        }
        return { found: false, inTable: null };
    }

    /* ===========================================================
       2)  ALLOWED  –  CENTER POINT
       =========================================================== */
    $('#AddGroupAllowedCenterPoint').on('click', function () {
        const address = $('#addressInput').val();
        const distance = $('#distanceInput').val();
        const lat = $('#centerLat').val();
        const lng = $('#centerLng').val();

        if (!address || !distance) {
            Swal.fire('Warning', 'Please fill out both the address and distance fields.', 'warning');
            return;
        }

        if (!lat || !lng) {
            Swal.fire('Warning', 'Please enter a valid address.', 'warning');
            return;
        }
      
        const dup = dupExists(
            [
                { sel: '#allowedCenterPoint', label: 'Allowed center-point list' },
                { sel: '#restrictedCenterPoint', label: 'Restricted center-point list' }
            ],
            1,
            address
        );
        if (dup.found) {
            Swal.fire('Warning', `This address already exists in the <b>${dup.inTable}</b>.`, 'warning');
            return;
        }

        const rowCount = $('#allowedCenterPoint tbody tr').length + 1;
        $('#allowedCenterPoint tbody').append(`
    <tr>
        <td>${rowCount}</td>
        <td>${address}
            <input type="hidden" name="allowedLat[]" value="${lat}">
            <input type="hidden" name="allowedLng[]" value="${lng}">
        </td>
        <td>${distance}</td>
        <td><button class="btn btn-sm btn-outline-danger removeAllowedCenterPoint"><i class="bi bi-trash"></i></button></td>
    </tr>`);
        $('#addressInput, #distanceInput, #centerLat, #centerLng').val('');
    });


    $('#allowedCenterPoint').on('click', '.removeAllowedCenterPoint', function () {
        $(this).closest('tr').remove();
        reOrderTableRows('#allowedCenterPoint');
    });

    /* ===========================================================
       3)  ALLOWED  –  ZIP CODE
       =========================================================== */
    $('#AddGroupAllowedZipCode').on('click', function () {
        const zipCode = $('#zipCodeInput').val();

        if (!zipCode) {
            Swal.fire('Warning', 'Please enter a zip code.', 'warning');
            return;
        }

        const dup = dupExists(
            [
                { sel: '#allowedZipCode', label: 'Allowed zip-code list' },
                { sel: '#restrictedZipCode', label: 'Restricted zip-code list' }
            ],
            1,
            zipCode
        );
        if (dup.found) {
            Swal.fire('Warning', `This zip code already exists in the <b>${dup.inTable}</b>.`, 'warning');
            return;
        }

        const rowCount = $('#allowedZipCode tbody tr').length + 1;
        $('#allowedZipCode tbody').append(`
    <tr>
            <td>${rowCount}</td><td>${zipCode}</td>
            <td><button class="btn btn-sm btn-outline-danger removeAllowedZipCode"><i class="bi bi-trash"></i></button></td>
    </tr>`);
        $('#zipCodeInput').val('');
    });

    $('#allowedZipCode').on('click', '.removeAllowedZipCode', function () {
        $(this).closest('tr').remove();
        reOrderTableRows('#allowedZipCode');
    });

    /* ===========================================================
       4)  RESTRICTED  –  CENTER POINT
       =========================================================== */
    $('#AddGroupRestrictedCenterPoint').on('click', function () {
        const address = $('#restrictAddressInput').val();
        const distance = $('#restrictDistanceInput').val();
        const lat = $('#restrictLat').val();
        const lng = $('#restrictLng').val();

        if (!address || !distance) {
            Swal.fire('Warning', 'Please fill out both the address and distance fields.', 'warning');
            return;
        }

        if (!lat || !lng) {
            Swal.fire('Warning', 'Please enter a valid address.', 'warning');
            return;
        }

        const dup = dupExists(
            [
                { sel: '#allowedCenterPoint', label: 'Allowed center-point list' },
                { sel: '#restrictedCenterPoint', label: 'Restricted center-point list' }
            ],
            1,
            address
        );
        if (dup.found) {
            Swal.fire('Warning', `This address already exists in the <b>${dup.inTable}</b>.`, 'warning');
            return;
        }

        const rowCount = $('#restrictedCenterPoint tbody tr').length + 1;
        $('#restrictedCenterPoint tbody').append(`
    <tr>
        <td>${rowCount}</td>
        <td>${address}
            <input type="hidden" name="restrictedLat[]" value="${lat}">
            <input type="hidden" name="restrictedLng[]" value="${lng}">
        </td>
        <td>${distance}</td>
        <td><button class="btn btn-sm btn-outline-danger removeRestrictedCenterPoint"><i class="bi bi-trash"></i></button></td>
    </tr>`);
        $('#restrictAddressInput, #restrictDistanceInput, #restrictLat, #restrictLng').val('');
    });


    $('#restrictedCenterPoint').on('click', '.removeRestrictedCenterPoint', function () {
        $(this).closest('tr').remove();
        reOrderTableRows('#restrictedCenterPoint');
    });

    /* ===========================================================
       5)  RESTRICTED  –  ZIP CODE
       =========================================================== */
    $('#AddGroupRestrictedZipCode').on('click', function () {
        const zipCode = $('#restrictZipCodeInput').val();

        if (!zipCode) {
            Swal.fire('Warning', 'Please enter a zip code.', 'warning');
            return;
        }

        const dup = dupExists(
            [
                { sel: '#allowedZipCode', label: 'Allowed zip-code list' },
                { sel: '#restrictedZipCode', label: 'Restricted zip-code list' }
            ],
            1,
            zipCode
        );
        if (dup.found) {
            Swal.fire('Warning', `This zip code already exists in the <b>${dup.inTable}</b>.`, 'warning');
            return;
        }

        const rowCount = $('#restrictedZipCode tbody tr').length + 1;
        $('#restrictedZipCode tbody').append(`
    <tr>
            <td>${rowCount}</td><td>${zipCode}</td>
            <td><button class="btn btn-sm btn-outline-danger removeRestrictedZipCode"><i class="bi bi-trash"></i></button></td>
    </tr>`);
        $('#restrictZipCodeInput').val('');
    });

    $('#restrictedZipCode').on('click', '.removeRestrictedZipCode', function () {
        $(this).closest('tr').remove();
        reOrderTableRows('#restrictedZipCode');
    });



    // Reorder table rows after delete
    function reOrderTableRows(tableId) {
        $(tableId).find('tbody tr').each(function (index) {
            $(this).find('td:first').text(index + 1);
        });
    }

    // Toggle allowed location UI
    $('input[name="address"]').on('change', function () {
        if ($(this).val() === 'centerPoint') {
            $('#forCenterPoint').removeClass('d-none');
            $('#forZipCode').addClass('d-none');
        } else if ($(this).val() === 'zipCode') {
            $('#forZipCode').removeClass('d-none');
            $('#forCenterPoint').addClass('d-none');
        }
    });

    // Toggle restricted location UI
    $('input[name="restrictAddress"]').on('change', function () {
        if ($(this).val() === 'resCenterPoint') {
            $('#forRestrictCenterPoint').removeClass('d-none');
            $('#forRestrictZipCode').addClass('d-none');
        } else if ($(this).val() === 'resZipCode') {
            $('#forRestrictZipCode').removeClass('d-none');
            $('#forRestrictCenterPoint').addClass('d-none');
        }
    });
    
    //function GetStationList() {
    //    var url = mobileConnection + "api/OpenAccess/GetSelectedChannelWeb";
    //    var selectedIds = Array.isArray(selectedStationId) ? selectedStationId : [selectedStationId];

    //    $.ajax({
    //        url: url,
    //        type: "POST",
    //        contentType: "application/json",
    //        data: JSON.stringify(selectedIds), // send as JSON array
    //        success: function (response) {
    //            console.log(response);
    //            if (response && response.StatusCode === 200) {
    //                const stations = response.Details;
    //                const $stationList = $('#StationList');
    //                $stationList.empty();
    //                stations.forEach(station => {
    //                    $stationList.append(
    //                        $('<option>', {
    //                            value: station.ID,
    //                            text: station.ChannelName
    //                        })
    //                    );
    //                });

    //                if (window.stationChoices) {
    //                    window.stationChoices.destroy();
    //                }

    //                window.stationChoices = new Choices('#StationList', {
    //                    searchEnabled: true,
    //                    placeholderValue: 'Select a station',
    //                });

    //                // 🔑 Trigger a custom event when stations are ready
    //                $(document).trigger("stationsReady");
    //            } else {
    //                Swal.fire("Error", response.Message, "error");
    //            }
    //        },
    //        error: function (error) {
    //            if (error?.responseJSON?.StatusCode === 500) {
    //                console.error(error.responseJSON.Message);
    //                Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
    //            }
    //        }
    //    });
    //}
   
})