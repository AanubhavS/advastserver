$(document).ready(function () {
    const today = new Date();
    const currentMonth = today.toLocaleString('default', { month: 'short' });
    const currentYear = today.getFullYear();

    // Create a copy of the current date for calculations
    const lastMonthDate = new Date(today.getFullYear(), today.getMonth() - 1);
    const lastMonth = lastMonthDate.toLocaleString('default', { month: 'short' });
    const lastYear = lastMonthDate.getFullYear();

    const slastMonthDate = new Date(today.getFullYear(), today.getMonth() - 2);
    const slastMonth = slastMonthDate.toLocaleString('default', { month: 'short' });
    const slastYear = slastMonthDate.getFullYear();

    const dropdownItems = [
        { label: "Last 30 days", value: "Last 30 days" },
        { label: `${lastMonth} ${lastYear}`, value: `${lastMonth} ${lastYear}` },
        { label: `${slastMonth} ${slastYear}`, value: `${slastMonth} ${slastYear}` },
        { label: "All time", value: "All time" }
    ];

   


    dropdownItems.forEach(item => {
        $("#dynamicDropdown").append(`<li><a class='dropdown-item dropdown-click' style='color:#f3f8fd' href='#' data-value='${item.value}'>${item.label}</a></li>`);
    });

    $("#dynamicDropdown").append(`
            <li>
                <div class="dropdown-item inline-dropdowns">
                    <select id="fromMonthDropdown" class="form-select selectClass"></select>
                    <select id="toMonthDropdown" class="form-select selectClass"></select>
                    
                </div>
            </li>
        `);
    
    const months = [];
    for (let i = 0; i < 24; i++) {
        const monthDate = new Date(currentYear, today.getMonth() - i);
        const monthYear = `${monthDate.toLocaleString('default', { month: 'short' })} ${monthDate.getFullYear()}`;
        months.push(monthYear);
        $("#fromMonthDropdown").append(`<option value="${monthYear}">${monthYear}</option>`);
    }

    // Set initial value for fromMonthDropdown
    $("#fromMonthDropdown").val(months[0]);

    // Function to populate the toMonthDropdown
    function updateToDropdown(selectedFromMonth) {
        const selectedIndex = months.indexOf(selectedFromMonth);
        $("#toMonthDropdown").empty(); // Clear existing options

        // Populate toMonthDropdown with months up to the selected month
        for (let i = selectedIndex; i >= 0; i--) {
            $("#toMonthDropdown").append(`<option value="${months[i]}">${months[i]}</option>`);
        }
    }

    // Initialize toMonthDropdown based on initial fromMonthDropdown value
    updateToDropdown($("#fromMonthDropdown").val());

    // Event listener for fromMonthDropdown change
    $("#fromMonthDropdown").on("change", function () {
        const selectedFromMonth = $(this).val();
        updateToDropdown(selectedFromMonth);
    });

    
    $("#dynamicDropdown").append(`
            <li>
                <div class="dropdown-item inline-dropdowns">
                  
                    <button id="applyButton" class="btn btn-sm btn-primary w-50" style="padding:0 !important">Apply</button>
                </div>
            </li>
        `);
    
});