$(document).ready(function () {
    debugger;
    const apiConnection = getAPIConnection();
    //const logoutConnection = getLogoutLocation();
    const jwtToken = localStorage.getItem('Token');
    let clickedGroupId = '';
    let EditMode = false;
    $('#tblGroupSettingList').DataTable({
        scrollX: true
    });
    GetGroupList();
    function GetGroupList() {
        var url = apiConnection + "api/AdminApi/GetGroupList";
        
        $.ajax({
            url: url,
            type: "GET",
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response && response.StatusCode === 200) {                    
                    if (response.Entity.length > 0) {
                        console.log(response.Entity);
                        // Check if DataTable is already initialized
                        if ($.fn.DataTable.isDataTable('#tblGroupSettingList')) {
                            currentPageIndex = $('#tblGroupSettingList').DataTable().page.info().page;
                            $('#tblGroupSettingList').DataTable().destroy();
                        }
                        $("#tblGroupSettingListBody").empty();
                        for (var i = 0; i < response.Entity.length; i++) {
                            const data = response.Entity[i];
                            
                            var newRow = `<tr data-Id='${data.Id}'>
                                              <td>${i + 1}</td>
                                              <td>${data.Name}</td>
                                              <td>${data.Streams}</td>
                                              <td>${data.Podcasts}</td>
                                              <td>${data.AdManagement}</td>
                                              <td>
                                              <div class="d-flex gap-2 table_section">
                                               <a class="btn btn-outline-secondary btn_icon btn-edit-group" data-groupid="${data.Id}"><i class="bi bi-pencil-square"></i></a>
                                               <a class="btn btn-outline-secondary btn_icon btn-delete-group" data-groupid="${data.Id}"><i class="bi bi-trash"></i></a>
                                          </tr>`;
                            $("#tblGroupSettingListBody").append(newRow);                            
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
    function ClearModal() {
        $('#UserGroupName').val('');
        $('#AllowPodcast').prop('checked', true);
        $('#AllowStream').prop('checked', true);
        $('#AllowInternalAdManagement').prop('checked', true);
    }
    $(document).on('click', '.btn-edit-group', function () {
        EditMode = true;
        clickedGroupId = $(this).data('groupid');
        if (clickedGroupId) {
            $.ajax({

                url: apiConnection + `api/AdminApi/GetGroupDetailsById?GroupId=${clickedGroupId}`,
                type: "POST",
                headers: {
                    "Authorization": "Bearer " + jwtToken
                },
                success: function (response) {
                    if (response && response.StatusCode === 200) {
                        const group = response.Entity;
                        if (group) {
                            $('#UserGroupName').val(group.Name);
                            $('#AllowPodcast').prop('checked', group.AllowPodcast);
                            $('#AllowStream').prop('checked', group.AllowStream);
                            $('#AllowInternalAdManagement').prop('checked', group.AllowInternalAdManagement);
                            $('#CreateUserGroupModalLabel').text('Update Group');
                            $('#btnCreateUserGroup').text('Update Group');

                            $('#CreateUserGroupModal').modal('show');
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
        else {
            Swal.fire('Failed', 'Group id not found.', 'error');
        }
    });
    $(document).on('click', '#AddGroup', function () {
        EditMode = false;
        ClearModal();
        $('#CreateUserGroupModalLabel').text('Create Group');
        $('#btnCreateUserGroup').text('Create Group');

        $('#CreateUserGroupModal').modal('show');
       
    });
    $(document).on('click', '.btn-delete-group', function () {
        Swal.fire({
            title: "Are you sure?",
            text: "You want to delete this group.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#d33",
            confirmButtonText: "Yes, delete it!",
            cancelButtonText: "Cancel"
        }).then((result) => {
            if (result.isConfirmed) {
               let GroupId = $(this).data('groupid');
                $.ajax({
                    url: apiConnection + `api/AdminApi/DeleteGroup?GroupId=${GroupId}`,
                    type: "POST",
                    contentType: false,
                    processData: false,
                    headers: {
                        "Authorization": "Bearer " + jwtToken
                    },
                    success: function (response) {

                        if (response && response.StatusCode === 200) {
                            Swal.fire("Success", response.Message, "success");
                            GetGroupList();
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
    $(document).on('click', '#btnCreateUserGroup', function () {
        const formData = new FormData();

        if (EditMode) {
            formData.append("Id", clickedGroupId);
        }

        formData.append("Name", $('#UserGroupName').val().trim());
        formData.append("AllowPodcast", $('#AllowPodcast').is(':checked'));
        formData.append("AllowStream", $('#AllowStream').is(':checked'));
        formData.append("AllowInternalAdManagement", $('#AllowInternalAdManagement').is(':checked'));

        if (!$('#UserGroupName').val().trim()) {
            Swal.fire("Warning", "Group name is required.", "warning");
            return;
        }

        $.ajax({
            url: apiConnection + "api/AdminApi/AddUpdateGroup",
            type: "POST",
            processData: false,
            contentType: false,
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            data: formData,
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    $('#CreateUserGroupModal').modal('hide');
                    Swal.fire("Success", response.Message, "success");
                    GetGroupList();
                    // Optional: Refresh group list
                } else {
                    Swal.fire("Error", response.Message, "error");
                }
            },
            error: function (error) {
                Swal.fire("Error", "Something went wrong, please try again.", "error");
                console.error(error);
            }
        });
    });


    
});