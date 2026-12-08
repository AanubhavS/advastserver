$(document).ready(function () {
    let connection = getMobileAPIConnection();
    let apiConnection = getAPIConnection();
    let jwtToken = localStorage.getItem("Token");
    let UserType = localStorage.getItem("UserType");
    let streamChoices = new Choices('#Stream', {
        searchEnabled: true,
        placeholderValue: 'Select a stream',
    });
    // Add event listener for logo upload button
    $("#AddLogoUploadButton").click(function () {
        $("#AddfileInputLogo").click();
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
                        $("#ChannelGroup").empty().append(`<option value="">Select Group</option>`);
                        response.Entity.forEach(function (data) {
                            $("#ChannelGroup").append(`<option value="${data.Id}">${data.Name}</option>`);
                        });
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
    $("#AddfileInputLogo").change(function () {
        $("#AddLogoError").text('');
        const file = this.files[0];
        const fileName = $(this).val().split('\\').pop();
        const validImageTypes = ["image/jpeg", "image/png", "image/webp"];
        if (file && validImageTypes.includes(file.type)) {
            $("#AddLogofileName").val(fileName);
            const reader = new FileReader();
            reader.onload = function (e) {
                $("#AddLogo").attr('src', e.target.result);
            }
            reader.readAsDataURL(this.files[0]);
        }
        else {
            // Show an alert or message if the file type is invalid
            $("#AddLogoError").text("Please upload a valid image file (JPEG, PNG or WebP).");
            // Optionally clear the input if the file is not valid
            $(this).val("");
            $("#AddLogofileName").val("");
        }
    });

    // Add event listener for banner upload button
    $("#AddBannerUploadButton").click(function () {
        $("#AddfileInputBanner").click();
    });

    $("#AddfileInputBanner").change(function () {
        $("#AddBannerError").text('');
        const file = this.files[0];
        const fileName = $(this).val().split('\\').pop();
        const validImageTypes = ["image/jpeg", "image/png", "image/webp"];
        $("#AddBannerError").text('');
        // Check if the selected file is a valid image type
        if (file && validImageTypes.includes(file.type)) {
            $("#AddBannerfileName").val(fileName);
            const reader = new FileReader();
            reader.onload = function (e) {
                $("#AddBanner").attr('src', e.target.result);
            }
            reader.readAsDataURL(file);
        } else {
            // Show an alert or message if the file type is invalid
            $("#AddBannerError").text("Please upload a valid image file (JPEG, PNG or WebP).");
            // Optionally clear the input if the file is not valid
            $(this).val("");
            $("#AddBannerfileName").val("");
        }
    });


    $("#EditfileInputPlayer").change(function () {
        $("#EditPlayerError").text('')
        const file = this.files[0];
        const fileName = $(this).val().split('\\').pop();
        const validImageTypes = ["image/jpeg", "image/png", "image/webp"];
        if (file && validImageTypes.includes(file.type)) {
            $("#EditPlayerfileName").val(fileName);
            const reader = new FileReader();
            reader.onload = function (e) {
                $("#EditPlayer").attr('src', e.target.result);
            }
            reader.readAsDataURL(this.files[0]);
        }
        else {
            // Show an alert or message if the file type is invalid
            $("#EditPlayerError").text("Please upload a valid image file (JPEG, PNG or WebP).");
            // Optionally clear the input if the file is not valid
            $(this).val("");
            $("#EditPlayerfileName").val("");
        }


    });
    $("#EditfileInputLeftBanner").change(function () {
        $("#EditLeftBannerError").text('')
        const file = this.files[0];
        const fileName = $(this).val().split('\\').pop();
        const validImageTypes = ["image/jpeg", "image/png", "image/webp"];
        if (file && validImageTypes.includes(file.type)) {
            $("#EditLeftBannerfileName").val(fileName);
            const reader = new FileReader();
            reader.onload = function (e) {
                $("#EditLeftBanner").attr('src', e.target.result);
            }
            reader.readAsDataURL(this.files[0]);
        }
        else {
            // Show an alert or message if the file type is invalid
            $("#EditLeftBannerError").text("Please upload a valid image file (JPEG, PNG or WebP).");
            // Optionally clear the input if the file is not valid
            $(this).val("");
            $("#EditLeftBannerfileName").val("");
        }


    });
    $("#EditfileInputRightBanner").change(function () {
        $("#EditRightBannerError").text('')
        const file = this.files[0];
        const fileName = $(this).val().split('\\').pop();
        const validImageTypes = ["image/jpeg", "image/png", "image/webp"];
        if (file && validImageTypes.includes(file.type)) {
            $("#EditRightBannerfileName").val(fileName);
            const reader = new FileReader();
            reader.onload = function (e) {
                $("#EditRightBanner").attr('src', e.target.result);
            }
            reader.readAsDataURL(this.files[0]);
            $("#iseDeleteAddBanner").val(false);
        }
        else {
            // Show an alert or message if the file type is invalid
            $("#EditRightBannerError").text("Please upload a valid image file (JPEG, PNG or WebP).");
            // Optionally clear the input if the file is not valid
            $(this).val("");
            $("#EditRightBannerfileName").val("");
        }


    });

    $("#EditPlayerUploadButton").click(function () {
        $("#EditfileInputPlayer").click();
    });
    $("#EditLeftBannerUploadButton").click(function () {
        $("#EditfileInputLeftBanner").click();
    });

    $("#EditRightBannerUploadButton").click(function () {
        $("#EditfileInputRightBanner").click();
    });

    // Prevent double submission and validate fields before submission
    $("#btnAddChannel").click(function (event) {
        event.preventDefault(); // Prevent form submission
        let isValid = true;
        const submitButton = $(this);
        $('#loader').show();
        // Prevent double submission
        if (submitButton.prop("disabled")) {
            return false;
        }
        var usergroup = $("#ChannelGroup").val();
        // Validate fields
        if ($("#AddChannelName").val().trim() === "") {
            $('#loader').hide();
            Swal.fire("Error", "Channel Name is required.", "error");
            isValid = false;
        } else {
            //     $("#AddpNameError").text("");
        }

        // Check if Link is provided
        if ($("#AddLink").val().trim() === "") {
            $('#loader').hide();
            Swal.fire("Error", "Link is required.", "error");

            isValid = false;
        } else {
            $("#PhoneError").text("");
        }

        //if ($("#AddfileInputLogo")[0].files.length === 0) {
        //    $('#loader').hide();
        //    Swal.fire("Error", "Logo is required.", "error");
        //    isValid = false;
        //} else {
        //    //$("#AddLogoError").text("");  // Clear the error
        //}

        // Check if Banner is uploaded (if the file input has a file)
        //if ($("#AddfileInputBanner")[0].files.length === 0) {

        //    $('#loader').hide(); Swal.fire("Error", "Banner is required.", "error");

        //    isValid = false;
        //} else {
        //    //$("#AddBannerError").text(""); // Clear the error
        //}

        const playerSrc = $("#EditPlayer").attr("src");

        //if ($("#EditfileInputPlayer")[0].files.length === 0 && playerSrc == 'https://trukastapps.augursapps.com/Documents/Users/Images/avatar-default.jpg') {
        //    $('#loader').hide();
        //    Swal.fire("Error", "Player Logo is required.", "error");
        //    isValid = false;
        //} else {
        //    //$("#EditPlayerError").text(""); // Clear the error
        //}
        var zipcode = $("#ZipCode").val().trim();
        var zipRegex = /^\d{5}(-\d{4})?$/; // U.S. ZIP Code pattern

        if (zipcode) {
            if (zipRegex.test(zipcode)) {

            } else {
                $('#loader').hide();
                Swal.fire("Error", "Please enter a valid ZIP code.", "error");
                isValid = false;
            }
        }
        var isDeleteAddBanner = $("#iseDeleteAddBanner").val();
        // Submit the form if valid
        if (isValid) {
            submitButton.prop("disabled", true); // Disable the button
            //submitButton.text("Submitting..."); // Add a loading indicator

            const formData = new FormData();
            formData.append("ChannelName", $("#AddChannelName").val());
            formData.append("Description", $("#AddDescription").val());
            formData.append("Link", $("#AddLink").val());
            formData.append("YoutubeLink", $("#AddYLink").val());
            formData.append("InstagramLink", $("#AddILink").val());
            formData.append("SnapchatLink", $("#AddSLink").val());
            formData.append("TwitterLink", $("#AddTLink").val());
            formData.append("FacebookLink", $("#AddFLink").val());
            formData.append("StreamId", $("#StreamId").val());
            formData.append("AdLink", $("#AdLink").val());
            formData.append("TopBarColor", $("#TopBarColor").val());
            formData.append("FooterColor", $("#FooterColor").val());
            formData.append("BodyColor1", $("#BodyColor1").val());
            formData.append("BodyColor2", $("#BodyColor2").val());
            formData.append("ArtistBG", $("#ArtistBG").val());
            formData.append("AdBG", $("#AdBG").val());
            formData.append("AlbumFontColor", $("#AlbumFontColor").val());
            formData.append("ArtistFontColor", $("#ArtistFontColor").val());
            formData.append("ListHeadingColor", $("#ListHeadingColor").val());
            formData.append("ListColor", $("#ListColor").val());
            formData.append("TikTokLink", $("#TikTokLink").val());
            formData.append("PlayerBackColor", $("#PlayerBackColor").val());
            formData.append("PlayerAlbumColor", $("#PlayerAlbumColor").val());
            formData.append("PlayerArtistColor", $("#PlayerArtistColor").val());
            formData.append("TopBarIconColor", $("#TopBarIconColor").val());
          
            if (zipcode) {
                formData.append("ZipCode", zipcode);
            }
            if (usergroup !== "") {
                formData.append("ExternalGroup", usergroup);
            }
            // Append files if any
            const logoFile = $("#AddfileInputLogo")[0].files[0];
            if (logoFile) formData.append("Logo", logoFile);
            else formData.append("Logo", $("#AddLogo").attr("src"));

            const bannerFile = $("#AddfileInputBanner")[0].files[0];
            if (bannerFile) formData.append("Banner", bannerFile);
            else formData.append("Banner", $("#AddBanner").attr("src"));
            const playerFile = $("#EditfileInputPlayer")[0].files[0];
            if (playerFile) formData.append("PlayerLogo", playerFile);
            else formData.append("PlayerLogo", playerSrc);
            formData.append("RssFeedLink", $("#RssLink").val());
            formData.append("PingId", $("#PingId").val());
            //formData.append("MountPoint", $("#MountPoint").val());
            //formData.append("Stream", $("#Stream").val());
            //formData.append("Password", $("#Password").val());
            //formData.append("Port", $("#Port").val());
            //formData.append("Cid", $("#Cid").val());
            //const LeftBannerFile = $("#EditfileInputLeftBanner")[0].files[0];
            //if (LeftBannerFile) formData.append("AdBannerLeft", LeftBannerFile);
            //else formData.append("AdBannerLeft", null);

            const mountPoint = $("#MountPoint").val()?.trim();          
            const stream = (streamChoices.getValue().label === 'Select a Stream' || streamChoices.getValue().label == null || streamChoices.getValue().label == undefined) ? "" : streamChoices.getValue().label; 
            const password = $("#Password").val()?.trim();
            const port = $("#Port").val()?.trim();
            const cid = $("#Cid").val()?.trim();
            const sslPort = $("#SSLPort").val()?.trim();
            //const listenerUrl = $("#AddLink").val()?.trim();
            console.log(stream);
            // Store in object for easier iteration
            const fields = {
                "MountPoint": mountPoint,
                "Stream": stream,
                "Password": password,
                "Port": port,
                "Cid": cid,
                "Ssl_Port": sslPort
                //"ListenerUrl": listenerUrl
            };

            // Count how many fields are filled
            const filledFields = Object.values(fields).filter(val => val).length;

            if (filledFields > 0 && filledFields < Object.keys(fields).length) {
                // Some fields are missing, show an error
                const missingFields = Object.entries(fields)
                    .filter(([key, val]) => !val)
                    .map(([key]) => key)
                    .join(', ');

                Swal.fire({
                    icon: 'error',
                    title: 'Missing Required Fields',
                    text: `Please fill in the following field(s) in stream server to proceed: ${missingFields}`
                });
                $("#loader").hide();
                submitButton.prop("disabled", false);
                return false;

            } else if (filledFields === Object.keys(fields).length) {
                // All fields are filled, proceed with appending
                formData.append("MountPoint", mountPoint);
                formData.append("Stream", stream);
                formData.append("Password", password);
                formData.append("Port", port);
                formData.append("Cid", cid);
                formData.append("SSLPort", sslPort);
                //formData.append("Link", $("#AddLink").val());

                // proceed with your AJAX call or other logic here
            };
            const RightBannerFile = $("#EditfileInputRightBanner")[0].files[0];
            if (RightBannerFile) formData.append("AdBannerRight", RightBannerFile);
            else formData.append("AdBannerRight", null);
            formData.append("isDeleteAddBanner", isDeleteAddBanner);
            $.ajax({
                url: connection + 'api/OpenAccess/CreateChannelDetailsWeb',
                type: 'POST',
                data: formData,
                processData: false,
                contentType: false,
                success: function (response) {
                    // Handle success
                    $('#loader').hide();

                    if (response.Status === 204) {
                        Swal.fire("Warning", "Channel name already exists. Please try another name", "warning");
                    }
                    else if (response.Status === 409) {
                        Swal.fire("Error", response.Message, "error");
                    }
                    else {
                        Swal.fire("Success", response.Message, "success").then((result) => {
                            if (result.isConfirmed) {

                                window.location.href = "../Station/StationManagement";
                            }
                        });
                    }
                },
                error: function (xhr) {
                    // Handle error
                    $('#loader').hide();
                    Swal.fire("Error", "An error occurred while creating the channel.", "error");
                    //window.location.href = "../Home/StationManagement";
                },
                complete: function () {
                    submitButton.prop("disabled", false); // Re-enable the button after the request
                    // submitButton.text("Submit"); // Restore button text
                }
            });
        }
    });

    $("#RemoveBanner").click(function () {
        const RightBannerSrc = $("#EditRightBanner").attr("src");
        const flBanner = $("#iseDeleteAddBanner").val();
        let filename = RightBannerSrc.split('/').pop();
        if (filename != 'avatar-default.jpg' && flBanner == 'false') {
            $("#EditfileInputRightBanner").val('');
            $("#iseDeleteAddBanner").val(true);
            $("#EditRightBannerfileName").val('');
            $("#EditRightBanner").attr('src', 'https://trukastapps.augursapps.com/Documents/Users/Images/avatar-default.jpg');
            Swal.fire("Success", "Ad Banner Removed Successfully. Please update to save changes.", "success");

        }
    });
    GetStream();
    let streamListData = []; // store streams globally
    function GetStream() {
        $.ajax({
            url: apiConnection + "api/GeneralTaskApi/GetStreamServerList",
            type: 'GET',
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    if (streamChoices) {
                        streamChoices.destroy();
                    }
                    streamListData = response.Entity || [];  // store the list globally
                    var serverlist = response.Entity || [];   
                    const streamList = $('#Stream');
                    streamList.empty();
                    streamList.append('<option selected value="">Select a Stream</option>');
                       
                    serverlist.forEach(stream => {
                        streamList.append(`<option value="${stream.Id}">${stream.ServerName}:${stream.PortNumber}</option>`);
                    });
                    
                    streamChoices = new Choices('#Stream');
                }
                else {
                    Swal.fire("Error", response.Message, "error");
                }
            },
            error: function (err) {
                console.error(err.Message)
            }
        })
    }

    // Auto-fill Listener URL logic
    function updateListenerUrl()
    {
        const selectedId = $("#Stream").val();
        const port = $("#Port").val().trim();
        const mount = $("#MountPoint").val().trim();
        
        if (selectedId && port && mount) {
            // find the stream object from the list
            const streamObj = streamListData.find(s => s.Id == selectedId);
            if (streamObj) {
                // construct listener URL using selected port and mount
                $("#AddLink").val(`${streamObj.ServerName}/${mount}`);
                $("#StreamUrl").val(`${streamObj.ServerName}:${port}/${mount}`);
            } else {
                $("#AddLink").val(""); // stream not found
                $("#StreamUrl").val("");
            }
        } else {
            $("#AddLink").val(""); 
            $("#StreamUrl").val("");
        }
    }

    // Event listeners
    $("#Stream").on("change", updateListenerUrl);
    $("#Port").on("input", updateListenerUrl);
    $("#MountPoint").on("input", updateListenerUrl);
    
    // Helper: disable/enable all action buttons
    //function toggleButtons(disable) {
    //    $("#btnAddChannel, #showPortsBtn").prop("disabled", disable);
    //}

    //// On focus: immediately disable buttons
    //$("#Port").on("focus", function () {
    //    toggleButtons(true);
    //});

    //// On blur (when leaving the field): re-enable buttons
    //$("#Port").on("blur", function () {
    //    toggleButtons(false);
    //});

    // Port change validation
    $("#Port").on("change", function () {
        const port = $(this).val()?.trim();
        const inputField = $(this);

        if (!port) {
            updateListenerUrl();
            return; // skip if empty
        }

        // Check if stream is selected
        let stream = (streamChoices.getValue().label === 'Select a Stream' ||
            !streamChoices.getValue().label)
            ? ""
            : streamChoices.getValue().label;

        if (!stream) {
            Swal.fire({
                icon: 'warning',
                title: 'Source Stream Required',
                text: 'Please select a source stream before entering a port.'
            });
            inputField.val(""); // clear invalid input
            updateListenerUrl();
            return;
        }
        // Show loader
        $("#loader").show();
        $.ajax({
            url: apiConnection + "api/GeneralTaskApi/ValidatePort",
            type: "POST",
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            contentType: "application/json",
            data: JSON.stringify({ stream: stream, port: port }),
            success: function (response) {
                if (!response.isValid) {
                    Swal.fire({
                        icon: 'error',
                        title: 'Invalid Port',
                        text: response.message
                    });
                    inputField.val("");
                }
                updateListenerUrl(); // refresh listener URL regardless
            },
            error: function () {
                Swal.fire({
                    icon: 'error',
                    title: 'Validation Failed',
                    text: 'Unable to validate port. Please try again later.'
                });
                inputField.val("");
                updateListenerUrl();
            },
            complete: function () {
                // Hide loader regardless of success or error
                $("#loader").hide();
            }
        });
    });
    $("#SSLPort").on("change", function () {
        const port = $('#SSLPort').val()?.trim();
        const sslport = $(this).val()?.trim();
        const inputField = $(this);

        

        // Check if stream is selected
        let stream = (streamChoices.getValue().label === 'Select a Stream' ||
            !streamChoices.getValue().label)
            ? ""
            : streamChoices.getValue().label;

        if (!stream) {
            Swal.fire({
                icon: 'warning',
                title: 'Source Stream Required',
                text: 'Please select a source stream before entering a port.'
            });
            inputField.val(""); // clear invalid input
            updateListenerUrl();
            return;
        }
        // Show loader
        $("#loader").show();
        $.ajax({
            url: apiConnection + "api/GeneralTaskApi/ValidateSSLPort",
            type: "POST",
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            contentType: "application/json",
            data: JSON.stringify({ stream: stream, port: port, sslPort: sslport }),
            success: function (response) {
                if (!response.isValid) {
                    Swal.fire({
                        icon: 'error',
                        title: 'Invalid Port',
                        text: response.message
                    });
                    inputField.val("");
                }
                updateListenerUrl();
            },
            error: function () {
                Swal.fire({
                    icon: 'error',
                    title: 'Validation Failed',
                    text: 'Unable to validate port. Please try again later.'
                });
                inputField.val("");
                updateListenerUrl();
            },
            complete: function () {
                // Hide loader regardless of success or error
                $("#loader").hide();
            }
        });
    });


    //Show ports occupied button working
    $("#showPortsBtn").on("click", function () {
        // Get selected stream
        let stream = (streamChoices.getValue().label === 'Select a Stream' ||
            !streamChoices.getValue().label)
            ? ""
            : streamChoices.getValue().label;

        if (!stream) {
            Swal.fire({
                icon: 'warning',
                title: 'Source Stream Required',
                text: 'Please select a source stream first.'
            });
            return;
        }

        // Show loader
        $("#loader").show();

        $.ajax({
            url: apiConnection + "api/GeneralTaskApi/GetOccupiedPorts",
            type: "POST",
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            contentType: "application/json",
            data: JSON.stringify({ stream: stream }),
            success: function (response) {
                let $list = $("#portsList");
                $list.empty();

                if (response && response.ports && response.ports.length > 0) {
                    // Join ports with commas
                    let portsStr = response.ports.join(", ");
                    $list.text(portsStr);
                } else {
                    $list.text("No occupied ports found.");
                }

                // Show modal
                $("#portsModal").modal("show");
            },
            error: function () {
                Swal.fire({
                    icon: 'error',
                    title: 'Failed',
                    text: 'Unable to fetch occupied ports. Please try again later.'
                });
            },
            complete: function () {
                // Hide loader regardless of success or error
                $("#loader").hide();
            }
        });
    });

});
