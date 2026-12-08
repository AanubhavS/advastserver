$(document).ready(function () {
    debugger;
    const apiConnectionLayout = getAPIConnection();
    const constUserRolesLayout = JSON.parse(localStorage.getItem('UserRoles'));
    const constLoginFromLayout = localStorage.getItem('LoginFrom');
    const constUserNameLayout = localStorage.getItem('UserName');
    const mobileConnection = getMobileAPIConnection();
    const UserId = localStorage.getItem('UserId');
    const jwtToken = localStorage.getItem('Token');
    let stationId;
    if (constLoginFromLayout == "Admin") {
        $('.ShowForAdmin').removeClass('d-none');
        $('.ShowForAdminOnly').removeClass('d-none');
    }
    else if ( constLoginFromLayout == "Group Admin" || constLoginFromLayout == "Station Admin"){
        $('.ShowForAdmin').removeClass('d-none');
    }
    else {
        $('.ShowForUser').removeClass('d-none');
            $('.ShowForWabcUser').removeClass('d-none');
        
    }
    let jwtTokenLayout = localStorage.getItem('Token');

    if (!jwtTokenLayout) {
        window.location.href = "/admin/login";
        return;
    }
    $(document).on('click', '#menuShowDashboard', function () {
        if (constUserNameLayout == "WABC" || constUserNameLayout == "Vikk1i@AdServer" || constLoginFromLayout == "User") {
            location.href = "/home/showdashboard";
        } else if (constLoginFromLayout == "Admin") {
            location.href = "/home/dashboard";
        }
    });
    //GetStationId();


    if (constLoginFromLayout == 'Station Admin' || constLoginFromLayout == 'User') {
        $.ajax({
            url: apiConnectionLayout + 'api/Campaign/GetSelectedStation?userId=' + UserId,
            method: 'GET',
            headers: {
                'Authorization': 'Bearer ' + jwtToken
            },
            success: function (response) {
                console.log(response);
                stationId = response.Entity[0];
                getlogo();
            },
            error: function (error) {
                console.error(error.Message);
            }
        })
    }
    function getlogo() {

        const selectedId = stationId;

        $.ajax({

            url: mobileConnection + 'api/OpenAccess/GetChannelDetailByIdWeb',

            type: 'POST',

            contentType: 'application/json',

            data: JSON.stringify({ ID: selectedId }),

            success: function (response) {

                const defaultLogo = '/assets/img/logo-lg-white.png';

                if (response && response.Status == 200 && response.Details.LogoUrl) {

                    const $logoImg = $('.logoimage');

                    $logoImg.attr('src', response.Details.LogoUrl);

                    $logoImg.on('error', function () {

                        $(this).attr('src', defaultLogo);

                    });

                    $('.titleimage').attr('href', response.Details.LogoUrl);

                } else {

                    $('.logoimage').attr('src', defaultLogo);

                    $('.titleimage').attr('href', defaultLogo);

                }

            },

            error: function (xhr) {

                console.error("Error fetching channel details:", xhr.responseJSON || xhr.responseText);

                $('.logoimage').attr('src', '/assets/img/logo-lg-white.png');

                $('.titleimage').attr('href', '/assets/img/logo-lg-white.png');

            }

        });

    }


    //function GetStationId() {
    //    $.ajax({
    //        url: mobileConnection + "api/OpenAccess/GetStationId?ChannelName=WABC",
    //        type: 'GET',
    //        headers: {
    //            "Authorization": "Bearer " + jwtTokenLayout
    //        },
    //        success: function (response) {
    //            if (response && response.StatusCode == 200) {
    //                stationId = response.Details;
    //            }
    //            else {
    //                $('#CampaignsStatus').removeClass('bg-success').addClass('bg-danger');
    //            }
    //        },
    //        error: function (response) {
    //            console.error(response.Message);
    //        }
    //    })
    //}
    $(".togglePassword").on("click", function () {
        const inputActive = $(this).siblings('input').prop("type");
        if (inputActive == "password") {
            $(this).siblings('input').prop('type', 'text');
            $(this).toggleClass("bi-eye-slash");
            $(this).toggleClass("bi-eye");
        } else {
            $(this).siblings('input').prop('type', 'password');
            $(this).toggleClass("bi-eye-slash");
            $(this).toggleClass("bi-eye");
        }
    });

    $("#HeaderUserName").text(localStorage.getItem('UserName'));

    $('#jump-to-dashboard').click(function () {
        if (constLoginFromLayout == "Admin") {
            window.location.href = "/Home/maindashboard";        }
        else if (constLoginFromLayout == "Group Admin" || constLoginFromLayout == "Station Admin") {
            window.location.href = "/Home/maindashboard";
        }
        else {
            window.location.href = "/Home/streamdashboard";
        }
    });
    $('#menuStationClock').click(function () {
        localStorage.setItem('EditStationId', stationId);
        //window.location.href = "/home/clockstation";
        if (constLoginFromLayout == "Admin" || constLoginFromLayout == "Group Admin") {
            window.location.href = "/Home/stationclocklist";
        } else {
            localStorage.setItem('EditStationId', stationId);
            window.location.href = "/home/clockstation";
        }
    });
    $("#btnLogout").click(function () {
        var loginLocation = "/admin/login"
        if (constLoginFromLayout == "Admin") {
            loginLocation = "/admin/Login"
        }
        if (!jwtTokenLayout) {
            window.location.href = loginLocation;
            return;
        }
        $.ajax({
            url: apiConnectionLayout + "api/AuthApi/Logout",
            type: "GET",
            headers: {
                "Authorization": "Bearer " + jwtTokenLayout
            },
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    localStorage.clear();
                    sessionStorage.clear();
                    window.location.href = loginLocation;
                } else {
                    localStorage.clear();
                    sessionStorage.clear();
                    window.location.href = loginLocation;
                }
            },
            error: function (error) {
                localStorage.clear();
                sessionStorage.clear();
                window.location.href = loginLocation;
            }
        });
    });
});