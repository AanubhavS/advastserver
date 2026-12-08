let episodeTable;

$(document).ready(function () {
    const apiConnection = getAPIConnection();
    const jwtToken = localStorage.getItem('Token');

    const showId = new URLSearchParams(window.location.search).get('showId');
    if (showId) {
        initDataTable();
        fetchEpisodes(showId);
    }

    // Select all episodes
    $(document).on('change', '#selectAllEpisode', function () {
        $('.allEpisode').prop('checked', this.checked);
    });

    // Delete episode
    window.deleteEpisode = async function (id) {
        const result = await Swal.fire({
            title: "Are you sure?",
            text: "You won't be able to revert this!",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Yes, delete it!",
            confirmButtonColor: "#d33",
            cancelButtonText: "Cancel"
        });

        if (result.isConfirmed) {
            try {
                const response = await fetch(apiConnection + "api/GeneralTaskApi/DeleteEpisode?Id=" + id, {
                    method: "POST",
                    headers: {
                        "Authorization": "Bearer " + jwtToken
                    }
                });

                if (!response.ok) throw new Error("Deletion failed");

                Swal.fire("Deleted!", "Episode deleted successfully!", "success");
                fetchEpisodes(showId); // reload list
            } catch (error) {
                Swal.fire("Error", "Something went wrong. Please try again.", "error");
            }
        }
    };


    // Edit episode
    window.editEpisode = function (id) {
        window.location.href = '/MediaManager/AddMediaFiles/' + id;
    };
});

function initDataTable() {
    if ($.fn.DataTable.isDataTable('#tblEpisodeLists')) {
        $('#tblEpisodeLists').DataTable().clear().destroy(); // Destroy the existing instance
    }

    episodeTable = $('#tblEpisodeLists').DataTable({
        scrollX: true,
        columns: [
            { data: 'checkbox', orderable: false, width: "30px" },
            { data: 'title', width: "30%" },
            { data: 'user', className: "text-center", width: "10%" },
            { data: 'status', className: "text-center", width: "10%" },
            { data: 'type', className: "text-center", width: "10%" },
            { data: 'date', className: "text-center", width: "10%" },
            { data: 'downloads', className: "text-center", width: "10%" },
            { data: 'action', orderable: false, className: "text-center", width: "20%" }
        ]
    });
}

async function fetchEpisodes(showId) {
    const apiConnection = getAPIConnection();
    const jwtToken = localStorage.getItem('Token');

    try {
        const response = await fetch(apiConnection + "api/GeneralTaskApi/GetEpisodesByShowId?showId=" + showId, {
            headers: {
                "Authorization": "Bearer " + jwtToken
            }
        });

        if (!response.ok) throw new Error("Failed to fetch episodes");

        const result = await response.json();
        const episodeList = result.Entity;

        if (Array.isArray(episodeList)) {
            bindEpisodesToTable(episodeList);
        } else {
            console.warn("Unexpected response format. 'Entity' is not a list.");
        }
    } catch (error) {
        Swal.fire("Success", "Error fetching episode data.", "success")
        console.error(error);
    }
}

function bindEpisodesToTable(episodes) {
    const rows = episodes.map(episode => {
        const statusBadge = `<span class="badge">${episode.Status}</span>`;
        const typeBadge = `<span class="badge bg-light text-dark border">Public</span>`;
        const actionButtons = `
            <button class="btn btn-outline-secondary btn_icon btn-edit-user" onclick="editEpisode(${episode.Id})" title="Edit">
                <i class="bi bi-pencil-square"></i>
            </button>
            <button class="btn btn-outline-secondary btn_icon btn-delete-user" onclick="deleteEpisode(${episode.Id})" title="Delete">
                <i class="bi bi-trash"></i>
            </button>
        `;

        return {
            checkbox: `<input type="checkbox" class="allEpisode" data-id="${episode.Id}" />`,
            title: episode.Title,
            user: "Admin", // hardcoded user
            status: statusBadge,
            type: typeBadge,
            date: episode.Date,
            downloads: 0, // hardcoded
            action: actionButtons
        };
    });

    episodeTable.clear().rows.add(rows).draw();
}
