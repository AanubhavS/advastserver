$(document).ready(function () {
    const apiConnection = getAPIConnection();
    const jwtToken = localStorage.getItem('Token');
    $('.mediaFilesTable').DataTable({
        scrollX: true,
        columnDefs: [
            { orderable: false, targets: 0 }
        ]
    });
    $(document).on('click', '#AddFiles', function () {
        $('#AddAudioFileModel').modal('show');
    });
    $(document).on('click', '.btn-close,.btn-cancel', function () {
        $('#AddAudioFileModel').modal('hide');
        $('#fileName').addClass('d-none').text('');
        $('#fileError').addClass('d-none').text('');
        $('#fileUpload').val('');

    });
    // When "Select All" is toggled
    $(document).on('change', '#selectAllFiles', function () {
        $('.file-checkbox').prop('checked', this.checked);
        toggleDeleteButton();
    });

    // When individual file checkboxes are changed
    $(document).on('change', '.file-checkbox', function () {
        const total = $('.file-checkbox').length;
        const checked = $('.file-checkbox:checked').length;

        // Update "Select All" checkbox
        $('#selectAllFiles').prop('checked', total === checked);

        toggleDeleteButton();
    });
    function toggleDeleteButton() {
        const anyChecked = $('.file-checkbox:checked').length > 0;
        if (anyChecked) {
            $('#DeleteFile').parent().removeClass('d-none');
        } else {
            $('#DeleteFile').parent().addClass('d-none');
        }
    }
    $(document).on('change', '#fileUpload', function () {
        const file = $('#fileUpload')[0].files[0];
        $('#fileName').removeClass('d-none').text(file.name);
        $('#fileError').removeClass('d-none').text('');
    })

    $('#uploadBtn').on('click', function () {
        const file = $('#fileUpload')[0].files[0];

        if (!file) {
            $('#fileError').removeClass('d-none').text('Please select a file before uploading.');
            return;
        }

        const validTypes = ['audio/mpeg', 'video/mp4'];
        if (!validTypes.includes(file.type)) {
            $('#fileError').removeClass('d-none').text('Invalid file type. Please select an mp3 or mp4 file.');
            return;
        }

        $('#fileError').addClass('d-none');

        console.log('Ready to upload:', file.name);

        // Calculate duration
        var fileDuration = 0;
        if (file.type === 'audio/mpeg') {
            var audio = new Audio(URL.createObjectURL(file));
            audio.onloadedmetadata = function () {
                fileDuration = audio.duration;
                var formattedTime = formatDuration(fileDuration);

                // Prepare the formData
                var formData = new FormData();
                formData.append('Audio', file);
                formData.append('Duration', formattedTime);

                // Now upload the file
                uploadFile(formData);
            };
        } else if (file.type === 'video/mp4') {
            var video = document.createElement('video');
            video.src = URL.createObjectURL(file);
            video.onloadedmetadata = function () {
                fileDuration = video.duration;
                var formattedTime = formatDuration(fileDuration);

                // Prepare the formData
                var formData = new FormData();
                formData.append('Audio', file);
                formData.append('Duration', formattedTime);

                // Now upload the file
                uploadFile(formData);
            };
        }
    });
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
    function uploadFile(formData) {
        $.ajax({
            url: apiConnection + 'api/GeneralTaskApi/AddAudioFile',
            type: 'POST',
            data: formData,
            contentType: false,
            processData: false,
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response && response.StatusCode == 200) {
                    Swal.fire('Success', response.Message, 'success');
                    $('#fileName').text('');
                    $('#AddAudioFileModel').modal('hide');
                    $('#fileUpload').val('');
                    GetAudioList()
                }
                else {
                    Swal.fire('Failed', response.Message, 'error');
                }
            },
            error: function (error) {
                console.error(error);
                Swal.fire('Failed', error.Message, 'error');
            }
        });
    }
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
                        if ($.fn.DataTable.isDataTable('.mediaFilesTable')) {
                            currentPageIndex = $('.mediaFilesTable').DataTable().page.info().page;
                            $('.mediaFilesTable').DataTable().destroy();
                    }
                        $("#mediaFilesTableBody").empty();
                        for (var i = 0; i < response.Entity.length; i++) {
                            var data = response.Entity[i]
                            var newrow = `
                             <tr>
                    <td><input type="checkbox" class="file-checkbox" data-id="${data.Id}"></td>
                    <td>${data.AudioName}</td>
                    <td>${data.Size}</td>
                    <td><span class="badge bg-light text-dark">${data.Type}</span></td>
                    <td>
                        <button type="button" class="btn btn-sm btn-outline-danger" id="btn-delete" data-id="${data.Id}">
                            <i class="bi bi-trash"></i>
                        </button>
                    </td>
                </tr>
                            `;
                            $("#mediaFilesTableBody").append(newrow);
                        }
                    }
                    else {
                        $("#mediaFilesTableBody").empty();
                        var newrow = `
                        <tr>
                        <td colspan="5">No Record found</td>
                        </tr>
                        `;
                        $("#mediaFilesTableBody").append(newrow);
                    }
                    $('.mediaFilesTable').DataTable({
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
    $(document).on('click', '#btn-delete', function () {
        var ClickedId = $(this).data('id');
        Swal.fire({
            title: 'Are you sure?',
            text: "You won't be able to revert this!",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Yes, delete it!',
            confirmButtonColor: "#d33",
        }).then((result) => {
            if (result.isConfirmed) {
                var formData = new FormData();
                formData.append('id', ClickedId);
                $.ajax({
                    url: apiConnection + 'api/GeneralTaskApi/DeleteAudioFile',
                    type: 'POST',
                    data: formData,
                    contentType: false,
                    processData: false,
                    headers: {
                        "Authorization": "Bearer " + jwtToken
                    },
                    success: function (response) {
                        if (response && response.StatusCode == 200) {
                            Swal.fire(
                                'Deleted',
                                response.Message,
                                'success'
                            );
                            GetAudioList();
                        }
                        else {
                            Swal.fire(
                                'Failed',
                                response.Message,
                                'error'
                            );
                        }

                    },
                    error: function (error) {
                        console.error(error)
                        Swal.fire(
                            'Error!',
                            'Internal Server Error',
                            'error'
                        );
                    }
                });
            }
        });
    });
    $(document).on('click', '#DeleteFile', function () {
        var selectedIds = [];
        $('.file-checkbox:checked').each(function () {
            selectedIds.push($(this).data('id'));
        });
        Swal.fire({
            title: 'Are you sure?',
            text: 'Selected files will be permanently deleted!',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Yes, delete them!',
        }).then((result) => {
            if (result.isConfirmed) {
                var formData = new FormData();
                selectedIds.forEach((id, index) => {
                    formData.append(`id[${index}]`, id);
                });
                $.ajax({
                    url: apiConnection + 'api/GeneralTaskApi/DeleteAudioFile',
                    type: 'POST',
                    data: formData,
                    contentType: false,
                    processData: false,
                    headers: {
                        "Authorization": "Bearer " + jwtToken
                    },
                    success: function (response) {
                        if (response.StatusCode === 200) {
                            Swal.fire('Deleted!', response.Message, 'success');
                            GetAudioList();
                            $('#DeleteFile').addClass('d-none');
                        } else {
                            Swal.fire('Failed', response.Message, 'error');
                        }
                    },
                    error: function (error) {
                        console.error(error);
                        Swal.fire('Error', 'Internal Server Error', 'error');
                    }
                });
            }
        });
    })
});
