$(document).ready(function () {
    $('#timeSlotsList').DataTable({
        scrollX: true
    });
    $(document).on('change', '#preRollCheck', function () {
        $('#preRollTime').prop('disabled', !this.checked);
    });

    $(document).on('change', '#midRollCheck', function () {
        $('#midRollTime').prop('disabled', !this.checked);
    });

    $(document).on('change', '#postRollCheck', function () {
        $('#postRollTime').prop('disabled', !this.checked);
    });
    
});