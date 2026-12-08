$(document).ready(function () {
    debugger;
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
});