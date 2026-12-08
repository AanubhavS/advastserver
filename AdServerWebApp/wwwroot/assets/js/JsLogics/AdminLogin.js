$(document).ready(function () {
    debugger;
    const apiConnection = getAPIConnection();
    // Clear any existing session or local storage
    localStorage.clear();
    sessionStorage.clear();
    $("#frmAdminLogin").submit(function (e) {
        e.preventDefault();

        var username = $("#SecureName").val();
        var password = $("#SecurePass").val();

        if (!username || !password) {
            Swal.fire("Warning", "Username and Password are required.", "warning")
            return;
        }
        var formData = new FormData();
        formData.append('Email', username);
        formData.append('Password', password);
        $.ajax({
            url: apiConnection + "api/AuthApi/AuthenticateAdmin",
            type: "POST",
            data: formData,
            contentType: false,
            processData: false,
            success: function (response) {
                if (response && response.StatusCode === 200) {
                    localStorage.setItem('UserId', response.Entity.Id);
                    localStorage.setItem('UserName', response.Entity.UserName);
                    localStorage.setItem('UserRoles', JSON.stringify(response.Entity.Roles));
                    localStorage.setItem('Token', response.Entity.JwToken);
                    localStorage.setItem('LoginFrom', response.Entity.LoginFrom);
                    if (response.Entity.LoginFrom == "Admin" || response.Entity.LoginFrom == "Group Admin" || response.Entity.LoginFrom == "Station Admin") {
                        window.location.href = "/home/maindashboard";
                    } else {
                        window.location.href = "/home/streamdashboard";
                    }
                } else {
                    Swal.fire("Error", response.Message, "error")
                }
            },
            error: function (error) {
                console.warn(error.responseJSON.Message)
                Swal.fire("Error", error.responseJSON.Message, "error")
            }
        });
    });
});