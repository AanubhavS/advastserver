let campaignTable;
$(document).ready(function () {
    const apiConnection = getAPIConnection(); // Your base API URL
    const jwtToken = localStorage.getItem('Token');
    const UserId = localStorage.getItem('UserId');
    const loginrole = localStorage.getItem('LoginFrom');
  
    let selectedStationId = [];
    // Initialize DataTable with scroll
    campaignTable = $('#tblCampaignSettingList').DataTable({
        scrollX: true,
        columns: [
            { data: 'srNo' },
            { data: 'campaignName' },
            { data: 'clientName' },
            { data: 'startDate' },
            { data: 'expirationDate' },
            { data: 'impressions' },
            { data: 'status' },
            {
                data: 'action', orderable: false, className: "text-center", width: "15%",
                render: function (data, type, row) {
                    return `
                         <button class="btn btn-outline-secondary btn_icon edit-btn" data-id="${row.id}">
                            <i class="bi bi-pencil"></i>
                         </button>
                         <button class="btn btn-outline-secondary btn_icon delete-btn" data-id="${row.id}">
                            <i class="bi bi-trash"></i>
                         </button>
                    `;
                }
            }
        ]
    });
    if (loginrole == 'Station Admin' || loginrole == 'Group Admin') {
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
                    loadCampaignData();
                }
            },
            error: function (error) {
                console.error(error.Message);
            }
        })
    }
    else {
        loadCampaignData();
    }

    async function loadCampaignData() {
        var selectedIds = Array.isArray(selectedStationId) ? selectedStationId : [selectedStationId];
        try {
            const response = await fetch(`${apiConnection}api/Campaign/GetAll`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json', 
                    'Authorization': `Bearer ${jwtToken}`
                },
                body: JSON.stringify(selectedIds) // ✅ correct way to send POST body
            });

            if (!response.ok) throw new Error("Failed to load campaigns");

            const result = await response.json();
            const campaignList = result.Entity;
            const today = new Date();

            if (Array.isArray(campaignList) && campaignList.length > 0) {
                const formatted = campaignList.map((item, index) => {
                    const expirationDate = item.ExpirationDate ? new Date(item.ExpirationDate) : null;
                    const isExpired = expirationDate && expirationDate < today;

                    return {
                        srNo: index + 1,
                        id: item.Id,
                        campaignName: item.CampaignName,
                        clientName: item.ClientName,
                        startDate: formatDate(item.StartDate),
                        expirationDate: formatDate(item.ExpirationDate),
                        impressions: item.Impressions,
                        status: !item.IsActive || isExpired ? 'Expired' : 'Active'
                    };
                });

                campaignTable.clear().rows.add(formatted).draw();
            } else {
                campaignTable.clear().draw();  // Clear table if no data
                console.warn("No campaign data found.");
            }
        } catch (error) {
            console.error("Error loading campaigns:", error);
            Swal.fire("Error", "Failed to load campaign data.", "error");
        }
    }

    // Date formatter
    function formatDate(dateStr) {
        if (!dateStr) return '-';
        const date = new Date(dateStr);
        return isNaN(date.getTime()) ? '-' : date.toLocaleDateString();
    }

    // Edit button handler
    $(document).on('click', '.edit-btn', function () {
        const id = $(this).data('id');
        window.location.href = `/Home/AddCampaignSettings?id=${id}`;
    });

    // Delete button handler
    $(document).on('click', '.delete-btn', async function () {
        const id = $(this).data('id');

        const result = await Swal.fire({
            title: 'Are you sure?',
            text: 'You won’t be able to revert this!',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Yes, delete it!',
            cancelButtonText: 'Cancel',
            confirmButtonColor: '#d33'   // red
        });

        if (!result.isConfirmed) return;

        try {
            const response = await fetch(
                `${apiConnection}api/Campaign/DeleteCampaign?id=${id}`, // id in query-string
                {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${jwtToken}`
                    }
                });

            if (!response.ok) throw new Error("Deletion failed");

            await Swal.fire("Deleted!", "Campaign has been deleted.", "success");
            loadCampaignData();   // refresh the list
        } catch (err) {
            Swal.fire("Error", "Failed to delete the campaign. Please try again.", "error");
        }
    });

    // Add Campaign button
    $('#AddCampaign').click(function () {
        window.location.href = "/Home/AddCampaignSettings";
    });
});
