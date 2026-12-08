$(document).ready(function () {
    //debugger;
    let stationChoices = null;
    const apiConnection = getAPIConnection();
    const mobileConnection = getMobileAPIConnection();
    //const logoutConnection = getLogoutLocation();
    const constLoginFrom = localStorage.getItem('LoginFrom');
    const jwtToken = localStorage.getItem('Token');
    const UserId = localStorage.getItem('UserId');
    let selectedStationId = [];
    const isGroupAdminInitial = $('#ddlRoles option:selected').text().trim().toLowerCase() === 'group admin';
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
                    GetStationList(isGroupAdminInitial);
                }
            },
            error: function (error) {
                console.error(error.Message);
            }
        })
    }
    else {
        GetStationList(isGroupAdminInitial);
    }
    let Flag = 0;
    if (constLoginFrom == "Admin") {
        Flag = 1;
    }

    GetRoles();
    GetGroup();
    // Initial load (e.g., if default role is selected)
  
  

    // Role Change Event
    $('#ddlRoles').on('change', function () {
        const selectedRoleText = $('#ddlRoles option:selected').text().trim().toLowerCase();
        const isGroupAdmin = selectedRoleText === "group admin";

        // Destroy existing Choices instance
        if (stationChoices) {
            stationChoices.destroy();
            stationChoices = null;
        }

        // Toggle multiple attribute
        const $stationList = $('#StationList');
        $stationList.attr('multiple', isGroupAdmin); // true or false
        $stationList.html(''); // clear options
        $stationList.val(null).trigger('change');

        GetStationList(isGroupAdmin);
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
    $('#Password').on('keypress', function (e) {
        if (e.which === 32) {
            e.preventDefault();
        }
    });
    $('#Password').on('paste', function (e) {
        var pasteData = (e.originalEvent || e).clipboardData.getData('text');
        if (pasteData.indexOf(' ') !== -1) {
            e.preventDefault();
        }
    });
    function GetRoles() {
        $.ajax({
            url: apiConnection + `api/GeneralTaskApi/GetRoles?flag=` + Flag,
            type: "GET",
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                var roles = $("#ddlRoles");
                if (response && response.StatusCode === 200) {
                    roles.append($(`<option selected disabled value=""></option>`).text("Select roles"));
                    if (Array.isArray(response.Entity) && response.Entity.length > 0) {
                        response.Entity.forEach(function (role, index) {
                            var selectedrole = role.Name == "User" ? "selected" : "";
                            var option = $(`<option ${selectedrole}></option>`)
                                .attr("value", role.Id)
                                .text(role.Name);
                            roles.append(option);
                        });
                        new Choices('#ddlRoles');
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
    function GetGroup() {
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
                        response.Entity.forEach(function (role, index) {
                            var option = $(`<option></option>`)
                                .attr("value", role.Id)
                                .text(role.Name);
                            roles.append(option);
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
    // Submit form
    $("#frmCreateUser").submit(function (e) {
        e.preventDefault();
        var FirstName = $("#firstName").val().trim();
        var LastName = $("#lastName").val().trim();
        var UserName = $("#UserName").val().trim();
        var Email = $("#Email").val().trim();
        var PhoneNumber = $("#PhoneNumber").val().trim();
        var Password = $("#Password").val().trim();
        var ConfirmPassword = $("#ConfirmPassword").val().trim();
        var UserRole = $('#ddlRoles option:selected').text().trim().toLowerCase();
        var RoleId = $('#ddlRoles').val();
        var UserGroup = $('#ddlGroups').val();
        var Address = $("#Address").val().trim();
        var City = $("#City").val().trim();
        var State = $("#State").val().trim();
        var ZipCode = $("#ZipCode").val().trim();

        var StationList = $("#StationList").val();

        const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;
        if (!passwordPattern.test(Password)) {
            Swal.fire("Warning", "Password must be at least 8 characters long and include 1 uppercase, 1 lowercase, 1 number and 1 special character.", "warning")
            return;
        }
        if (!FirstName || !LastName || !UserName || !Email || !PhoneNumber || !Password || !ConfirmPassword) {
            Swal.fire("Warning", "All fields are required.", "warning");
            return;
        }
        if (!RoleId) {
            Swal.fire("Warning", "Role not found.", "warning");
            return;
        }
        if (Password !== ConfirmPassword) {
            Swal.fire("Warning", "Password mismatch.", "warning");
            return;
        }
        if (UserName.includes(" ")) {
            Swal.fire("Warning", "Username cannot contain spaces.", "warning");
            return;
        }
        if (City !== "" && City.length > 20) {
            Swal.fire("Warning", "City cannot be more than 20 characters.", "warning");
            return;
        }
        if (State !== "" && State.length > 20) {
            Swal.fire("Warning", "State cannot be more than 20 characters.", "warning");
            return;
        }
        if (ZipCode !== "" && ZipCode.length > 10) {
            Swal.fire("Warning", "Zip Code cannot be more than 10 characters.", "warning");
            return;
        }

        // Require station selection if not admin
        if (UserRole.toLowerCase() !== "admin") {
            if (!StationList || StationList.length === 0) {
                Swal.fire("Warning", "Please select at least one station.", "warning");
                return;
            }
        }

        var formData = new FormData();
        formData.append('FirstName', FirstName);
        formData.append('LastName', LastName);
        formData.append('UserName', UserName);
        formData.append('UserRole', RoleId);
        formData.append('Email', Email);
        formData.append('PhoneNumber', PhoneNumber);
        formData.append('Password', Password);
        formData.append('ConfirmPassword', ConfirmPassword);
        formData.append('Address', Address);
        formData.append('City', City);
        formData.append('State', State);
        formData.append('ZipCode', ZipCode);
        formData.append('UserGroup', UserGroup);

        // Append stations correctly (single or multiple)
        if (Array.isArray(StationList)) {
            StationList.forEach(id => {
                if (id) formData.append('StationIds', id); // ✅ CORRECT
            });
        } else if (StationList) {
            formData.append('StationIds', StationList); // ✅ CORRECT
        }

        $.ajax({
            url: apiConnection + "api/AdminApi/CreateUser",
            type: "POST",
            data: formData,
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            contentType: false,
            processData: false,
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    Swal.fire("Success", response.Message, "success").then(() => {
                        window.location.href = "/home/usermanagement";
                    });

                    $("#frmCreateUser")[0].reset();
                    GetRoles();
                    GetGroup();

                    $('#StationList').val(null).trigger('change');
                    if (stationChoices) {
                        stationChoices.destroy();
                        stationChoices = null;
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
                    console.error(error);
                }
            }
        });
    });
    // Loads stations and applies Choices.js
    function GetStationList(isMultiple = false) {
        var selectedIds = Array.isArray(selectedStationId) ? selectedStationId : [selectedStationId];
        $.ajax({
            url: mobileConnection + "api/OpenAccess/GetSelectedChannelWeb",
            type: "POST",
            contentType: "application/json",
            data: JSON.stringify(selectedIds),
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    const stations = response.Details;
                    const $stationList = $('#StationList');
                    const $selectedTags = $('#SelectedStationTags');
                    $stationList.empty();
                  
                    stations.forEach(station => {
                        $stationList.append(
                            $('<option>', {
                                value: station.ID,
                                text: station.ChannelName
                            })
                        );
                    });
                                       
                    if (stationChoices) {
                        stationChoices.destroy();
                        stationChoices = null;
                    }

                    stationChoices = new Choices('#StationList', {
                        removeItemButton: isMultiple,
                        searchEnabled: true,
                        placeholder: true,
                        placeholderValue: isMultiple ? 'Select stations' : 'Select a station',
                        shouldSort: false
                    });

                    if (isMultiple) {
                        $selectedTags.show();
                        $stationList.off('change').on('change', function () {
                            const selectedOptions = $(this).val(); 
                            $selectedTags.empty();

                            if (selectedOptions && selectedOptions.length > 0) {
                                selectedOptions.forEach(function (val) {
                                    const text = $stationList.find(`option[value="${val}"]`).text();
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
                    Swal.fire("Error", response.Message, "error");
                }
            },
            error: function (error) {
                Swal.fire('Failed', 'Unable to fetch stations.', 'error');
            }
        });
    }

});
