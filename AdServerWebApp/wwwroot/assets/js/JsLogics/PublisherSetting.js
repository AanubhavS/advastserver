$(document).ready(function () {
    const apiConnection = getAPIConnection();
    let jwtToken = localStorage.getItem("Token");
    let fromMetadataChoice, initializationTypeChoices, rollTypeChoice, preventprerollChoice;
    let StationId = localStorage.getItem('ClickedStationId');
    initializeChoices();
    var channelId = localStorage.getItem("EditStationId");
    $('#btnAdd').on('click', function () {
        $('#publisherName').val(''); // clear the field before showing
        $('#addNewPublisherModal').modal('show');
    });
    $('#addNewPublisherModal').on('hidden.bs.modal', function () {
        $('#publisherName').val('');
    });
    $(document).on('click', '.btnSavePublisher', function () {
        var publishername = $('#publisherName').val();
        if (publishername == null || publishername == "") {
            Swal.fire('warning', 'Publisher name is required', 'warning');
            return;
        }
        var formData = new FormData();
        formData.append('name', publishername);
        formData.append('stationId', StationId);
        $.ajax({
            url: apiConnection + "api/PublisherApi/AddNewPublisher",
            type: 'POST',
            data: formData,
            contentType: false,
            processData: false,
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    Swal.fire('Success', response.Message, 'success');
                    $('#addNewPublisherModal').modal('hide');
                    GetAllPublishers();
                }
                else {
                    Swal.fire('Failed', response.Message, 'error');
                }
            },
            error: function (error) {
                Swal.fire("Error", error.Message, "error");
            }
        })
    })
    function initializeChoices() {
        GetTimeUnits('fromMetadata');
        GetTimeUnits('rollType');
        GetTimeUnits('preventpreroll');
        GetAllInitializationTypes();
    }

    $('#searchPublisher').on('keyup', function () {
        let value = $(this).val().toLowerCase();
        let $rows = $("#publisherTableBody tr");
        let matchCount = 0;
        $rows.each(function () {
            const isMatch = $(this).text().toLowerCase().indexOf(value) > -1;
            $(this).toggle(isMatch);
            if (isMatch) matchCount++;
        });
        $("#publisherTableBody .no-result").remove();
        if (matchCount === 0) {
            $('#publisherTableBody').append(`
                <tr class="no-result">
                    <td colspan="4" class="text-center text-muted">No matching records found</td>
                </tr>
            `);
        }
    });
    $('#fromMetadata').on('change', function () {
        const selectedOption = $(this).find('option:selected');
        const selectedText = selectedOption.text();
        const selectedValue = selectedOption.val();
        $('#padStart').text(selectedText);
        $('#defaultStopSet').text(selectedText);
        $('#padStart').attr('data-value', selectedValue);
        $('#defaultStopSet').attr('data-value', selectedValue);
    });
    $('#toggleTableDiv').on('click', function () {
        const $icon = $('#toggleTableIcon');
        const $tableContainer = $('#publisherTableContainer');
        $tableContainer.slideToggle(200, function () {
            if ($tableContainer.is(':visible')) {
                $icon.removeClass('bi-caret-right-fill').addClass('bi-caret-down-fill');
                GetAllPublishers();
            } else {
                $icon.removeClass('bi-caret-down-fill').addClass('bi-caret-right-fill');
            }
        });
    });
    function GetAllPublishers() {
        $.ajax({
            url: apiConnection + "api/PublisherApi/GetAllPublisher",
            type: 'GET',
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                $('#publisherTableBody').empty();
                if (response?.StatusCode === 200 && response.Entity.length > 0) {
                    response.Entity.forEach(function (publisher) {
                        const badge = publisher.IsActive
                            ? `<span class="badge bg-success text-light rounded-pill">Enable</span>`
                            : `<span class="badge bg-secondary text-light rounded-pill">Disable</span>`;

                        const actionBtns = publisher.IsActive
                            ? `<button class="btn btn-outline-secondary btn-sm btnedit" data-bs-toggle="modal" data-bs-target="#editPublisherModal" data-id="${publisher.Id}">Edit</button>
                               <button class="btn btn-outline-warning btn-sm btnDisable" data-id="${publisher.Id}">Disable Publisher</button>`
                            : `<button class="btn btn-outline-success btn-sm btnEnable" data-id="${publisher.Id}">Enable Publisher</button>`;
                        const row = `<tr data-id="${publisher.Id}" draggable="true">
                                         <td>${badge}</td>
                                         <td>${publisher.Name}</td>
                                         <td>${actionBtns}</td>
                                     </tr>`;
                        $('#publisherTableBody').append(row);
                    });
                    setupDragAndDrop();
                } else {
                    $('#publisherTableBody').append(`<tr><td colspan="4">No record found</td></tr>`);
                }
            },
            error: function (error) {
                console.error(error);
            }
        });
    }
    $(document).on('click', '.btnedit', function () {
        const publisherId = $(this).data('id');
        $('.btnUpdate').data('id', publisherId);
        var formData = new FormData();
        formData.append('id', publisherId);
        formData.append('StationId', StationId);
        $.ajax({
            url: apiConnection + "api/PublisherApi/GetPublisherById",
            type: 'POST',
            data: formData,
            contentType: false,
            processData: false,
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    data = response.Entity;
                    $('#channelId').val(data.ChannelId);
                    $('#publisherMetadata').val(data.PublishersMetadata);
                }
            },
            error: function (error) {
                Swal.fire("Error", error.Message, "error");
            }
        })
    });
    $('#editPublisherModal').on('hidden.bs.modal', function () {
        $('.btnUpdate').removeData('id');
        $('#channelId').val('');
        $('#publisherMetadata').val('');
    });
    function GetAllInitializationTypes(SelectedId = null) {
        $.ajax({
            url: apiConnection + "api/PublisherApi/GetAllInitializationType",
            type: 'GET',
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (data) {
                if (data?.StatusCode === 200 && data.Entity.length > 0) {
                    if (initializationTypeChoices) initializationTypeChoices.destroy();

                    const ddl = $('#initializationType');
                    ddl.empty().append('<option disabled value="">Select initialization type</option>');

                    data.Entity.forEach(type => {
                        ddl.append(`<option value="${type.Id}" ${type.Id === SelectedId ? "selected" : ""}>${type.Name}</option>`);
                    });

                    initializationTypeChoices = new Choices('#initializationType');
                } else {
                    Swal.fire("Failed", data.Message || "No Initialization Types Found", "error");
                }
            },
            error: function () {
                Swal.fire("Error", "Error while fetching initialization types", "error");
            }
        });
    }
    function GetTimeUnits(selectId, SelectedId = null) {
        $.ajax({
            url: apiConnection + "api/PublisherApi/GetTimeUnits",
            type: 'GET',
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (data) {
                if (data?.StatusCode === 200 && data.Entity.length > 0) {
                    if (selectId === 'fromMetadata' && fromMetadataChoice) fromMetadataChoice.destroy();
                    if (selectId === 'rollType' && rollTypeChoice) rollTypeChoice.destroy();
                    if (selectId === 'preventpreroll' && preventprerollChoice) preventprerollChoice.destroy();
                    const ddl = $('#' + selectId);
                    ddl.empty().append('<option disabled value="">Select time</option>');
                    data.Entity.forEach(unit => {
                        ddl.append(`<option value="${unit.Id}" ${unit.Id === SelectedId ? "selected" : ""}>${unit.Name}</option>`);
                    });
                    if (selectId === 'fromMetadata') fromMetadataChoice = new Choices('#fromMetadata');
                    if (selectId === 'rollType') rollTypeChoice = new Choices('#rollType');
                    if (selectId === 'preventpreroll') preventprerollChoice = new Choices('#preventpreroll');
                } else {
                    Swal.fire("Failed", data.Message || "No Time Units Found", "error");
                }
            },
            error: function () {
                Swal.fire("Error", "Error while fetching time units", "error");
            }
        });
    }
    $(document).on('click', '.btnDisable', function () {
        EnableDisablePublisher($(this).data('id'), false);
    });
    $(document).on('click', '.btnEnable', function () {
        EnableDisablePublisher($(this).data('id'), true);
    });
    function EnableDisablePublisher(publisherId, isEnable) {
        const formData = new FormData();
        formData.append("id", publisherId);
        formData.append("isactive", isEnable);
        $.ajax({
            url: apiConnection + "api/PublisherApi/EnableDisablePublisher",
            type: 'POST',
            data: formData,
            contentType: false,
            processData: false,
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response?.StatusCode === 200) {
                    Swal.fire("Success", response.Message, "success");
                    GetAllPublishers();
                } else {
                    Swal.fire("Failed", response.Message || "Operation failed", "error");
                }
            },
            error: function () {
                Swal.fire("Error", "An error occurred while processing your request", "error");
            }
        });
    }

    $(document).on('click', '#btnSaveChanges', function () {
        const id = $(this).data('id') ?? 0;
        let formData = new FormData();
        formData.append('Id', id);
        formData.append('EnablePreRoll', $('input[name="EnablePreRoll"]:checked').val());
        formData.append('MaxPreRollDuration', $('#maxPreRollDuration').val());
        formData.append('MaxPreRollDurationUnitId', $('#rollType').val());
        formData.append('PreventAdditionalPreRolls', $('#preventAdditionalPreRolls').val());
        formData.append('PreventPreRollUnitId', $('#preventpreroll').val());
        formData.append('EnableMidRoll', $('input[name="EnableMidRoll"]:checked').val());
        formData.append('InitializationTypeId', $('#initializationType').val());
        formData.append('StartMetaDataText', $('#startmetaDataText').val());
        formData.append('StopMetaDataText', $('#stopmetaDataText').val());
        formData.append('FromMetadataUnitId', $('#fromMetadata').val());
        formData.append('StopSetDuration', $('#stopSetDuration').val());
        formData.append('PadStartTime', $('#padStartTime').val());
        formData.append('StationId', StationId);
        $.ajax({
            url: apiConnection + "api/PublisherApi/CreateOrUpdateInsertionConfiguration",
            type: 'POST',
            data: formData,
            contentType: false,
            processData: false,
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response?.StatusCode === 200) {
                    Swal.fire("Success", response.Message, "success");
                    GetInsertionConfiguration();
                } else {
                    Swal.fire("Failed", response.Message || "Operation failed", "error");
                }
            },
            error: function () {
                Swal.fire("Error", "An error occurred while processing your request", "error");
            }
        });
    });

    GetInsertionConfiguration();
    function GetInsertionConfiguration() {
        $.ajax({
            url: apiConnection + "api/PublisherApi/GetAdInsertionConfiguration?StationId=" + StationId,
            type: 'GET',
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response?.StatusCode === 200 && response.Entity) {
                    const config = response.Entity;
                    $('input[name="EnablePreRoll"][value="' + config.EnablePreRoll + '"]').prop('checked', true);
                    $('#maxPreRollDuration').val(config.MaxPreRollDuration);
                    $('#preventAdditionalPreRolls').val(config.PreventAdditionalPreRolls);
                    $('#startmetaDataText').val(config.StartMetaDataText ?? '');
                    $('#stopmetaDataText').val(config.StopMetaDataText ?? '');
                    $('#stopSetDuration').val(config.StopSetDuration);
                    $('#padStartTime').val(config.PadStartTime);
                    $('#btnSaveChanges').data('id', config.Id);
                    GetAllInitializationTypes(config.InitializationTypeId);
                    GetTimeUnits('rollType', config.MaxPreRollDurationUnitId);
                    GetTimeUnits('preventpreroll', config.PreventPreRollUnitId);
                    GetTimeUnits('fromMetadata', config.FromMetadataUnitId);
                    $('input[name="EnableMidRoll"][value="' + config.EnableMidRoll + '"]').prop('checked', true);
                    $('#padStart').text(config.FormMetadataUnitName);
                    $('#defaultStopSet').text(config.FormMetadataUnitName);
                }
            },
            error: function (response) {
                Swal.fire("Error", response.Message, "error");
            }
        });
    }

    function setupDragAndDrop() {
        const rows = document.querySelectorAll("#publisherTableBody tr");

        rows.forEach(row => {
            row.addEventListener('dragstart', function (e) {
                e.dataTransfer.setData('text/plain', this.rowIndex);
                this.classList.add('dragging');
            });
            row.addEventListener('dragend', function () {
                this.classList.remove('dragging');
            });
        });
        const tableBody = document.getElementById("publisherTableBody");
        tableBody.addEventListener('dragover', function (e) {
            e.preventDefault();
            const draggingRow = document.querySelector('.dragging');
            const rows = [...this.querySelectorAll('tr:not(.dragging)')];

            const nextRow = rows.find(row => {
                return e.clientY <= row.getBoundingClientRect().top + row.getBoundingClientRect().height / 2;
            });

            if (nextRow && draggingRow !== nextRow) {
                this.insertBefore(draggingRow, nextRow);
            } else if (!nextRow) {
                this.appendChild(draggingRow);
            }
        });
        tableBody.addEventListener('drop', function (e) {
            e.preventDefault();
        });
    }
    $(document).on('click', '.btnUpdate', function () {
        var Id = $(this).data('id');
        var channelId = $('#channelId').val();
        var publisherMetadata = $('#publisherMetadata').val();
        var formData = new FormData();
        formData.append('Id', Id);
        formData.append('ChannelId', channelId);
        formData.append('PublishersMetadata', publisherMetadata);
        formData.append('StationId', StationId);
        $.ajax({
            url: apiConnection + "api/PublisherApi/EditPublisher",
            type: 'POST',
            data: formData,
            contentType: false,
            processData: false,
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response?.StatusCode === 200) {
                    Swal.fire("Success", response.Message, "success");
                    $('#editPublisherModal').modal('hide');
                    GetAllPublishers();
                } else {
                    Swal.fire("Failed", response.Message || "Operation failed", "error");
                }
            },
            error: function () {
                Swal.fire("Error", "An error occurred while processing your request", "error");
            }
        });
    })
    $('#btnSaveOrder').on('click', function () {
        const formData = new FormData();

        $('#publisherTableBody tr').each(function (index) {
            const publisherId = $(this).data('id');
            if (publisherId) {
                formData.append(`Publishers[${index}].Id`, publisherId);
                formData.append(`Publishers[${index}].Order`, index + 1);
            }
        });

        $.ajax({
            url: apiConnection + "api/PublisherApi/UpdatePublisherOrder",
            method: "POST",
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            processData: false,
            contentType: false,
            data: formData,
            success: function (response) {
                console.log(response)
                if (response && response.StatusCode === 200) {
                    Swal.fire("Success", response.Message, "success");
                } else {
                    Swal.fire("Failed", response.Message, "error");
                }
            },
            error: function (response) {
                Swal.fire("Error", response.Message, "error");
            }
        });
    });


});
