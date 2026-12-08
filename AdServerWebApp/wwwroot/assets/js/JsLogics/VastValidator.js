$(document).ready(function () {
    const apiConnection = getAPIConnection();
    const jwtToken = localStorage.getItem('Token');
    let selectedFile = null;

    $('#fileInput').on('change', function () {
        selectedFile = this.files[0];
        $('#filePath').val('');
        $('#errorWrapper').attr('hidden', true);
        $('#xmlvalidatorbutton').addClass('d-none');
        if (selectedFile) {
            $('#uploadfilename').text(selectedFile.name);
            $('#filenameWrapper').removeAttr('hidden');
        } else {
            $('#uploadfilename').text('');
            $('#filenameWrapper').attr('hidden', true);
        }
    });
    $('#uploadBtn').on('click', function () {
        $('#loader').show();

        if (!selectedFile) {
            Swal.fire('Warning', 'Please select a file', 'warning');
            $('#loader').hide();
            return;
        }

        const fileName = selectedFile.name.toLowerCase();
        if (!fileName.endsWith('.xml')) {
            Swal.fire('Warning', 'Please select a valid XML file', 'warning');
            resetFileInput();
            $('#loader').hide();
            return;
        }

        const reader = new FileReader();
        reader.onload = function (e) {
            const content = e.target.result;

            try {
                const parser = new DOMParser();
                const xmlDoc = parser.parseFromString(content, "application/xml");
                const parserError = xmlDoc.getElementsByTagName("parsererror")[0];
                if (parserError) {
                    Swal.fire('Error', 'Malformed XML: ' + parserError.textContent, 'error');
                    resetFileInput();
                    $('#loader').hide();
                    return;
                }
                const vastTag = xmlDoc.getElementsByTagNameNS("*", "VAST")[0];
                const vmapTag = xmlDoc.getElementsByTagNameNS("*", "VMAP")[0];

                if (!vastTag && !vmapTag) {
                    Swal.fire('Error', 'The uploaded file does not contain a VAST or VMAP tag.', 'error');
                    resetFileInput();
                    $('#loader').hide();
                    return;
                }

                const xmlString = new XMLSerializer().serializeToString(xmlDoc);

                $.ajax({
                    url: apiConnection + 'api/VastApi/ValidateXmlFile',
                    method: 'POST',
                    contentType: 'application/json',
                    data: JSON.stringify({ xmlContent: xmlString }),
                    success: function (response) {
                        if (response.StatusCode === 200) {
                            Swal.fire('Success', response.Message, 'success');
                        } else {
                            displayErrors(response.Entity, response.Id); 
                            Swal.fire('Error', response.Message, 'error');
                        }
                    },
                    error: function () {
                        Swal.fire('Error', 'Something went wrong while sending XML to the server.', 'error');
                    },
                    complete: function () {
                        $('#loader').hide();
                    }
                });

            } catch (err) {
                Swal.fire('Error', 'Could not parse XML content.', 'error');
                resetFileInput();
                $('#loader').hide();
            }
        };

        reader.readAsText(selectedFile);
    });

    function resetFileInput() {
        $('#fileInput').val('');
        $('#uploadfilename').text('');
        selectedFile = null;
    }

    function displayErrors(errorList, Id) {
        $('#errorWrapper').removeAttr('hidden');
        const errorContainer = $('#errorList');
        errorContainer.empty();
        $('#vastVersion').text(Id ? `(VAST Version: ${Id})` : '');
        if (Array.isArray(errorList)) {
            errorList.forEach(err => {
                errorContainer.append(`<div class="text-danger">• ${err}</div>`);
            });
        } else {
            errorContainer.append(`<div class="text-danger">${errorList}</div>`);
        }
    }
    //$('#uploadBtn').on('click', function () {
    //    $('#loader').show();

    //    if (!selectedFile) {
    //        Swal.fire('Warning', 'Please select a file', 'warning');
    //        $('#loader').hide();
    //        return;
    //    }

    //    const fileName = selectedFile.name.toLowerCase();
    //    if (!fileName.endsWith('.xml')) {
    //        Swal.fire('Warning', 'Please select a valid XML file', 'warning');
    //        resetFileInput();
    //        $('#loader').hide();
    //        return;
    //    }

    //    // ✅ Read the file content
    //    const reader = new FileReader();
    //    reader.onload = function (e) {
    //        const content = e.target.result;

    //        try {
    //            const parser = new DOMParser();
    //            const xmlDoc = parser.parseFromString(content, "application/xml");

    //            const vastTag = xmlDoc.getElementsByTagName("VAST")[0];
    //            if (!vastTag) {
    //                Swal.fire('Error', 'The uploaded file does not contain a VAST tag.', 'error');
    //                resetFileInput();
    //                $('#loader').hide();
    //                return;
    //            }

    //            // ✅ Valid VAST, now upload
    //            uploadToApi();

    //        } catch (err) {
    //            Swal.fire('Error', 'Could not parse XML content.', 'error');
    //            resetFileInput();
    //            $('#loader').hide();
    //        }
    //    };

    //    reader.readAsText(selectedFile); // 🟡 async - triggers above `onload`
    //});

    function uploadToApi() {
        const formData = new FormData();
        formData.append('file', selectedFile);

        $.ajax({
            url: apiConnection + 'api/VastApi/UploadXmlFile',
            type: 'POST',
            data: formData,
            contentType: false,
            processData: false,
            headers: {
                Authorization: `Bearer ${jwtToken}`
            },
            success: function (response) {
                $('#loader').hide();
                $('#filePath').val(response.Entity.Path);
                $('#xmlvalidatorbutton').removeClass('d-none');
                $('#fileInput').val('');
                selectedFile = null;
                Swal.fire('Success', 'File uploaded successfully.', 'success');
            },
            error: function () {
                Swal.fire('Error', 'Upload failed.', 'error');
                $('#loader').hide();
            }
        });
    }
    $('#xmlvalidatorbutton').on('click', function () {
        const formData = new FormData();
        let filePath = $('#filePath').val();
        formData.append('FilePath', filePath);

        $.ajax({
            url: apiConnection + 'api/VastApi/ValidateXmlFile',
            type: 'POST',
            data: formData,
            contentType: false,
            processData: false,
            headers: {
                Authorization: `Bearer ${jwtToken}`
            },
            success: function (response) {
                $('#loader').hide();
                $('#fileInput').val('');
                selectedFile = null;
                $('#errorWrapper').attr('hidden', true);
                $('#errorList').empty(); 
                if (response.StatusCode === 200) {
                    
                    Swal.fire('Success', 'File validated successfully.', 'success');
                }
                else {
                    if (Array.isArray(response.Entity)) {
                        response.Entity.forEach(function (err) {
                            $('#errorList').append(`<p>• ${err}</p>`);
                        });
                    } else {
                        $('#errorList').append(`<div class="text-danger">• ${response.Entity}</div>`);
                    }

                    $('#errorWrapper').removeAttr('hidden'); // Show error container
                    Swal.fire('Validation Failed', response.Message, 'error');
                }
            },
            error: function () {
                Swal.fire('Error', 'Validation failed.', 'error');
                $('#loader').hide();
            }
        });
    });
    function resetFileInput() {
        $('#fileInput').val('');
        selectedFile = null;
        $('#filenameWrapper').attr('hidden', true);
        $('#uploadfilename').text('');
        $('#xmlvalidatorbutton').addClass('d-none');
        $('#filePath').val('');
    }


})