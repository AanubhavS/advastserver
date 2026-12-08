$(document).ready(function () {
    const apiConnection = getAPIConnection();
    const jwtToken = localStorage.getItem('Token');
    $(document).on('click', '#AddServer', function () {
        $('#serverForm').trigger("reset");
        $('#ServerModal').modal('show');
        $('#btnAddStreamServer').removeClass('d-none');
        $('#btnUpdateStreamServer').addClass('d-none');

    })
    $('#ServerModal').on('hidden.bs.modal', function () {
        $('#btnUpdateStreamServer').removeAttr('data-id');
        $('#serverForm')[0].reset();
        $('#btnAddStreamServer').removeClass('d-none');
        $('#btnUpdateStreamServer').addClass('d-none');
    });
    $('#tblStreamServerList').DataTable({
        scrollX: true
    });

    $(document).on('click', '#btnAddStreamServer', function () {      
        var serverName = $('#serverIp').val().trim();       
        var serverPort = $('#portNumber').val().trim();
        //var audioQuality = $('#audioQuality').val().trim();
        //var serverType = $('#serverType').val();
        //var mountPoint = $('#mountPoint').val().trim();
        //var password = $('#password').val();
        //if (!serverType) {
        //    Swal.fire("Warnimg", "Please select server type", "warning");
        //    return;
        //}
        if (!serverName) {
            Swal.fire("Warning", "Please enter server name", "warning");
            return;
        }
        if (!isStrictValidUrl(serverName)) {
            Swal.fire("Warning", "Please enter a valid URL like http://example.com or https://example.com", "warning");
            return;
        }

        //if (!audioQuality) {
        //    Swal.fire("Warning", "Please enter audio quality", "warning");
        //    return;
        //}
        if (!serverPort) {
            Swal.fire("Warning", "Please enter port number", "warning");
            return;
        }
        //if (!password) {
        //    Swal.fire("Warning", "Please enter password", "warning");
        //    return;
        //}
        var formData = new FormData();
        formData.append('ServerName', serverName);
        formData.append('PortNumber', serverPort);
        //formData.append('AudioQuality', audioQuality);
        //formData.append('ServerType', serverType);
        //formData.append('MountPoint', mountPoint);
        //formData.append('Password', password);
        $.ajax({
            url: apiConnection + 'api/GeneralTaskApi/AddStreamServer',
            type: 'POST',
            data: formData,
            processData: false,
            contentType: false,
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response && response.StatusCode == 200) {
                    $('#ServerModal').modal('hide');
                    GetAllStreamServer();
                    Swal.fire("Success", response.Message, "success");
                } else {
                    Swal.fire("Error", response.Message, "error");
                }
            },
            error: function (error) {
                console.error(error);
                Swal.fire("Error", " Internal Server Error", "error");
            }
        })
    });
    GetAllStreamServer();
    function GetAllStreamServer() {
        $.ajax({
            url: apiConnection + "api/GeneralTaskApi/GetStreamServerList",
            type: 'GET',
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    var serverlist = response.Entity || [];
                    $('#tblStreamServerListBody').empty();

                    if (serverlist.length > 0) {
                        for (var i = 0; i < serverlist.length; i++) {
                            var server = serverlist[i];
                           /* var mountPoint = server.MountPoint ? `/${server.MountPoint}` : '';*/
                            var newRow = `
                            <tr>
                                <td>${i + 1}</td>
                                <td>${server.ServerName}:${server.PortNumber}</td>
                                <td>1/Unlimited</td>
                                <td><span class="badge bg-success">Streaming Active</span></td>
                                <td>
                                    <button class="btn btn-sm btn-outline-secondary btn_icon btn-edit-row" data-id="${server.Id}" data-bs-toggle="tooltip" title="Edit">
                                        <i class="bi bi-pencil-square"></i>
                                    </button>
                                    <button class="btn btn-sm btn-outline-danger btn_icon btn-delete-row" data-id="${server.Id}" data-bs-toggle="tooltip" title="Delete">
                                        <i class="bi bi-trash"></i>
                                    </button>
                                </td>
                            </tr>
                        `;
                            $('#tblStreamServerListBody').append(newRow);
                        }
                    }
                    else {
                        var newRow = `
                            <tr class="text-center">
                               <td colspan="6" > No Data Found</td>
                            </tr>
                        `;
                        $('#tblStreamServerListBody').append(newRow);
                    }
                } else {
                    Swal.fire("Error", response?.Message || "Unknown error", "error");
                }
            },
            error: function (err) {
                console.error(err.Message);
            }
        });
    }
    $(document).on('click', '.btn-delete-row', function () {
        var clickedId = $(this).data('id');
        Swal.fire({
            title: 'Are you sure?',
            text: "You won't be able to revert this!",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#3085d6',
            confirmButtonText: 'Yes, delete it!',
            cancelButtonText: 'Cancel'
        }).then((result) => {
            if (result.isConfirmed) {
                var formData = new FormData();
                formData.append('id', clickedId);

                $.ajax({
                    url: apiConnection + 'api/GeneralTaskApi/DeleteStreamServer',
                    type: 'POST',
                    data: formData,
                    processData: false,
                    contentType: false,
                    headers: {
                        "Authorization": "Bearer " + jwtToken
                    },
                    success: function (response) {
                        if (response && response.StatusCode == 200) {
                            GetAllStreamServer();
                            Swal.fire("Deleted!", response.Message, "success");
                        } else {
                            Swal.fire("Error", response.Message, "error");
                        }
                    },
                    error: function (error) {
                        console.error(error);
                        Swal.fire("Error", "Internal Server Error", "error");
                    }
                });
            }
        });
    });
    $(document).on('click', '.btn-edit-row', function () {
        var clickedId = $(this).data('id');
        var formData = new FormData();
        formData.append('id', clickedId);
        $.ajax({
            url: apiConnection + 'api/GeneralTaskApi/GetStreamServerById',
            type: 'POST',
            data: formData,
            processData: false,
            contentType: false,
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response && response.StatusCode == 200) {
                    var data = response.Entity;
                    $('#ServerModal').modal('show');
                    $('#serverIp').val(data.ServerName);
                    $('#portNumber').val(data.PortNumber);
                    //$('#audioQuality').val(data.AudioQuality);
                    //$('#serverType').val(data.ServerType);
                    //$('#mountPoint').val(data.MountPoint ?? "");
                    //$('#password').val(data.Password);
                    $('#btnAddStreamServer').addClass('d-none');
                    $('#btnUpdateStreamServer')
                        .removeClass('d-none')
                        .attr('data-id', clickedId);
                } else {
                    Swal.fire("Error", response.Message, "error");
                }
            },
            error: function (error) {
                console.error(error);
                Swal.fire("Error", "Internal Server Error", "error");
            }
        });
    });

    $(document).on('click', '#btnUpdateStreamServer', function () {

        var clickedId = $(this).data('id');

        var serverName = $('#serverIp').val().trim();

        var serverPort = $('#portNumber').val().trim();

        //var serverType = $('#serverType').val();

        //var audioQuality = $('#audioQuality').val().trim();

        //var mountPoint = $('#mountPoint').val().trim();

        //var password = $('#password').val();

        if (!serverName) {

            Swal.fire("Warning", "Please enter server name", "warning");

            return;

        }

        if (!isStrictValidUrl(serverName)) {

            Swal.fire("Warning", "Please enter a valid URL like http://example.com or https://example.com", "warning");

            return;

        }

        if (!serverPort) {

            Swal.fire("Warning", "Please enter port number", "warning");

            return;

        }

        //if (!audioQuality) {

        //    Swal.fire("Warning", "Please enter audio quality", "warning");

        //    return;

        //}

        //if (!serverType) {

        //    Swal.fire("Warning", "Please select server type", "warning");

        //    return;

        //}

        //if (!password) {

        //    Swal.fire("Warning", "Please enter password", "warning");

        //    return;

        //}

        var formData = new FormData();

        formData.append('Id', clickedId);

        formData.append('ServerName', serverName);

        formData.append('PortNumber', serverPort);

        //formData.append('AudioQuality', audioQuality);

        //formData.append('ServerType', serverType);

        //formData.append('MountPoint', mountPoint);

        //formData.append('Password', password);

        $.ajax({

            url: apiConnection + 'api/GeneralTaskApi/UpdateStreamServer',

            type: 'POST',

            data: formData,

            processData: false,

            contentType: false,

            headers: {

                "Authorization": "Bearer " + jwtToken

            },

            success: function (response) {

                if (response && response.StatusCode == 200) {

                    $('#ServerModal').modal('hide');

                    GetAllStreamServer();

                    Swal.fire("Success", response.Message, "success");

                } else {

                    Swal.fire("Error", response.Message, "error");

                }

            },

            error: function (error) {

                console.error(error);

                Swal.fire("Error", " Internal Server Error", "error");

            }

        })

    });

    function isStrictValidUrl(input) {
        const urlPattern = /^(https?:\/\/)([^:/\s]+)(\/\S*)?$/i; // No :port

        try {
            const url = new URL(input);

            const isHttp = url.protocol === "http:" || url.protocol === "https:";
            const hasHostname = !!url.hostname;

            // Check hostname: must be domain with dot, IP, or localhost
            const isIP = /^\d{1,3}(\.\d{1,3}){3}$/.test(url.hostname);
            const isLocalhost = url.hostname === "localhost";
            const hasDot = url.hostname.includes(".");
            const hostnameValid = isIP || isLocalhost || hasDot;

            // Reject if a port is specified (no custom :1234 allowed)
            const hasPort = url.port !== "";

            return isHttp && hasHostname && hostnameValid && !hasPort && urlPattern.test(input);
        } catch (e) {
            return false;
        }
    }

});