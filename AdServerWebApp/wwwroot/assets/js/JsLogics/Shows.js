$(document).ready(function () {
    const apiConnection = getAPIConnection();
    const mobileConnection = getMobileAPIConnection();
    const jwtToken = localStorage.getItem('Token');
    let stationList = [
        { Id: 0, StationName: "Station not available" }
    ];
    console.log("shows.js loaded");

    const btnViewAllEpisodes = document.getElementById('btnViewAllEpisodes');

    console.log("Button found:", btnViewAllEpisodes);
    // Initialize Choices.js
    let ddlTypeChoice = new Choices('#ddlType');
    let ddlGroupChoice = new Choices('#ddlGroup');
    let ddlPublisherChoice = new Choices('#ddlPublisher');
    let ddlShortChoice = new Choices('#ddlShort');

    // shorting and filter lables
    let filterTypeId = null;
    let filterGroupId = null;
    let filterPublisherId = null;
    let shortOrderId = null;
    let filterText = null;

    $(document).on('click', '#btnAddShow', function () {
        window.location.href = "/mediamanager/addshow";
    });
    $(document).on('click', '#btnShowSchedule', function () {
        window.location.href = '/Home/ScheduleShow';
    });

    function LoadData() {
        GetShowType();
        GetGroupList();
        GetShowsList();
    }
    GetChannelList();
    async function GetChannelList() {
        const url = mobileConnection + "api/OpenAccess/GetChannelDetailsWeb";
        try {
            const response = await fetch(url, {
                method: 'POST'
            });
            const data = await response.json();
            if (data && data.StatusCode === 200 && data.Entity.length > 0) {
                const newStations = data.Entity.map(station => ({
                    Id: station.ID,
                    StationName: station.ChannelName
                }));

                // Append to the existing array
                stationList.push(...newStations);
                LoadData();
                console.log(stationList);
            } else {
                //Swal.fire("Error", "Station list not found", "error");
                LoadData();
            }
        } catch (error) {
            console.error(error);
            //Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
            LoadData();
        }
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
                if (ddlTypeChoice) {
                    ddlTypeChoice.destroy();
                }
                const ddlType = $('#ddlType');
                ddlType.empty();
                ddlType.append('<option selected value="">Select type</option>');

                data.Entity.forEach(group => {
                    ddlType.append(`<option value="${group.Id}">${group.Type}</option>`);
                });
                ddlTypeChoice = new Choices("#ddlType");
            } else {
                Swal.fire("Error", data.Message, "error");
            }
        } catch (error) {
            console.error(error);
            Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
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
                if (ddlGroupChoice) {
                    ddlGroupChoice.destroy();
                }
                const ddlGroup = $('#ddlGroup');
                ddlGroup.empty();
                ddlGroup.append('<option selected value="">Select show group</option>');

                data.Entity.forEach(group => {
                    ddlGroup.append(`<option value="${group.Id}">${group.Name}</option>`);
                });
                ddlGroupChoice = new Choices("#ddlGroup");
            } else {
                Swal.fire("Error", data.Message, "error");
            }
        } catch (error) {
            console.error(error);
            Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
        }
    }
    $(document).on('change', '#ddlType', function () {
        filterTypeId = null;
        var selectedValue = Number($(this).val());
        if (!isNaN(selectedValue) && selectedValue > 0) {
            filterTypeId = selectedValue;
        }
        GetShowsList();
    });
    $(document).on('change', '#ddlGroup', function () {
        filterGroupId = null;
        var selectedValue = $(this).val();
        if (selectedValue) {
            filterGroupId = selectedValue;
        }
        GetShowsList();
    });
    $(document).on('change', '#ddlPublisher', function () {
        filterPublisherId = null;
        var selectedValue = Number($(this).val());
        if (!isNaN(selectedValue) && selectedValue > 0) {
            filterPublisherId = selectedValue;
        }
        GetShowsList();
    });
    $(document).on('change', '#ddlShort', function () {
        shortOrderId = null;
        var selectedValue = Number($(this).val());
        if (!isNaN(selectedValue) && selectedValue > 0) {
            shortOrderId = selectedValue;
        }
        GetShowsList();
    });
    $(document).on('input', '#txtSearch', function () {
        filterText = $(this).val() || null;
        GetShowsList();
    });
    async function GetShowsList() {
        const formData = new FormData();
        if (filterTypeId) {
            formData.append('TypeId', filterTypeId);
        }
        if (filterGroupId) {
            formData.append('GroupId', filterGroupId);
        }
        if (filterPublisherId) {
            formData.append('PublisherId', filterPublisherId);
        }
        if (shortOrderId) {
            formData.append('ShortBy', shortOrderId);
        }
        if (filterText) {
            formData.append('SearchText', filterText);
        }
        try {
            const response = await fetch(apiConnection + "api/GeneralTaskApi/GetShowsList", {
                method: "POST",
                headers: {
                    "Authorization": "Bearer " + jwtToken
                },
                body: formData
            });

            const data = await response.json();


            $('#shows-section').html('');
            if (data && data.StatusCode === 200 && data.Entity.length > 0) {
                console.log(data);
                var showsHtml = '';
                for (var i = 0; i < data.Entity.length; i++) {
                    var result = data.Entity[i];
                    // Find the station by ID
                    var matchedStation = stationList.find(item => item.Id === result.StationId);

                    // If found, use its name; otherwise, use the default (ID 0)
                    var stationName = matchedStation ? matchedStation.StationName : stationList.find(item => item.Id === 0).StationName;
                    showsHtml += `<div class="col">
                                      <div class="card card-clickable" style="border: none; position: relative;" data-showid="${result.Id}">
                                          <span class="btn btn-dark rounded-pill position-absolute top-0 start-0 m-2 px-2 py-1 musiclabel opacity-75">
                                              ${stationName}
                                          </span>
                                          <span class="btn btn-dark rounded-pill position-absolute top-0 end-0 m-2 px-2 py-1 musiclabel opacity-75 edit-show" data-showid="${result.Id}">
                                               <i class="bi bi-pencil"></i>
                                          </span>
                                          <img src="${result.ShowBanner}" class="card-img-top" alt="Big Spring Symphony">
                                          <div class="card-body">
                                              <p class="card-text">${result.ShowName}</p>
                                          </div>
                                      </div>
                                  </div>`;
                    if (data.Entity.length - 1 == i) {
                        $('#shows-section').html(showsHtml);
                    }
                }
            } else {
                /*Swal.fire("Error", data.Message, "error");*/
                $('#shows-section').html(`<div class="col-12 text-center mt-5">
                                             <p class="text-muted fs-5">Show not available at the moment.</p>
                                         </div>`);
            }
        } catch (error) {
            console.error(error);
            Swal.fire('Failed', 'Something went wrong, please try again.', 'error');
        }
    }

    $(document).on('click', '.edit-show', function () {
        var showId = $(this).data('showid');
        window.location.href = '/mediamanager/addshow?' + showId;
    });
    // Using event delegation to handle card clicks
    // Store the currently selected showId
    let selectedShowId = null;

    // Handle card click
    $(document).on('click', '.card-clickable', function (e) {
        e.stopPropagation(); // Prevent event from bubbling to the document (click outside)

        // Remove highlight from previously selected cards
        $('.card-clickable').removeClass('selected-card');

        // Highlight the clicked card
        $(this).addClass('selected-card');

        // Get showId from data attribute
        selectedShowId = $(this).data('showid');
        console.log("Card clicked, showId:", selectedShowId);

        // Enable button and update link
        const btn = document.getElementById('btnViewAllEpisodes');
        btn.classList.remove("disabled-link");
        btn.href = `/home/episodelist?showId=${selectedShowId}`;
    });

    // Handle outside click (deselect card and disable button)
    $(document).on('click', function (e) {
        // Check if the click is not inside any card or the button
        if (!$(e.target).closest('.card-clickable').length && !$(e.target).closest('#btnViewAllEpisodes').length) {
            // Deselect any selected card
            $('.card-clickable').removeClass('selected-card');
            selectedShowId = null;

            // Disable button and reset link
            const btn = document.getElementById('btnViewAllEpisodes');
            btn.classList.add("disabled-link");
            btn.href = "#"; // Reset to prevent accidental navigation
        }
    });

    // Optional: Prevent click on the "Edit" button or other spans inside the card from triggering outside click
    $(document).on('click', '.musiclabel', function (e) {
        e.stopPropagation(); // Prevent event from bubbling to document
    });
});