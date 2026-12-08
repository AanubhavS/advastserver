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
    GetLevelList();
    function GetLevelList() {
        var url = apiConnection + `api/GeneralTaskApi/GetRoles`;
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
                        if ($.fn.DataTable.isDataTable('#tblLevelSettingList')) {
                            currentPageIndex = $('#tblLevelSettingList').DataTable().page.info().page;
                            $('#tblLevelSettingList').DataTable().destroy();
                        }
                        $("#tblLevelSettingListBody").empty();
                        for (var i = 0; i < response.Entity.length; i++) {
                            const data = response.Entity[i];

                            let deleteButton = '';
                            if (!data.IsProtected) {
                                deleteButton = `<a class="btn btn-outline-danger btn-sm btn_icon btn-delete-group" data-groupid="${data.Id}">
                            <i class="bi bi-trash"></i>
                        </a>`;
                            }
                            var newRow = `<tr data-Id='${data.Id}'>
                      <td>${i + 1}</td>
                      <td>${data.Name}</td>
                      <td>
                          <div class="d-flex gap-2 table_section">
                              <a class="btn btn-outline-secondary btn-sm btn_icon btn-edit-group" data-groupid="${data.Id}">
                                  <i class="bi bi-pencil-square"></i>
                              </a>
                              ${deleteButton}
                          </div>
                      </td>
                  </tr>`;

                            $("#tblLevelSettingListBody").append(newRow);
                        }

                        $('#tblLevelSettingList').DataTable({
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
    }
    $(document).on('click', '.btn-edit-group', function () {
        EditMode = true;
        clickedGroupId = $(this).data('groupid');
        if (clickedGroupId) {
            $.ajax({

                url: apiConnection + `api/AdminApi/GetLevelDetailsById?RoleId=${clickedGroupId}`,
                type: "POST",
                headers: {
                    "Authorization": "Bearer " + jwtToken
                },
                success: function (response) {
                    if (response && response.StatusCode === 200) {
                        const group = response.Entity;
                        if (group) {
                            $('#UserGroupName').val(group.Name);
                            $('#CreateUserGroupModalLabel').text('Update Level');
                            $('#btnCreateUserGroup').text('Update Level');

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
        $('#CreateUserGroupModalLabel').text('Create Level');
        $('#btnCreateUserGroup').text('Create Level');

        $('#CreateUserGroupModal').modal('show');

    });
    $(document).on('click', '.btn-delete-group', function () {
        Swal.fire({
            title: "Are you sure?",
            text: "You want to delete the level.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "#d33",
            confirmButtonText: "Yes, delete it!",
            cancelButtonText: "Cancel"
        }).then((result) => {
            if (result.isConfirmed) {
                let GroupId = $(this).data('groupid');
                $.ajax({
                    url: apiConnection + `api/AdminApi/DeleteLevel?LevelId=${GroupId}&IsForce=${false}`,
                    type: "POST",
                    contentType: false,
                    processData: false,
                    headers: {
                        "Authorization": "Bearer " + jwtToken
                    },
                    success: function (response) {
                        if (response && response.StatusCode === 200) {
                            Swal.fire("Success", response.Message, "success");
                            GetLevelList();
                        }
                        else if (response.StatusCode === 201) {
                            Swal.fire({
                                title: "Are you sure?",
                                text: response.Message,
                                icon: "warning",
                                showCancelButton: true,
                                confirmButtonColor: "#d33",
                                confirmButtonText: "Yes, delete it!",
                                cancelButtonText: "Cancel"
                            }).then((confirmDelete) => {
                                if (confirmDelete.isConfirmed) {
                                    $.ajax({
                                        url: apiConnection + `api/AdminApi/DeleteLevel?LevelId=${GroupId}&IsForce=${true}`,
                                        type: "POST",
                                        headers: {
                                            "Authorization": "Bearer " + jwtToken
                                        },
                                        success: function (softResponse) {
                                            if (softResponse.StatusCode === 200) {
                                                Swal.fire("Deleted", softResponse.Message, "success");
                                                GetLevelList();
                                            } else {
                                                Swal.fire("Error", softResponse.Message, "error");
                                            }
                                        },
                                        error: function () {
                                            Swal.fire("Error", "Something went wrong.", "error");
                                        }
                                    });
                                }
                            });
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

        if (!$('#UserGroupName').val().trim()) {
            Swal.fire("Warning", "Level name is required.", "warning");
            return;
        }

        $.ajax({
            url: apiConnection + "api/AdminApi/AddUpdateLevel",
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
                    GetLevelList();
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