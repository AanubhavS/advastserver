$(document).ready(function () {
    localStorage.setItem('monetizeEditId','');
    const apiConnection = getAPIConnection();
    const jwtToken = localStorage.getItem('Token');
    $('.monetizeTable').DataTable({
        scrollX: true
    });
    GetAllMonetizeServer();
    function GetAllMonetizeServer() {
        $.ajax({
            url: apiConnection + "api/MonetizeApi/GetMonetize",
            type: 'GET',
            headers: {
                "Authorization": "Bearer " + jwtToken
            },
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    var monetizelist = response.Entity || [];
                    if ($.fn.DataTable.isDataTable('.monetizeTable')) {
                        currentPageIndex = $('.monetizeTable').DataTable().page.info().page;
                        $('.monetizeTable').DataTable().destroy();
                    }
                    $('#monetizeTableBody').empty();

                    if (monetizelist.length > 0) {
                        for (var i = 0; i < monetizelist.length; i++) {
                            var monetize = monetizelist[i];
                            var newRow = `
                            <tr>
                                <td>${i + 1}</td>
                                <td>${monetize.Name}</td>
                                <td>${monetize.Advertiser}</td>
                                <td>${monetize.Budgets}</td>
                                <td>${monetize.Audience}</td>
                                <td>
                                    <button class="btn btn-sm btn-outline-secondary btn_icon btn-edit-row" data-id="${monetize.Id}" data-bs-toggle="tooltip" title="Edit">
                                        <i class="bi bi-pencil-square"></i>
                                    </button>
                                   
                                </td>
                            </tr>
                        `;
                            $('#monetizeTableBody').append(newRow);
                        }
                        $('.monetizeTable').DataTable({
                            scrollX: true
                        }).page(currentPageIndex).draw(false);
                    }
                    else {
                        var newRow = `
                            <tr class="text-center">
                               <td colspan="6" > No Data Found</td>
                            </tr>
                        `;
                        $('#monetizeTableBody').append(newRow);
                    }
                } else {
                    Swal.fire("Error", response?.Message || "Unknown error", "error");
                }
            },
            error: function () {
                Swal.fire("Error", "Failed to fetch stream servers.", "error");
            }
        });
    }
    $(document).on('click', '.btn-edit-row', function () {
        var clickedId = $(this).data('id');
        localStorage.setItem('monetizeEditId', clickedId);
        window.location.href = '/MediaManager/Monetize';
    });
})