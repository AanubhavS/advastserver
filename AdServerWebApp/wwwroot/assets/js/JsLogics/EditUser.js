$(document).ready(function () {
    debugger;
    const apiConnection = getAPIConnection();
    const mobileConnection = getMobileAPIConnection();
    //const logoutConnection = getLogoutLocation();
    const jwtToken = localStorage.getItem('Token');
    const editUserId = localStorage.getItem('editUserId');
    const constLoginFrom = localStorage.getItem('LoginFrom');
    const UserId = localStorage.getItem('UserId');
    let selectedStationId = [];
    let roleName ='';
    let allowMultiple=false;
    let selectedStationIds=[]
    //GetRoles()
    GetUserDetails();
    let Flag = 0;
    if (constLoginFrom == "Admin") {
        Flag = 1;
    }
    if (constLoginFrom == 'Station Admin' || constLoginFrom == 'Group Admin') {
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
                        selectedStationId.push(id);
                    }
                }
            },
            error: function (error) {
                console.error(error.Message);
            }
        })
    }
    $('#ddlRoles').on('change', function () {
        const selectedRoleId = $(this).val();
        const selectedRoleText = $("#ddlRoles option:selected").text().trim().toLowerCase();
        const allowMultiple = selectedRoleText === "group admin";

        // Reset station list with updated multiple selection logic
        GetStations(selectedRoleId, [], allowMultiple);
    });
    $('#firstName, #lastName').on('keypress paste', function (event) {
        var isKeyPress = event.type === 'keypress';
        var inputData = isKeyPress ? String.fromCharCode(event.which) : event.originalEvent.clipboardData.getData('Text');

        if (!/^[A-Za-z]*$/.test(inputData)) {
            event.preventDefault();
        }
    });
    $('#UserName').on('keypress paste', function (event) {
        var isKeyPress = event.type === 'keypress';
        var inputData = isKeyPress
            ? String.fromCharCode(event.which) // For keypress
            : event.originalEvent.clipboardData.getData('text'); // For paste

        // Prevent spaces
        if (inputData.includes(' ')) {
            event.preventDefault();
        }
    });
    $('#PhoneNumber').on('keypress', function (e) {
        var charCode = e.which ? e.which : e.keyCode;
        if ((charCode < 48 || charCode > 57) && charCode !== 43 || (charCode === 43 && this.value.length > 0)) {
            e.preventDefault();
        }
    });
    $('#PhoneNumber').on('paste', function (e) {
        var pasteData = (e.originalEvent || e).clipboardData.getData('text');
        if (!/^\+?\d*$/.test(pasteData)) {
            e.preventDefault();
        }
    });
    function GetGroup(selectedRoleId = null) {
        $.ajax({
            url: apiConnection + `api/AdminApi/GetGroupList`,
            type: "GET",
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                var roles = $("#ddlGroups");
                if (response && response.StatusCode === 200) {
                    roles.append($(`<option selected value="00000000-0000-0000-0000-000000000000"></option>`).text("Select Groups"));
                    if (Array.isArray(response.Entity) && response.Entity.length > 0) {
                        response.Entity.forEach(function (role) {
                            const selected = role.Id === selectedRoleId ? "selected" : "";
                            roles.append(`<option value="${role.Id}" ${selected}>${role.Name}</option>`);
                        });
                        new Choices('#ddlGroups');
                    } else {
                        roles.append($("<option></option>").text("No roles available"));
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
                    // location.href = logoutConnection;
                }
            }
        });
    }
    function GetRoles(selectedRoleId = null, callback = null) {
        var roles = $("#ddlRoles");
        roles.empty(); // Clear existing options

        $.ajax({
            url: apiConnection + `api/GeneralTaskApi/GetRoles?flag=` + Flag,
            type: "GET",
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    roles.append(`<option disabled value="">Select role</option>`);
                    response.Entity.forEach(function (role) {
                        const selected = role.Id === selectedRoleId ? "selected" : "";
                        roles.append(`<option value="${role.Id}" ${selected}>${role.Name}</option>`);
                    });

                    new Choices('#ddlRoles');
                    if (typeof callback === "function") {
                        callback();
                    }

                } else {
                    roles.append(`<option disabled>No roles available</option>`);
                }
            },
            error: function (error) {
                console.error("GetRoles error:", error);
            }
        });
    }
    $(document).on('click', '#ChangePassword', function (e) {
        e.preventDefault();
        $('#NewPass').val('');
        $('#ConfirmPass').val('');
        if (!editUserId) {
            swal.fire('Warning', 'UserId not found', 'warning');
            return false;
        }
        $('#CreateUserGroupModal').modal('show');
    });

    function GetUserDetails() {
        $.ajax({
            url: apiConnection + "api/AdminApi/GetUserDetailsById?UserId=" + editUserId,
            type: "POST",
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    const user = response.Entity;

                    $("#firstName").val(user.FirstName);
                    $("#lastName").val(user.LastName);
                    $("#Email").val(user.Email);
                    $("#UserName").val(user.UserName);
                    $("#PhoneNumber").val(user.PhoneNumber);
                    $("#Address").val(user.Address);
                    $("#City").val(user.City);
                    $("#State").val(user.State);
                    $("#Country").val(user.Country);
                    $("#ZipCode").val(user.ZipCode);

                    //GetRoles(user.RoleId);
                    GetGroup(user.GroupId);

                    //const selectedStationIds = user.StationIds || [];

                    //// 👇 Send selected station IDs to GetStations()
                    //GetStations(user.RoleId, selectedStationIds);
                    GetRoles(user.RoleId, function () {
                        roleName = $("#ddlRoles option:selected").text().trim().toLowerCase();
                        allowMultiple = roleName === "group admin";
                        selectedStationIds = user.StationIds || [];
                        roleId = user.RoleId;
                        GetStations(roleId, selectedStationIds, allowMultiple);
                    });  


                } else {
                    Swal.fire("Error", response.Message, "error");
                }
            },
            error: function (error) {
                if (error?.responseJSON?.StatusCode === 500) {
                    console.error(error.responseJSON.Message)
                    Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
                } else {
                    //location.href = logoutConnection;
                }
            }
        });
    }

    function GetStations(roleId, selectedStationIds = [], allowMultiple = false) {
        var selectedIds = Array.isArray(selectedStationId) ? selectedStationId : [selectedStationId];
        $.ajax({
            url: mobileConnection + "api/OpenAccess/GetSelectedChannelWeb",
            type: "POST",
            contentType: "application/json",
            data: JSON.stringify(selectedIds),
            success: function (response) {
                const $stationSelect = $("#StationList");
                $stationSelect.empty();
                const $selectedTags = $('#SelectedStationTags');
                // Destroy old Choices instance
                if (window.stationChoices) {
                    window.stationChoices.destroy();
                    window.stationChoices = null;
                    $stationSelect.removeAttr("data-choice");
                    $stationSelect.removeAttr("class");
                }

                if (allowMultiple) {
                    $stationSelect.attr("multiple", "multiple");
                } else {
                    $stationSelect.removeAttr("multiple");
                }
             
                $stationSelect.append(`<option value="">Select Station</option>`);

                if (response?.StatusCode === 200 && Array.isArray(response.Details)) {
                    response.Details.forEach(station => {
                        const selected = selectedStationIds.includes(station.ID)
                            ? 'selected'
                            : '';
                        $stationSelect.append(
                            `<option value="${station.ID}" ${selected}>${station.ChannelName}</option>`
                        );
                       
                    });

                    window.stationChoices = new Choices("#StationList", {
                        removeItemButton: allowMultiple,
                        shouldSort: false,
                        placeholder: true,
                        searchEnabled: true,
                        searchPlaceholderValue: 'Search stations...',
                        itemSelectText: '',
                    });
                    console.log("Stations bound. Role:", roleId, "Multiple:", allowMultiple);
                    if (allowMultiple) {
                        const selectedOptions = $stationSelect.val() || $(this).val();
                        $selectedTags.empty();
                            if (selectedOptions && selectedOptions.length > 0) {
                                selectedOptions.forEach(function (val) {
                                    const text = $stationSelect.find(`option[value="${val}"]`).text();
                                    const tag = $(`<div class="selected-tag" data-id="${val}">${text}<span class="remove-tag">×</span></div>`);

                                    tag.find('.remove-tag').on('click', function () {
                                        stationChoices.removeActiveItemsByValue(val);
                                        tag.remove();
                                    });

                                    $selectedTags.append(tag);
                                });
                            
                                $selectedTags.show();
                                $stationSelect.off('change').on('change', function () {
                                    const selectedOptions = $(this).val();
                                    $selectedTags.empty();

                                    if (selectedOptions && selectedOptions.length > 0) {
                                        selectedOptions.forEach(function (val) {
                                            const text = $stationSelect.find(`option[value="${val}"]`).text();
                                            const tag = $(`<div class="selected-tag" data-id="${val}">${text}<span class="remove-tag">×</span></div>`);

                                            tag.find('.remove-tag').on('click', function () {
                                                stationChoices.removeActiveItemsByValue(val);
                                                tag.remove();
                                            });

                                            $selectedTags.append(tag);
                                        });
                                    } else {
                                        $selectedTags.hide();
                                    }
                                });
                        } else {
                            $selectedTags.hide();
                        }
                    } else {
                        $selectedTags.hide();
                    }

                }
                
            },
            error: function (error) {
                console.error("Failed to load stations", error);
            }
        });
    }


    $("#frmCreateUser").submit(function (e) {
        e.preventDefault();
        var Id = editUserId;
        var FirstName = $("#firstName").val().trim();
        var LastName = $("#lastName").val().trim();
        var UserName = $("#UserName").val().trim();
        var Email = $("#Email").val().trim();
        var PhoneNumber = $("#PhoneNumber").val().trim();
        var UserRole = $('#ddlRoles option:selected').text().trim();
        var RoleId = $('#ddlRoles').val();
        var Address = $("#Address").val().trim();
        var City = $("#City").val().trim();
        var State = $("#State").val().trim();
        var ZipCode = $("#ZipCode").val().trim();

        if (!FirstName || !LastName || !UserName || !Email || !PhoneNumber) {
            Swal.fire("Warning", "All fields are required.", "warning")
            return;
        }
        if (!RoleId) {
            Swal.fire("Warning", "Role not found.", "warning")
            return;
        }

        if (UserName.includes(" ")) {
            Swal.fire("Warning", "Username cannot contain spaces.", "warning");
            return;
        }
        if (City !== "" && City.length > 20) {
            Swal.fire("Warning", "City can not more than 20 charracters.", "warning");
            return;
        }
        if (State !== "" && State.length > 20) {
            Swal.fire("Warning", "State can not more than 20 charracters.", "warning");
            return;
        }
        if (ZipCode !== "" && ZipCode.length > 10) {
            Swal.fire("Warning", "Zip Code can not more than 10 charracters.", "warning");
            return;
        }
        var UserGroup = $('#ddlGroups').val();
        var formData = new FormData();
        formData.append('Id', Id);
        formData.append('FirstName', FirstName);
        formData.append('LastName', LastName);
        formData.append('UserName', UserName);
        formData.append('UserRole', RoleId);
        formData.append('EmailAddress', Email);
        formData.append('PhoneNumber', PhoneNumber);
        formData.append('Address', Address);
        formData.append('City', City);
        formData.append('State', State);
        formData.append('ZipCode', ZipCode);
        formData.append('UserGroup', UserGroup);
        const StationList = stationChoices ? stationChoices.getValue(true) : [];

        if (UserRole.toLowerCase() !== "admin") {
            if (!StationList || StationList.length === 0) {
                Swal.fire("Warning", "Please select at least one station.", "warning");
                return;
            }
        }

        // Append stations correctly (single or multiple)
        if (Array.isArray(StationList)) {
            StationList.forEach(id => {
                if (id) formData.append('StationIds', id); // ✅ CORRECT
            });
        } else if (StationList) {
            formData.append('StationIds', StationList); // ✅ CORRECT
        }

        $.ajax({
            url: apiConnection + "api/AdminApi/EditUser",
            type: "POST",
            data: formData,
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            contentType: false,
            processData: false,
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    Swal.fire({
                        icon: "success",
                        title: "Success",
                        text: response.Message,
                        confirmButtonText: "OK"
                    }).then((result) => {
                        if (result.isConfirmed) {
                            location.reload(); // 🔁 Refresh page only after clicking OK
                        }
                    });
                } else {
                    Swal.fire("Error", response.Message, "error")
                }
            },
            error: function (error) {
                if (error?.responseJSON?.StatusCode === 500) {
                    console.error(error.responseJSON.Message)
                    Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
                } else {
                    // location.href = logoutConnection;
                }
            }
        });
    });
    $(document).on('click', '#btnChangePassword', function () {
        var newPass = $('#NewPass').val();
        var confirmPass = $('#ConfirmPass').val();
        var passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

        // Check if the password contains spaces
        if (/\s/.test(newPass)) {
            Swal.fire('Warning', 'Password should not contain spaces!', 'warning');
            return false;
        }

        // Check if password meets criteria
        if (!passwordRegex.test(newPass)) {
            Swal.fire('Warning', 'Password must be at least 8 characters long and include at least 1 uppercase, 1 lowercase, 1 number and 1 special character.', 'warning');
            return false;
        }

        // Check if passwords match
        if (newPass !== confirmPass) {
            Swal.fire('Warning', 'Passwords do not match!', 'warning');
            return false;
        }
        var formData = new FormData();
        formData.append('UserId', editUserId);
        formData.append('Password', newPass);
        $.ajax({
            url: apiConnection + "api/AdminApi/ChangeUserPasswordByAdmin",
            type: "POST",
            data: formData,
            contentType: false,
            processData: false,
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    $('#ChangePassModel').modal('hide');
                    Swal.fire("Success", response.Message, "success");
                } else {
                    Swal.fire("Error", response.Message, "error");
                }
            },
            error: function (error) {
                if (error?.responseJSON?.StatusCode === 500) {
                    console.error(error.responseJSON.Message)
                    Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
                } else {
                    location.href = logoutConnection;
                }
            }
        });
    });
});
