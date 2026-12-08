$(document).ready(function () {
    const apiConnection = getAPIConnection();
    const jwtToken = localStorage.getItem("Token");

    // Load stream server list on page load
    loadStreamServers();

    function loadStreamServers() {
        $("#tblStreamServerListBody").html(`<tr class="text-center"><td colspan="7">Loading...</td></tr>`);

        $.ajax({
            url: apiConnection + "api/GeneralTaskApi/GetMountPointsAll", 
            type: "GET",
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                $("#tblStreamServerListBody").empty();

                if (response && response.Entity && response.Entity.length > 0) {
                    response.Entity.forEach((server, idx) => {
                        var row = `
                            <tr>
                                <td>${idx + 1}</td>
                                <td>${server.ServerName || "-"}</td>
                                <td>${server.MountPoint || "-"}</td>
                                <td>${server.Port || "-"}</td>
                                <td>${server.Password || "-"}</td>
                                <td>${server.Cid || "-"}</td>
                                <td>${server.Listeners || 0}</td>
                            </tr>`;
                        $("#tblStreamServerListBody").append(row);
                    });
                } else {
                    $("#tblStreamServerListBody").html(`<tr class="text-center"><td colspan="7">No Data available</td></tr>`);
                }
            },
            error: function () {
                $("#tblStreamServerListBody").html(`<tr class="text-center"><td colspan="7">Error loading data</td></tr>`);
            }
        });
    }

    $(document).ready(function () {
        const apiConnection = getAPIConnection();
        const jwtToken = localStorage.getItem("Token");

        loadStreamServers();

        function loadStreamServers() {
            $("#tblStreamServerListBody").html(`<tr class="text-center"><td colspan="7">Loading...</td></tr>`);

            $.ajax({
                url: apiConnection + "api/GeneralTaskApi/GetMountPointsAll",
                type: "GET",
                headers: {
                    "Authorization": "Bearer " + jwtToken
                },
                success: function (response) {
                    $("#tblStreamServerListBody").empty();

                    if (response && response.Entity && response.Entity.length > 0) {
                        response.Entity.forEach((server, idx) => {
                            var row = `
                            <tr>
                                <td>${idx + 1}</td>
                                <td>${server.ServerName || "-"}</td>
                                <td>${server.MountPoint || "-"}</td>
                                <td>${server.Port || "-"}</td>
                                <td>${server.Password || "-"}</td>
                                <td>${server.Cid || "-"}</td>
                                <td>${server.Listeners || 0}</td>
                            </tr>`;
                            $("#tblStreamServerListBody").append(row);
                        });
                    } else {
                        $("#tblStreamServerListBody").html(`<tr class="text-center"><td colspan="7">No Data available</td></tr>`);
                    }

                    $("#tblStreamServerList").DataTable({
                        destroy: true,
                        scrollX: true,
                        searching: true,
                        paging: true,
                        ordering: true
                    });
                },
                error: function () {
                    $("#tblStreamServerListBody").html(`<tr class="text-center"><td colspan="7">Error loading data</td></tr>`);
                }
            });
        }
    });
});
