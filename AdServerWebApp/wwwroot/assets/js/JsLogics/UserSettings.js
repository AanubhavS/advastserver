$(document).ready(function () {
    debugger;
    const apiConnection = getAPIConnection();
    const mobileConnection = getMobileAPIConnection();
    //const logoutConnection = getLogoutLocation();
    const jwtToken = localStorage.getItem('Token');
    let currentPageIndex = 0;
    const urlParams = new URLSearchParams(window.location.search);
    let clickedUserId = '';
    let urlUserType = urlParams.get('type');
    var selectedStationIds = [];
    const constLoginFrom = localStorage.getItem('LoginFrom');
    $('#tblUserSettingList').DataTable({
        scrollX: true
    });
    GetUserList();
   // setTimeout(GetMobileUserList, 1000);
    function GetUserList() {
        var url = apiConnection + "api/GeneralTaskApi/GetUserSettingsList";
        
        $.ajax({
            url: url,
            type: "GET",
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response && response.StatusCode === 200) {                    
                    if (response.Entity.length > 0) {
                        // Check if DataTable is already initialized
                        if ($.fn.DataTable.isDataTable('#tblUserSettingList')) {
                            currentPageIndex = $('#tblUserSettingList').DataTable().page.info().page;
                            $('#tblUserSettingList').DataTable().destroy();
                        }
                        $("#tblUserSettingListBody").empty();
                        for (var i = 0; i < response.Entity.length; i++) {
                            const data = response.Entity[i];
                            let editBtn;
                            let deleteBtn;
                            if (constLoginFrom=="Admin") {
                                editBtn = `<a class="btn btn-outline-secondary btn_icon btn-edit-user" data-userid="${data.Id}"><i class="bi bi-pencil-square"></i></a>`;
                                deleteBtn = `<a class="btn btn-outline-secondary btn_icon btn-delete-user" data-userid="${data.Id}"><i class="bi bi-trash"></i></a>`;
                            }
                            else{
                                if (data.Role == "Group Admin" || data.Role == "Station Admin") {
                                    editBtn = `<a class="btn btn-outline-secondary btn_icon btn-edit-user disabled" data-userid="${data.Id}"><i class="bi bi-pencil-square"></i></a>`;
                                    deleteBtn = `<a class="btn btn-outline-secondary btn_icon btn-delete-user disabled" data-userid="${data.Id}"><i class="bi bi-trash"></i></a>`;
                                } else {
                                    editBtn = `<a class="btn btn-outline-secondary btn_icon btn-edit-user" data-userid="${data.Id}"><i class="bi bi-pencil-square"></i></a>`;
                                    deleteBtn = `<a class="btn btn-outline-secondary btn_icon btn-delete-user" data-userid="${data.Id}"><i class="bi bi-trash"></i></a>`;
                                }
                            }
                            var newRow = `<tr data-Id='${data.Id}'>
                                              <td>${i + 1}</td>
                                              <td>${data.UserName}</td>
                                              <td>${data.Role}</td>
                                              <td><span class="text-break">${data.Email}</span></td>
                                              <td>${data.PhoneNumber}</td>
                                              <td>
                                              <div class="d-flex gap-2 table_section">
                                             ${editBtn}
                                             ${deleteBtn}                                              
                                               <!--  <button type="button" class="btn btn-outline-primary btn-assign-station text-nowrap btn-sm px-2 py-1 " data-userid="${data.Id}">Assign Station</button> -->
                                          </tr>`;
                            $("#tblUserSettingListBody").append(newRow);                            
                        }                        
                        $('#tblUserSettingList').DataTable({
                            scrollX: true
                        }).page(currentPageIndex).draw(false);
                    }
                } else {
                    Swal.fire("Error", response.Message, "error")
                }
            },
            error: function (error) {
                if (error?.responseJSON?.StatusCode === 500) {
                    console.error(error.responseJSON.Message)
                    Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
                } else {
                  //  location.href = logoutConnection;
                }
            }
        });
    }

    function GetMobileUserList() {
        var url = mobileConnection + "api/OpenAccess/GetAllUsersWeb";

        $.ajax({
            url: url,
            type: "GET",
            processData: false,
            contentType: false,
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    if (response.Entity.length > 0) {
                        console.log(response);

                        // Destroy existing DataTable if initialized
                        if ($.fn.DataTable.isDataTable('#tblUserSettingList')) {
                            currentPageIndex = $('#tblUserSettingList').DataTable().page.info().page;
                            $('#tblUserSettingList').DataTable().destroy();
                        }

                        // Do not clear tbody; we're appending to existing rows
                        var existingRows = $('#tblUserSettingListBody tr').length;

                        for (var i = 0; i < response.Entity.length; i++) {
                            const data = response.Entity[i];
                            var index = existingRows + i + 1;

                            var newRow = `<tr data-Id='${data.ID}' data-ismobileuser="true">
                                        <td>${index}</td>
                                        <td>${data.FirstName}</td>
                                        <td>User (Mobile)</td>
                                        <td><span class="text-break">${data.UserEmail}</span></td>
                                        <td>${data.PhoneNumber}</td>
                                        <td>
                                            <div class="d-flex gap-2 table_section">
                                                <a class="btn btn-outline-secondary btn_icon btn-edit-user" data-userid="${data.ID}"><i class="bi bi-pencil-square"></i></a>
                                                <a class="btn btn-outline-secondary btn_icon btn-delete-user" data-userid="${data.ID}"><i class="bi bi-trash"></i></a>
                                                <button type="button" class="btn btn-outline-primary btn-assign-station text-nowrap btn-sm px-2 py-1" data-userid="${data.ID}">Assign Station</button>
                                            </div>
                                        </td>
                                      </tr>`;
                            $("#tblUserSettingListBody").append(newRow);
                        }

                        // Reinitialize DataTable
                        $('#tblUserSettingList').DataTable({
                            scrollX: true
                        }).page(currentPageIndex).draw(false);
                    }
                } else {
                    Swal.fire("Error", response.Message, "error");
                }
            },
            error: function (error) {
                if (error?.responseJSON?.StatusCode === 500) {
                    console.error(error.responseJSON.Message);
                    Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
                } else {
                    location.href = logoutConnection;
                }
            }
        });
    }


    $(document).on('click', '.btn-edit-user', function () {
        clickedUserId = $(this).data('userid');
        localStorage.setItem('editUserId', clickedUserId);
        window.location.href = "/Home/EditUser";
    });

    $(document).on('click', '.btn-delete-user', function () {
        Swal.fire({
            title: "Are you sure?",
            text: "You want to delete the user.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#d33",
            confirmButtonText: "Yes, delete it!",
            cancelButtonText: "Cancel"
        }).then((result) => {
            if (result.isConfirmed) {
               let UserId = $(this).data('userid');
                $.ajax({
                    url: apiConnection + `api/AdminApi/RemoveUser?UserId=${UserId}`,
                    type: "POST",
                    contentType: false,
                    processData: false,
                    headers: {
                        "Authorization": "Bearer " + jwtToken
                    },
                    success: function (response) {

                        if (response && response.StatusCode === 200) {
                            Swal.fire("Success", response.Message, "success");
                            GetUserList();
                        }
                        else {
                            Swal.fire('Failed', response.Message, 'error');
                        }
                    },
                    error: function (error) {
                        if (error?.responseJSON?.StatusCode === 500) {
                            Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
                            // Handle error appropriately
                        } else {
                            Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
                            // location.href = logoutConnection;
                        }
                    }
                });
            }
        });
    });


    var selectedStationIds = [];

    $(document).on('click', '.btn-assign-station', function () {
        var clickedUser = $(this).data('userid');
        var url = mobileConnection + "api/OpenAccess/GetChannelAssignedExternal?UserId=" + clickedUser;

        $.ajax({
            url: url,
            type: "GET",
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    var stationBody = $("#tblStationListBody");
                    stationBody.empty();
                    selectedStationIds = []; // Reset for new user

                    response.Entity.forEach((data, index) => {
                        if (data.IsAssigned && !selectedStationIds.includes(data.ID)) {
                            selectedStationIds.push(data.ID);
                        }

                        var row = `<tr>
                        <td>${index + 1}</td>
                        <td><span class="text-break">${data.ChannelName}</span></td>
                        <td><input type="checkbox" class="station-checkbox" data-stationid="${data.ID}" /></td>
                    </tr>`;
                        stationBody.append(row);
                    });

                    // Destroy and reinitialize DataTable
                    if ($.fn.DataTable.isDataTable('#tblStationList')) {
                        $('#tblStationList').DataTable().destroy();
                    }

                    let table = $('#tblStationList').DataTable({
                        paging: true,
                        searching: true,
                        ordering: true,
                        responsive: true,
                        drawCallback: function () {
                            // Restore checkbox states
                            $('.station-checkbox').each(function () {
                                const stationId = $(this).data('stationid');
                                $(this).prop("checked", selectedStationIds.includes(stationId));
                            });

                            // Set Select All checkbox state
                            const allCheckboxes = $('.station-checkbox').length;
                            const checkedCount = $('.station-checkbox:checked').length;
                            $('#selectAllStations').prop('checked', allCheckboxes > 0 && allCheckboxes === checkedCount);
                        }
                    });

                    // Add select all header if not already added
                    if ($("#tblStationList thead tr th input#selectAllStations").length === 0) {
                        $("#tblStationList thead tr th:last-child").html('<input type="checkbox" id="selectAllStations"/>');
                    }

                    $('.btn-save').attr('data-userid', clickedUser);
                    $('.modal').modal('show');
                } else {
                    $("#tblStationListBody").html('<tr><td colspan="3">No data found</td></tr>');
                }
            }
        });
    });

    // Checkbox change tracking
    $(document).on("change", ".station-checkbox", function () {
        const stationId = $(this).data("stationid");
        if ($(this).is(":checked")) {
            if (!selectedStationIds.includes(stationId)) {
                selectedStationIds.push(stationId);
            }
        } else {
            selectedStationIds = selectedStationIds.filter(id => id !== stationId);
        }

        // Update Select All checkbox state
        const allCheckboxes = $('.station-checkbox').length;
        const checkedCount = $('.station-checkbox:checked').length;
        $('#selectAllStations').prop('checked', allCheckboxes > 0 && allCheckboxes === checkedCount);
    });

    // Select all functionality (all pages)
    $(document).on("change", "#selectAllStations", function () {
        var isChecked = $(this).is(":checked");

        // Select all rows in DataTable (even across pages)
        var table = $('#tblStationList').DataTable();
        table.rows().every(function () {
            var $checkbox = $(this.node()).find('.station-checkbox');
            const stationId = $checkbox.data("stationid");

            $checkbox.prop("checked", isChecked);
            if (isChecked) {
                if (!selectedStationIds.includes(stationId)) {
                    selectedStationIds.push(stationId);
                }
            } else {
                selectedStationIds = selectedStationIds.filter(id => id !== stationId);
            }
        });
    });

