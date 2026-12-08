$(document).ready(function () {
    const apiConnection = getAPIConnection();
    const jwtToken = localStorage.getItem('Token');

    let submissionType = "upload";
    let scheduleDate = ""; // Track selected date
    let datePickerVisible = false;
    let mediaId = "";
    
    GetAudioList();
    function GetAudioList() {
        $.ajax({
            url: apiConnection + 'api/GeneralTaskApi/GetAudioFile',
            type: 'GET',
            headers: {
                "Authorization": "Bearer " + jwtToken
            },

            success: function (response) {
                if (response && response.StatusCode == 200) {
                    if (response.Entity.length > 0) {
                        if ($.fn.DataTable.isDataTable('#fileTable')) {
                            currentPageIndex = $('#fileTable').DataTable().page.info().page;
                            $('#fileTable').DataTable().destroy();
                        }
                        $("#fileTableBody").empty();
                        for (var i = 0; i < response.Entity.length; i++) {
                            var data = response.Entity[i]
                            var newrow = `
                             <tr>
                    <td data-id="${data.Id}" class="Episodes-Link">${data.AudioName}</td>
                </tr>
                            `;
                            $("#fileTableBody").append(newrow);
                        }
                    }
                    else {
                        $("#fileTableBody").empty();
                        var newrow = `
                        <tr>
                        <td>No Record found</td>
                        </tr>
                        `;
                        $("#fileTableBody").append(newrow);
                    }
                    $('#fileTable').DataTable({
                        scrollX: true
                    }).page(currentPageIndex).draw(false);
                }
                else {
                    Swal.fire('Failed', response.Message, 'error');
                }
            },
            error: function (error) {
                console.error(error);
                Swal.fire("Error", "Internal Server Error", "error");
            }
        });
    }
    //loadShows();
    // Track which button was clicked
    $(document).on('click', '.Episodes-Link', function () {
        var link = $(this).data('id');
        mediaId = link;
        $("#fileUpload").val("");
        $('#filename').val($(this).text());
        $('#fileSelectModal').modal('hide');
        $('#TextFileModificationModel').modal('hide');


    });
    $(document).on('click', '#mainUpdate, #update', async function () {
        if (submissionType === "future" && datePickerVisible) {
            scheduleDate = $('#datepickerContainer').val().trim();
            if (!scheduleDate) {
                $('#DateError').text("Please select a schedule date.");
                return;
            }
        }
        await handleEpisodeSubmit();
    });

    $(document).on('click', '#Draft', async function () {
        submissionType = 'draft';
        await handleEpisodeSubmit();
    });





    

    $(document).on('click', '#Future', function () {
        submissionType = "future";
        showDatePicker();
    });

   
    $(document).on('click', '#upload', function () {
        $('#TextFileModificationModel').modal('show');
    });
    $(document).on('click', '#selectaccount', function () {
        $('#fileSelectModal').modal('show');
     });
    $('#fileSelectModal').on('shown.bs.modal', function () {
        // Only initialize if it hasn't already
        if (!$.fn.DataTable.isDataTable('#fileTable')) {
            $('#fileTable').DataTable({
                scrollX: true
            });
        } else {
            $('#fileTable').DataTable().columns.adjust().draw();
        }
    });

    $(document).on('change', '#selectAllEpisode', function () {
        $('.allEpisode').prop('checked', this.checked);
    });
    ClassicEditor.create(document.querySelector('#editor'), {
        toolbar: [
            "undo",
            "redo",
            "heading",
            "bold",
            "italic",
            "underline",
            "link",
            "bulletedList",
            "numberedList",
            "alignment", "outdent", "indent"

        ]
    })
        .then(editor => {
            ckEditorInstance = editor;
            editor.editing.view.change(writer => {
                writer.setStyle('background-color', '#2b2b2b', editor.editing.view.document.getRoot());
                writer.setStyle('color', '#ffffff', editor.editing.view.document.getRoot());
            });
        })
        .catch(error => {
            console.error(error);
        });
    $(document).on('click', '#moresetting', function () {
        $('#more').toggleClass('d-none');
        $(this).find('i').toggleClass('bi-chevron-down bi-chevron-up');
    });
    const showDatePicker = () => {
        const datepickerContainer = document.getElementById("datepickerContainer");
        datepickerContainer.style.display = "block"; // Make it visible
        datePickerVisible = true; // Mark it visible
        if (!datepickerContainer.querySelector("input")) {
            const dateInput = document.createElement("input");
            dateInput.id = "scheduleDate";
            datepickerContainer.appendChild(dateInput);
        }
        var currentDate = new Date();

        // Format it in dd-MM-yyyy hh:mm tt format (12-hour clock)
        var day = currentDate.getDate().toString().padStart(2, '0');
        var month = (currentDate.getMonth() + 1).toString().padStart(2, '0'); // Months are 0-based
        var year = currentDate.getFullYear();
        var hours = currentDate.getHours();
        var minutes = currentDate.getMinutes().toString().padStart(2, '0');
        var ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12;
        hours = hours ? hours : 12; // The hour '0' should be '12'
        var formattedTime = hours + ':' + minutes + ' ' + ampm;
        var formattedDate = day + '-' + month + '-' + year + ' ' + formattedTime;

        // Now, set the datetime-local input value in yyyy-MM-ddTHH:mm format (local time)
        var localHours = currentDate.getHours().toString().padStart(2, '0');
        var localMinutes = currentDate.getMinutes().toString().padStart(2, '0');
        var localDate = currentDate.getFullYear() + '-' + (currentDate.getMonth() + 1).toString().padStart(2, '0') + '-' + currentDate.getDate().toString().padStart(2, '0');
        var localFormattedDate = localDate + 'T' + localHours + ':' + localMinutes;

        // Set the datetime-local input value
        document.getElementById("datepickerContainer").value = localFormattedDate;
    };
    const hideDatePicker = () => {
        const datepickerContainer = document.getElementById("datepickerContainer");
        datepickerContainer.style.display = "none"; // Hide it
        datepickerContainer.innerHTML = ""; // Clear the contents
    };

    const episodeId = $('#EpisodeId').val();
    if (episodeId) {
        GetEpisodeDetails(episodeId);
    }
    function formatDuration(duration) {
        var hours = Math.floor(duration / 3600);
        var minutes = Math.floor((duration % 3600) / 60);
        var seconds = Math.floor(duration % 60);

        return [
            String(hours).padStart(2, '0'),
            String(minutes).padStart(2, '0'),
            String(seconds).padStart(2, '0')
        ].join(':');
    }
    $(document).on('change', '#fileUpload', function () {
        var fileInput = $(this)[0];
        var file = fileInput.files[0];
        var allowedExtensions = /(\.mp3|\.mp4)$/i;

        if (file) {
            if (!allowedExtensions.exec(file.name)) {
                $('#fileUpload').val('');
                $('#fileError').removeClass('d-none');
                return;
            } else {
                $('#filename').val(file.name);
                $('#fileError').addClass('d-none');

                // Create URL for the file
                const url = URL.createObjectURL(file);

                // Create audio or video element based on type
                const isAudio = file.type.startsWith('audio');
                const mediaElement = document.createElement(isAudio ? 'audio' : 'video');

                mediaElement.preload = 'metadata';
                mediaElement.src = url;

                // Wait for metadata to load to get duration
                mediaElement.onloadedmetadata = function () {
                    URL.revokeObjectURL(mediaElement.src); // clean up

                    const durationInSeconds = mediaElement.duration;
                    console.log("Duration:", durationInSeconds + " seconds");
                    var formattedTime = formatDuration(durationInSeconds);
                    console.log("Formatted Duration:", formattedTime + " seconds");
                    // Now create FormData and send
                    const formData = new FormData();
                    formData.append("Audio", file);
                    formData.append("Duration", formattedTime); // send duration if needed

                    $.ajax({
                        url: apiConnection + 'api/GeneralTaskApi/AddAudioFile',
                        type: 'POST',
                        data: formData,
                        processData: false,
                        contentType: false,
                        headers: {
                            "Authorization": "Bearer " + jwtToken
                        },
                        success: function (response) {
                            mediaId = response.Entity.Id;
                            Swal.fire({
                                icon: 'success',
                                title: 'Uploaded successfully!',
                                confirmButtonText: 'OK'
                            }).then(() => {
                                const modal = bootstrap.Modal.getInstance(document.getElementById('TextFileModificationModel'));
                                modal.hide();
                                $('#fileUpload').val('');
                            });
                        },
                        error: function (xhr) {
                            Swal.fire({
                                icon: 'error',
                                title: 'Upload failed',
                                text: xhr.responseText || 'An error occurred.'
                            });
                        }
                    });
                };
            }

        } else {
            $('#filename').val('No file selected..');
            $('#fileError').addClass('d-none');
        }
    });


    $(document).on('change', '#addBanner', function (event) {
        const preview = $('#bannerPreview');
        const file = event.target.files[0];

        if (file) {
            const reader = new FileReader();
            reader.onload = function (e) {
                const img = $('<img>', {
                    src: e.target.result,
                    alt: 'Background Image',
                    css: {
                        'max-width': '100%',
                        'max-height': '100%',
                        'border-radius': '8px'
                    }
                });
                preview.empty().append(img);
            };
            reader.readAsDataURL(file);
        } else {
            preview.html('<span class="text-muted">No image selected</span>');
        }
    });
    // Reset form and image preview when Cancel button is clicked
    $(document).on('click', '#btnCancel', function () {
        $('#addEpisodeForm')[0].reset();
        $('#bannerPreview').html('<span class="text-muted">No image selected</span>');
    });

    // Fetch and populate shows
    async function loadShows() {
        const apiUrl = apiConnection + "api/GeneralTaskApi/GetShowsList"; // Replace `apiConnection` with actual base URL if not already defined

        const formData = new FormData(); // Optional: add filters like formData.append("TypeId", 1);

        try {
            const response = await fetch(apiUrl, {
                method: "POST",
                headers: {
                    "Authorization": "Bearer " + jwtToken
                },
                body: formData
            });
            if (response.ok) {
                const result = await response.json();

                if (result.Entity && Array.isArray(result.Entity)) {
                    const showDropdown = document.getElementById("showDropdown");
                    showDropdown.innerHTML = '<option value="">-- Select a Show --</option>'; // Reset dropdown

                    result.Entity.forEach(show => {
                        const option = document.createElement("option");
                        option.value = show.Id;
                        option.textContent = show.ShowName;
                        showDropdown.appendChild(option);
                    });
                } else {
                    document.getElementById("ShowError").textContent = "No shows found.";
                }
            } else {
                document.getElementById("ShowError").textContent = "Failed to load shows.";
            }
        } catch (error) {
            document.getElementById("ShowError").textContent = "Failed to load shows.";
            console.error("Error fetching shows:", error);
        }
    }
    async function handleEpisodeSubmit() {
        const title = $('#title').val().trim();
        const description = ckEditorInstance.getData().trim();
        const filename = $('#filename').val().trim();
        const showId = $('#ShowId').val();
        const episodeId = $('#EpisodeId').val();
        //const mediaId = $('#MediaId').val(); // GET THIS DIRECTLY

        $('#ShowError').text('');
        $('#TitleError').text('');
        $('#DesError').text('');
        $('#DateError').text('');

        if (mediaId==="") {
            Swal.fire("Warning", "Please upload a file.", "warning");
            return;
        }

        if (title.length < 3) {
            $('#TitleError').text("Title must be at least 3 characters.");
            return;
        }

        if (!description || description.length < 5) {
            $('#DesError').text("Description must be at least 5 characters.");
            return;
        }

        if (submissionType === "future") {
            const scheduleDate = $('#datepickerContainer').val().trim();
            if (!scheduleDate) {
                $('#DateError').text("Please select a schedule date.");
                return;
            }
        }

        const formData = new FormData();
        formData.append('ShowId', showId);
        formData.append('EpisodeId', episodeId);
        formData.append('FileName', filename);
        formData.append('Title', title);
        formData.append('Description', description);
        formData.append('SeasonNumber', $('#SeasonNo').val() || '');
        formData.append('EpisodeNumber', $('#EpisodeNo').val() || '');
        formData.append('EpisodeLink', $('#EpisodeLink').val().trim() || '');

        // Map string values
        const episodeTypeMap = { full: 1, trailer: 2, bonus: 3 };
        const contentTypeMap = { clean: 1, explicit: 2 };

        const episodeTypeVal = $('input[name="EpisodeType"]:checked').val();
        const contentTypeVal = $('input[name="content"]:checked').val();

        formData.append('EpisodeTypeId', episodeTypeMap[episodeTypeVal] || '');
        formData.append('ContentTypeId', contentTypeMap[contentTypeVal] || '');

        // Flags
        formData.append('IsDraft', submissionType === 'draft' ? 'true' : 'false');
        formData.append('IsScheduled', submissionType === 'future' ? 'true' : 'false');
        formData.append('IsPublished', submissionType === 'upload' ? 'true' : 'false');
        formData.append('MediaId', mediaId); // This is where your MediaId goes

        if (submissionType === 'future') {
            formData.append('ScheduledDate', $('#datepickerContainer').val().trim());
        }

        const file = $('#addBanner')[0].files[0];
        if (file) {
            formData.append('Image', file);
        }

        for (let pair of formData.entries()) {
            console.log(`${pair[0]}:`, pair[1]);
        }

        try {
            const response = await fetch(apiConnection + "api/GeneralTaskApi/AddUpdateEpisode", {
                method: "POST",
                headers: {
                    "Authorization": "Bearer " + jwtToken
                },
                body: formData
            });

            const data = await response.json();

            if (data && data.StatusCode === 200) {
                Swal.fire("Success", data.Message, "success").then(() => {
                    window.location.href = `/home/episodelist?showId=${showId}`;
                });
            } else {
                Swal.fire("Error", data.Message || "Something went wrong.", "error");
            }
        } catch (error) {
            console.error("Error submitting form:", error);
            Swal.fire("Error", "Internal Server Error", "error");
        }
    }

    // Handle form submission
   

    async function GetEpisodeDetails(episodeId) {
        const url = apiConnection + "api/GeneralTaskApi/GetEpisodeById?EpisodeId=" + episodeId;

        try {
            const response = await fetch(url, {
                headers: {
                    "Authorization": "Bearer " + jwtToken
                }
            });

            const data = await response.json();
            console.log(data);

            if (data && data.StatusCode === 200) {
                const ep = data.Entity;

                $('#ShowId').val(ep.ShowId);
                $('#EpisodeId').val(ep.EpisodeId);
                $('#filename').val(ep.FileName);
                $('#title').val(ep.Title);
                $('#SeasonNo').val(ep.SeasonNumber);
                $('#EpisodeNo').val(ep.EpisodeNumber);
                $('#EpisodeLink').val(ep.EpisodeLink);
                mediaId = ep.MediaId === "00000000-0000-0000-0000-000000000000" ? "" : ep.MediaId;
                // Radio buttons
                // Mapping numeric values to string values for radio buttons
                const episodeTypeMap = { 1: 'full', 2: 'trailer', 3: 'bonus' };
                const contentTypeMap = { 1: 'clean', 2: 'explicit' };

                // Set EpisodeType radio button based on numeric value
                const episodeTypeVal = episodeTypeMap[ep.EpisodeTypeId] || '';  // Default if value not found
                if (episodeTypeVal) {
                    $(`input[name="EpisodeType"][value="${episodeTypeVal}"]`).prop('checked', true);
                }

                // Set ContentType radio button based on numeric value
                const contentTypeVal = contentTypeMap[ep.ContentTypeId] || '';  // Default if value not found
                if (contentTypeVal) {
                    $(`input[name="content"][value="${contentTypeVal}"]`).prop('checked', true);
                }

                // If CKEditor instance is available
                // Set CKEditor 5 data
                if (ckEditorInstance) {
                    ckEditorInstance.setData(ep.Description || "");
                }



                // Show existing banner
                const preview = $('#bannerPreview');
                if (ep.ImagePath) {

                    const img = $('<img>', {
                        src: ep.ImagePath,
                        alt: 'Episode Banner',
                        css: {
                            'max-width': '100%',
                            'max-height': '100%',
                            'border-radius': '8px'
                        }
                    });
                    preview.empty().append(img);
                } else {
                    preview.html('<span class="text-muted">No image selected</span>');
                }

            } else {
                Swal.fire("Error", data.Message, "error");
            }
        } catch (error) {
            console.error(error);
            Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
        }
    }


})