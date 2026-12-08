$(document).ready(function () {
    const apiConnection = getAPIConnection();
    const mobileConnection = getMobileAPIConnection();
    const jwtToken = localStorage.getItem('Token');
    let paramValue = 0;
    // Initialize Choices.js
    let ddlShowTypeChoice = new Choices('#ddlShowType');
    let ddlShowGroupChoice = new Choices('#ddlShowGroup');
    let ddlPublisherChoice = new Choices('#ddlPublisher');
    let ddlStationChoice = new Choices('#ddlStation');
    var queryString = window.location.search;

    if (queryString) {
        var numericValue = queryString.substring(1);

        // Check if it's a number
        if (numericValue && !isNaN(numericValue)) {
            paramValue = parseInt(numericValue);
            $('#page-heading').text('Edit Show');
            $('#btnAddShow').text('Save Changes')
            $('#btnAddShow').text('Save Changes');
            GetShowType();
        } else {
            $('#btnAddShow').prop('disabled', false);
            GetShowType();
        }
    } else {
        $('#btnAddShow').prop('disabled', false);
        GetShowType();
    }

    async function GetShowType() {
        const url = apiConnection + "api/GeneralTaskApi/GetShowType";
        try {
            const response = await fetch(url, {
                headers: {
                    "Authorization": "Bearer " + jwtToken
                }
            });
            const data = await response.json();

            if (data && data.StatusCode === 200 && data.Entity.length > 0) {
                if (ddlShowTypeChoice) {
                    ddlShowTypeChoice.destroy();
                }
                const ddlShowType = $('#ddlShowType');
                ddlShowType.empty();
                ddlShowType.append('<option selected disabled value="">Select show type</option>');

                data.Entity.forEach(group => {
                    ddlShowType.append(`<option value="${group.Id}">${group.Type}</option>`);
                });
                ddlShowTypeChoice = new Choices("#ddlShowType");
            } else {
                Swal.fire("Error", data.Message, "error");
            }
            GetGroupList();
        } catch (error) {
            console.error(error);
            Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
            GetGroupList();
        }
    }

    async function GetGroupList() {
        const url = apiConnection + "api/AdminApi/GetGroupList";
        try {
            const response = await fetch(url, {
                headers: {
                    "Authorization": "Bearer " + jwtToken
                }
            });
            const data = await response.json();

            if (data && data.StatusCode === 200 && data.Entity.length > 0) {
                if (ddlShowGroupChoice) {
                    ddlShowGroupChoice.destroy();
                }
                const ddlShowGroup = $('#ddlShowGroup');
                ddlShowGroup.empty();
                ddlShowGroup.append('<option selected disabled value="">Select show group</option>');

                data.Entity.forEach(group => {
                    ddlShowGroup.append(`<option value="${group.Id}">${group.Name}</option>`);
                });
                ddlShowGroupChoice = new Choices("#ddlShowGroup");
            } else {
                Swal.fire("Error", data.Message, "error");
            }
            GetStationList();
        } catch (error) {
            console.error(error);
            Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
            GetStationList();
        }
    }

    async function GetStationList() {
        const url = mobileConnection + "api/OpenAccess/GetChannelDetailsWeb";
        try {
            const response = await fetch(url, {
                method: 'POST'
            });
            const data = await response.json();
            if (data && data.StatusCode === 200 && data.Entity.length > 0) {
                if (ddlStationChoice) {
                    ddlStationChoice.destroy();
                }
                const ddlStation = $('#ddlStation');
                ddlStation.empty();
                ddlStation.append('<option selected disabled value="">Select station</option>');

                data.Entity.forEach(station => {
                    ddlStation.append(`<option value="${station.ID}">${station.ChannelName}</option>`);
                });
                ddlStationChoice = new Choices("#ddlStation");
                if(paramValue > 0) {
                    GetShowDetails(paramValue);
                }
            } else {
                Swal.fire("Error", "Station list not found", "error");
                if (paramValue > 0) {
                    GetShowDetails(paramValue);
                }
            }
        } catch (error) {
            console.error(error);
            Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
            if (paramValue > 0) {
                GetShowDetails(paramValue);
            }
        }
    }

    // Image preview on file selection
    $(document).on('change', '#showBanner', function (event) {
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
        $('#addShowForm')[0].reset();
        $('#bannerPreview').html('<span class="text-muted">No image selected</span>');
    });

    // Submit handler
    $(document).on('submit', '#addShowForm', async function (e) {
        e.preventDefault();

        const showName = $('#txtShowName').val().trim();
        const showType = $('#ddlShowType').val();
        const showGroup = $('#ddlShowGroup').val();
        const publisher = $('#ddlPublisher').val();
        const station = $('#ddlStation').val();

        if (showName.length < 3) {
            Swal.fire("Warning", "Show Name must be at least 3 characters.", "warning");
            return;
        }
        if (showName.length > 100) {
            Swal.fire("Warning", "Show Name must be less than or equal to 100 characters.", "warning");
            return;
        }
        if (!showType) {
            Swal.fire("Warning", "Please select a Show Type.", "warning");
            return;
        }
        if (!showGroup) {
            Swal.fire("Warning", "Please select a Show Group.", "warning");
            return;
        }
        if (!publisher) {
            Swal.fire("Warning", "Please select a Publisher.", "warning");
            return;
        }
        if (!station) {
            Swal.fire("Warning", "Please select a Station.", "warning");
            return;
        }
        var showId = 0;
        if (paramValue > 0 && $('#btnAddShow').text() == 'Save Changes') {
            showId = paramValue;
        }

        const formData = new FormData();
        formData.append('ShowId', showId);
        formData.append('ShowName', showName);
        formData.append('ShowType', showType);
        formData.append('ShowGroup', showGroup);
        formData.append('Publisher', publisher);
        formData.append('Station', station);

        const file = $('#showBanner')[0].files[0];
        if (file) {
            formData.append('BannerImage', file);
        }

        try {
            const response = await fetch(apiConnection + "api/GeneralTaskApi/AddUpdateShow", {
                method: "POST",
                headers: {
                    "Authorization": "Bearer " + jwtToken
                },
                body: formData
            });

            const data = await response.json();

            if (data && data.StatusCode === 200) {
                Swal.fire("Success", data.Message, "success").then((result) => {
                    if (result.isConfirmed) {

                        window.location.href = "../Home/Shows";
                    }
                });
                //$('#addShowForm')[0].reset();
                //$('#bannerPreview').html('<span class="text-muted">No image selected</span>');
            } else {
                Swal.fire("Error", data.Message, "error");
            }
        } catch (error) {
            console.error(error);
            Swal.fire("Error", "Internal Server Error", "error");
        }
    });
    async function GetShowDetails(showId) {
        const url = apiConnection + "api/GeneralTaskApi/GetShowById?ShowId=" + showId;
        try {
            const response = await fetch(url, {
                headers: {
                    "Authorization": "Bearer " + jwtToken
                }
            });
            const data = await response.json();
            console.log(data);
            if (data && data.StatusCode === 200) {
                $('#btnAddShow').prop('disabled', false);
                $('#txtShowName').val(data.Entity.ShowName);
                ddlShowTypeChoice.setChoiceByValue(String(data.Entity.ShowTypeId));
                ddlShowGroupChoice.setChoiceByValue(String(data.Entity.UserGroupId));
                ddlPublisherChoice.setChoiceByValue(String(data.Entity.PublisherId));
                ddlStationChoice.setChoiceByValue(String(data.Entity.StationId));
                // Bind existing ShowBanner image
                const preview = $('#bannerPreview');
                const existingBannerUrl = data.Entity.ShowBanner;

                if (existingBannerUrl) {
                    const img = $('<img>', {
                        src: existingBannerUrl,
                        alt: 'Background Image',
                        css: {
                            'max-width': '100%',
                            'max-height': '100%',
                            'border-radius': '8px'
                        }
                    });
                    preview.empty().append(img);
                } else {
                    preview.html('<span class="text-muted">No image available</span>');
                }
            } else {
                Swal.fire("Error", data.Message, "error");
            }
        } catch (error) {
            console.error(error);
            Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
        }
    }
});