$(document).ready(function () {
    let connection = getMobileAPIConnection(); // Base URL
    let apiConnection = getAPIConnection();
    let jwtToken = localStorage.getItem("Token");

    // Function to get the channel ID from the URL
    function getChannelIdFromUrl() {
        const urlParts = window.location.pathname.split('/');
        const id = urlParts[urlParts.length - 1]; // Assuming the ID is the last part of the URL
        return parseInt(id, 10); // Convert to integer
    }
    let streamChoices = new Choices('#Stream');
    // Store the channel ID in a variable
    var channelId = localStorage.getItem("EditStationId");

    // Call the function to get channel details

    GetChannelDetails(channelId);

    function GetGroupList(selectedGroupId = null) {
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
                            let selected = selectedGroupId && data.Id === selectedGroupId ? 'selected' : '';
                            $("#ChannelGroup").append(`<option value="${data.Id}" ${selected}>${data.Name}</option>`);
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
                    // location.href = logoutConnection;
                }
            }
        });
    }

    function GetChannelDetails(id) {
        var request = {};
        request.ID = parseInt(id);

        $.ajax({
            type: "POST",
            url: connection + "api/OpenAccess/GetChannelDetailByIdWeb",
            data: JSON.stringify(request), // Serialize the model as a JSON string
            contentType: "application/json", // Set correct content type
            headers: {
                'Authorization': 'Bearer ' + jwtToken // Pass the JWT token in the Authorization header
            },
            success: function (response) {
                if (response.Status === 200) {
                    GetStream().then(() => {
                        populateForm(response.Details);
                    });

                } else {
                    Swal.fire("Error", response.Message, "error");
                    //alert(response.Message);
                }
            },
            error: function (xhr, status, error) {
                console.error("Error fetching channel details:", error);
                Swal.fire("Error", "Failed to fetch channel details. Please try again.", "error");

            }
        });
    }

    function populateForm(details) {
        console.log(details);
        $('#EditChannelName').val(details.ChannelName || ""); // Default to empty string if null
        $('#EditDescription').val(details.Description || ""); // Default to empty string if null
        $('#EditLink').val(details.Link || ""); // Default to empty string if null
        $('#EditStreamUrl').val(details.StreamUrl || ""); // Default to empty string if null
        $('#EditYLink').val(details.YoutubeLink || ""); // Default to empty string if null
        $('#EditILink').val(details.InstagramLink || ""); // Default to empty string if null
        $('#EditSLink').val(details.SnapchatLink || ""); // Default to empty string if null
        $('#EditTLink').val(details.TwitterLink || ""); // Default to empty string if null
        $('#EditFLink').val(details.FacebookLink || ""); // Default to empty string if null
        //$('#EditArtistName').val(details.ArtistName || ""); // Default to empty string if null
        //$('#EditTitleName').val(details.TitleName || ""); // Default to empty string if null

        // Set logo and banner image previews
        $('#EditLogo').attr('src', details.LogoUrl || ""); // Use empty string if null
        $('#EditBanner').attr('src', details.BannerUrl || ""); // Use empty string if null
        $('#EditPlayer').attr('src', details.PlayerLogoUrl || "");
        $('#EditLeftBanner').attr('src', details.AdBannerLeftUrl || "");// Use empty string if null
        $('#EditRightBanner').attr('src', details.AdBannerRightUrl || "https://trukastapps.augursapps.com/Documents/Users/Images/avatar-default.jpg");
        $('#StreamId').val(details.StreamId || "");
        $('#AdLink').val(details.AdLink || "");

        $('#TopBarColor').val(details.TopBarColor || "#310525");
        $('#FooterColor').val(details.FooterColor || "#27001D");
        $('#BodyColor1').val(details.BodyColor1 || "#E20190");
        $('#BodyColor2').val(details.BodyColor2 || "#0093DA");
        $('#ArtistBG').val(details.ArtistBG || "#000000");
        $('#AdBG').val(details.AdBG || "#000000");
        $("#AlbumFontColor").val(details.AlbumFontColor || '#FFFFFF');
        $("#ArtistFontColor").val(details.ArtistFontColor || '#FFFFFF');
        $("#ListHeadingColor").val(details.ListHeadingColor || '#FFFFFF');
        $("#ListColor").val(details.ListColor || '#414da1');
        $("#TikTokLink").val(details.TikTokLink || "");
        $("#PlayerBackColor").val(details.PlayerBackColor || '#191b22');
        $("#PlayerAlbumColor").val(details.PlayerAlbumColor || '#3BAEFA');
        $("#PlayerArtistColor").val(details.PlayerArtistColor || '#FFFFFF');
        $("#TopBarIconColor").val(details.TopBarIconColor || '#FFFFFF');
        $('#ZipCode').val(details.ZipCode || "");
        GetGroupList(details.ExternalGroup || null);
        $('#PingId').val(details.PingId || "");
        if (details.Stream) {
            selectStreamByText(details.Stream);
        }
        console.log(details.Stream)
        $('#MountPoint').val(details.MountPoint || "");
        $('#Password').val(details.Password || "");
        $('#Port').val(details.Port || "");
        $('#Cid').val(details.Cid || "");
        $('#SSLPort').val(details.SSLPort || "");
        
    }
    function selectStreamByText(textToSelect) {
        const selectEl = document.getElementById('Stream');

        if (!selectEl || !streamChoices) {
            console.warn("Stream list not initialized or Stream select element not found.");
            return;
        }
        const options = selectEl.options;
        let matchedValue = null;

        for (let i = 0; i < options.length; i++) {
            if (options[i].text === textToSelect) {
                matchedValue = options[i].value;
                break;
            }
        }

        if (matchedValue !== null) {
            streamChoices.setChoiceByValue(matchedValue);
        } else {
            console.warn("No matching stream found for label:", textToSelect);
        }
    }


    function isValidZipCode(zip) {
        return /^\d{5}(-\d{4})?$/.test(zip);
    }

    $("#EditLogoUploadButton").click(function () {
        $("#EditfileInputLogo").click();
    });
    $("#EditBannerUploadButton").click(function () {
        $("#EditfileInputBanner").click();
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


    $("#EditfileInputLogo").change(function () {
        $("#EditLogoError").text('')
        const file = this.files[0];
        const fileName = $(this).val().split('\\').pop();
        const validImageTypes = ["image/jpeg", "image/png", "image/webp"];
        if (file && validImageTypes.includes(file.type)) {
            $("#EditLogofileName").val(fileName);
            const reader = new FileReader();
            reader.onload = function (e) {
                $("#EditLogo").attr('src', e.target.result);
            }
            reader.readAsDataURL(this.files[0]);
        }
        else {
            // Show an alert or message if the file type is invalid
            $("#EditLogoError").text("Please upload a valid image file (JPEG, PNG or WebP).");
            // Optionally clear the input if the file is not valid
            $(this).val("");
            $("#EditLogofileName").val("");
        }


    });

    // Function to handle banner upload


    $("#EditfileInputBanner").change(function () {
        const file = this.files[0];
        const fileName = $(this).val().split('\\').pop();
        const validImageTypes = ["image/jpeg", "image/png", "image/webp"];
        $("#EditBannerError").text('');
        // Check if the selected file is a valid image type
        if (file && validImageTypes.includes(file.type)) {
            $("#EditBannerfileName").val(fileName);

            const reader = new FileReader();
            reader.onload = function (e) {
                $("#EditBanner").attr('src', e.target.result);
            }
            reader.readAsDataURL(file);
        } else {
            // Show an alert or message if the file type is invalid
            $("#EditBannerError").text("Please upload a valid image file (JPEG, PNG or WebP).");
            // Optionally clear the input if the file is not valid
            $(this).val("");
            $("#EditBannerfileName").val("");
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
    // Validate required fields before form submission


    $("#btnUpdateChannel").click(function (event)
    {
        event.preventDefault(); // Prevent form from submitting
        let isValid = true;
        const submitButton = $(this);
        $("#loader").show();
        // Prevent double submission
        if (submitButton.prop("disabled")) {
            return false;
        }

        // Check if Channel Name is provided
        if ($("#EditChannelName").val().trim() === "") {
            $("#loader").hide();
            Swal.fire("Warning", "Station Name is required.", "warning");

            isValid = false;
        } else {
            //$("#EditpNameError").text("");
        }


        // Check if Link is provided
        if ($("#EditLink").val().trim() === "") {
            $("#loader").hide();
            Swal.fire("Warning", "Link is required.", "warning");
            isValid = false;
        } else {
            //$("#PhoneError").text("");
        }
        const logoSrc = $("#EditLogo").attr("src");

        //if ($("#EditfileInputLogo")[0].files.length === 0 && logoSrc == 'https://trukastapps.augursapps.com/Documents/Users/Images/avatar-default.jpg') {
        //    $("#loader").hide();

        //    Swal.fire("Warning", "Logo is required.", "warning");
        //    //$("#EditLogoError").text("");
        //    isValid = false;
        //} else {
        //    //$("#EditLogoError").text(""); // Clear the error
        //}
        const bannerSrc = $("#EditBanner").attr("src");
        // Check if Banner is uploaded (if the file input has a file)
        //if ($("#EditfileInputBanner")[0].files.length === 0 && bannerSrc == 'https://trukastapps.augursapps.com/Documents/Users/Images/avatar-default.jpg') {
        //    $("#loader").hide();
        //    Swal.fire("Warning", "Banner is required.", "warning");
        //    isValid = false;
        //} else {
        //    //$("#EditBannerError").text(""); // Clear the error
        //}

        const playerSrc = $("#EditPlayer").attr("src");

        //if ($("#EditfileInputPlayer")[0].files.length === 0 && playerSrc == 'https://trukastapps.augursapps.com/Documents/Users/Images/avatar-default.jpg') {
        //    Swal.fire("Warning", "Player Logo is required.", "warning");
        //    isValid = false;
        //} else {
        //    $("#EditPlayerError").text(""); // Clear the error
        //}
        var zipcode = $("#ZipCode").val().trim();
        var zipRegex = /^\d{5}(-\d{4})?$/; // U.S. ZIP Code pattern

        if (zipcode) {
            if (zipRegex.test(zipcode)) {

            } else {
                $("#loader").hide();
                Swal.fire("Warning", "Please enter a valid ZIP code.", "warning");
                isValid = false;
            }
        }
        var usergroup = $("#ChannelGroup").val();
        var isDeleteAddBanner = $("#iseDeleteAddBanner").val();

        // If all validations pass, submit the form
        if (isValid) {

            submitButton.prop("disabled", true); // Disable the button
            //submitButton.text("Updating..."); // Add a loading indicator

            const formData = new FormData();
            formData.append("ID", channelId); // Include the channel ID
            formData.append("ChannelName", $("#EditChannelName").val());
            formData.append("Description", $("#EditDescription").val());
            formData.append("Link", $("#EditLink").val());
            formData.append("YoutubeLink", $("#EditYLink").val());
            formData.append("InstagramLink", $("#EditILink").val());
            formData.append("SnapchatLink", $("#EditSLink").val());
            formData.append("TwitterLink", $("#EditTLink").val());
            formData.append("FacebookLink", $("#EditFLink").val());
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
            //formData.append("ArtistName", $("#EditArtistName").val());
            //formData.append("TitleName", $("#EditTitleName").val());

            // Append files if any
            const logoFile = $("#EditfileInputLogo")[0].files[0];
            if (logoFile) formData.append("Logo", logoFile);
            else formData.append("Logo", logoSrc)

            const bannerFile = $("#EditfileInputBanner")[0].files[0];
            if (bannerFile) formData.append("Banner", bannerFile);
            else formData.append("Banner", bannerSrc);

            const playerFile = $("#EditfileInputPlayer")[0].files[0];
            if (playerFile) formData.append("PlayerLogo", playerFile);
            else formData.append("PlayerLogo", playerSrc);

            //const LeftBannerFile = $("#EditfileInputLeftBanner")[0].files[0];
            //if (LeftBannerFile) formData.append("AdBannerLeft", LeftBannerFile);
            formData.append("RssFeedLink", $("#RssLink").val());

            formData.append("PingId", $("#PingId").val());
            //formData.append("MountPoint", $("#MountPoint").val());
            //formData.append("Stream", $("#Stream").val());
            //formData.append("Password", $("#Password").val());
            //formData.append("Port", $("#Port").val());
            //formData.append("Cid", $("#Cid").val());
            const mountPoint = $("#MountPoint").val()?.trim();
            const stream = (streamChoices.getValue().label === 'Select a Stream' || streamChoices.getValue().label == null || streamChoices.getValue().label == undefined) ? "" : streamChoices.getValue().label;
            const password = $("#Password").val()?.trim();
            const port = $("#Port").val()?.trim();
            const cid = $("#Cid").val()?.trim();
            const sslPort = $("#SSLPort").val()?.trim();

            // Store in object for easier iteration
            const fields = {
                "MountPoint": mountPoint,
                "Stream": stream,
                "Password": password,
                "Port": port,
                "Cid": cid,
                "Ssl_Port": sslPort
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
                // proceed with your AJAX call or other logic here
            } ;
            


            const RightBannerFile = $("#EditfileInputRightBanner")[0].files[0];
            if (RightBannerFile) formData.append("AdBannerRight", RightBannerFile);

            formData.append("isDeleteAddBanner", isDeleteAddBanner);
            $.ajax({
                url: connection + 'api/OpenAccess/UpdateChannelDetailsByIdWeb',
                type: 'POST',
                data: formData,
                processData: false,
                contentType: false,
                headers: {
                    'Authorization': 'Bearer ' + jwtToken // Pass the JWT token in the Authorization header
                },
                success: function (response) {
                    // Handle success
                    $("#loader").hide();
                    if (response.Status === 204) {
                        Swal.fire("Warning", "Channel name already exists. Please try another name", "warning");
                    }
                    else if (response.Status === 409) {
                        Swal.fire("Error", response.Message, "error");
                    }
                    else {
                        Swal.fire("Success", response.Message, "success");
                        GetChannelDetails(channelId);
                    }
                },
                error: function (xhr) {
                    $('#loader').hide();
                    Swal.fire("Error", "An error occurred while creating the channel.", "error");
                    window.location.href = "../Station/StationManagement";
                },
                complete: function () {
                    submitButton.prop("disabled", false); // Re-enable the button after the request
                    //submitButton.text("Update"); // Restore button text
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
            $("#EditRightBanner").attr('src', 'https://trukastapps.augursapps.com/Documents/Users/Images/avatar-default.jpg');
            $("#EditRightBannerfileName").val('');
            Swal.fire("Success", "Ad Banner Removed Successfully. Please update to save changes.", "success");

        }
    });
    $(document).on('click', '.btn-add-row', function () {
        var stationId = channelId;
        localStorage.setItem('ClickedStationId', stationId);
        window.location.href = "/publisher/PublisherSetting";
    })

    let streamListData = [];
    function GetStream() {
        return new Promise(function (resolve, reject) {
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
                        resolve();
                    } else {
                        Swal.fire("Error", response.Message, "error");
                        reject();
                    }
                },
                error: function (err) {
                    console.error(err.Message);
                    reject();
                }
            });
        });
    }

    // Auto-fill Listener URL logic for edit page
    function updateEditListenerUrl()
    {
        const selectedId = $("#Stream").val();
        const port = $("#Port").val().trim();
        const mount = $("#MountPoint").val().trim();
        //const sslPort = $("#SSLPort").val().trim();

        if (selectedId && port && mount) {
            // find the stream object from the list
            const streamObj = streamListData.find(s => s.Id == selectedId);
            if (streamObj) {
                // construct listener URL using selected port and mount
                //$("#EditLink").val(`${streamObj.ServerName}:${port}/${mount}`);
                $("#EditLink").val(`${streamObj.ServerName}/${mount}`);
                
                $("#EditStreamUrl").val(`${streamObj.ServerName}:${port}/${mount}`);

            } else {
                $("#EditLink").val(""); // stream not found
                $("#EditStreamUrl").val("");
            }
        } else {
            $("#EditLink").val(""); // any field missing → clear URL
            $("#EditStreamUrl").val("");
        }
    }

    // Event listeners for edit page
    $("#Stream").on("change", updateEditListenerUrl);
    $("#Port").on("input", updateEditListenerUrl);
    $("#MountPoint").on("input", updateEditListenerUrl);
   
    // Helper: disable/enable all action buttons
    //function toggleButtons(disable) {
    //    $("#btnUpdateChannel, #showPortsBtn").prop("disabled", disable);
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
    $("#SSLPort").on("change", function ()
    {
        const port = $(this).val()?.trim();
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
            updateEditListenerUrl();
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
                updateEditListenerUrl();
            },
            error: function () {
                Swal.fire({
                    icon: 'error',
                    title: 'Validation Failed',
                    text: 'Unable to validate port. Please try again later.'
                });
                inputField.val("");
                updateEditListenerUrl();
            },
            complete: function () {
                // Hide loader regardless of success or error
                $("#loader").hide();
            }
        });
    });

    $("#Port").on("change", function () {
        const port = $(this).val()?.trim();
        const inputField = $(this);

        if (!port) {
            updateEditListenerUrl();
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
            updateEditListenerUrl();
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
                updateEditListenerUrl(); // refresh listener URL regardless
            },
            error: function () {
                Swal.fire({
                    icon: 'error',
                    title: 'Validation Failed',
                    text: 'Unable to validate port. Please try again later.'
                });
                inputField.val("");
                updateEditListenerUrl();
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