//    $(document).on('click', '.btn-assign-station', function () {
        
//       var clickedUser = $(this).data('userid');
//        var url = mobileConnection + "api/OpenAccess/GetChannelAssignedExternal?UserId=" + clickedUser 
//        $.ajax({
//            url: url,
//            type: "GET",
//            headers: {
//                "Authorization": "Bearer " + jwtToken
//            },
//            success: function (response) {
//                var stationBody = $("#tblStationListBody");
//                stationBody.empty();
                
//                if (response && response.StatusCode === 200) {
//                    if (response.Entity.length > 0) {
//                        var count = 1;
//                        for (var i = 0; i < response.Entity.length; i++) {

//                            var data = response.Entity[i];
                            
//                                var newRow = `<tr data-Id='${data.ID}'>
//                                            <td>${count}</td>
//                                            <td><span class="text-break">${data.ChannelName}</span></td>
//                                            <td><input type="checkbox" class="form-check-input" checked="${data.IsAssigned}" data-stationid="${data.ID}"/></td></tr>`;
//                                $("#tblStationListBody").append(newRow);
//                                count++;
                            


//                        }
//                    } else {
//                        $("#tblStationListBody").append('<tr colspan="3">No data found</tr>');;
                        
//                    }
//                }
//                else {
//                    $("#tblStationListBody").append('<tr colspan="3">No data found</tr>');
//                }
//            },
//            error: function (error) {
//                if (error?.responseJSON?.StatusCode === 500) {
//                    console.error(error.responseJSON.Message)
//                    $("#tblStationListBody").append('<tr colspan="3">No data found</tr>');
//                } else {
//                    $("#tblStationListBody").append('<tr colspan="3">No data found</tr>');
////                    location.href = logoutConnection;
//                }
//            }
//        });
//        $('.btn-save').attr('data-userid', clickedUser);
//        $('.modal').modal('show');
//    });
    $(document).on('click', '.close-btn', function () {
        $('.modal').find('input[type="checkbox"]').prop('checked', false);
    });
    $(document).on('click', '.btn-save', function () {
        var userId = $(this).data('userid');
        var ChannelId = [];
        if (!userId) {
            Swal.fire("Error", "Invalid User ID", "error");
            return;
        }

        if (selectedStationIds.length === 0) {
            Swal.fire("Warning", "Please select at least one station.", "warning");
            return;
        }

        var formData = new FormData();
        formData.append('ExternalUserId', userId);
        selectedStationIds.forEach((id, index) => {
            formData.append(`ChannelId[${index}]`, id);  
        });
        
        $.ajax({
            url: mobileConnection + "api/OpenAccess/MapExternalUserToChannel", // <-- update to actual API
            type: "POST",
            data: formData,
            contentType: false,
            processData: false,
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    $('.modal').modal('hide');
                    Swal.fire("Success", response.Message, "success");
                    selectedStationIds = []; // reset after saving
                } else {
                    Swal.fire("Error", response.Message, "error");
                }
            },
            error: function (error) {
                console.error(error?.responseJSON?.Message || error);
                Swal.fire("Error", "Internal Server Error", "error");
            }
        });
    });

    
    //$(document).on('click', '#btnChangePassword', function () {
    //    var newPass = $('#NewPass').val();
    //    var confirmPass = $('#ConfirmPass').val();
    //    var passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

    //    // Check if the password contains spaces
    //    if (/\s/.test(newPass)) {
    //        Swal.fire('Warning', 'Password should not contain spaces!', 'warning');
    //        return false;
    //    }

    //    // Check if password meets criteria
    //    if (!passwordRegex.test(newPass)) {
    //        Swal.fire('Warning', 'Password must be at least 8 characters long and include at least 1 uppercase, 1 lowercase, 1 number and 1 special character.', 'warning');
    //        return false;
    //    }

    //    // Check if passwords match
    //    if (newPass !== confirmPass) {
    //        Swal.fire('Warning', 'Passwords do not match!', 'warning');
    //        return false;
    //    }
    //    var formData = new FormData();
    //    formData.append('UserId', clickedUserId);
    //    formData.append('Password', newPass);
    //    $.ajax({
    //        url: apiConnection + "api/Setting/ChangeUserPasswordByAdmin",
    //        type: "POST",
    //        data: formData,
    //        contentType: false,
    //        processData: false,
    //        headers: {
    //            "Authorization": "Bearer " + jwtToken
    //        },
    //        success: function (response) {
    //            if (response && response.StatusCode === 200) {
    //                $('#ChangePassModel').modal('hide');
    //                Swal.fire("Success", response.Message, "success");
    //            } else {
    //                Swal.fire("Error", response.Message, "error");
    //            }
    //        },
    //        error: function (error) {
    //            if (error?.responseJSON?.StatusCode === 500) {
    //                console.error(error.responseJSON.Message)
    //                Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
    //            } else {
    //                location.href = logoutConnection;
    //            }
    //        }
    //    });
    //});

    $(document).on('click', '.btn-edit-user.disabled', function (e) {
        e.preventDefault(); 
    });

});