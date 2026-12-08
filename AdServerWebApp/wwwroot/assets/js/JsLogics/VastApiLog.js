let apiLogTable;
let apiLogChart;

$(document).ready(function () {
    const apiConnection = getAPIConnection(); // Replace with actual API base URL
    const jwtToken = localStorage.getItem('Token');

    // Initialize DataTable
    apiLogTable = $('#tblVastApiLog').DataTable({
        scrollX: true,
        columns: [
            {
                data: null,
                title: 'Sr. No.',
                render: (data, type, row, meta) => meta.row + 1
            },
            { data: 'id', title: 'Request Id' },
            { data: 'statusCode', title: 'Status Code' },
            { data: 'requestDateTime', title: 'Request Time' },
            { data: 'responseDateTime', title: 'Response Time' },
            { data: 'executionTimeMs', title: 'Execution Time (ms)' },
            { data: 'vastVersion', title: 'Vast Version' },
            {
                data: 'isValid',
                title: 'Valid',
                render: (data) => data ? '✔️' : '❌',
                className: 'text-center'

                //data: 'isValid',
                //title: 'Valid',
                //render: (data) => data ? 'Yes' : 'No',
                //className: 'text-center'
            }
        ]
    });

    const ctx = document.getElementById('apiLogChart').getContext('2d');

    // Gradient fill for line background
    const gradient = ctx.createLinearGradient(0, 0, 0, 400);
    gradient.addColorStop(0, 'rgba(0, 123, 255, 0.4)');
    gradient.addColorStop(1, 'rgba(0, 123, 255, 0.05)');

    apiLogChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [], // Will hold "00:00" to "23:00"
            datasets: [{
                label: 'Number of Requests',
                data: [],
                backgroundColor: gradient, // Area fill
                borderColor: 'rgba(0, 123, 255, 1)', // Line color
                borderWidth: 2,
                tension: 0.4, // Smooth curve
                fill: true,
                pointRadius: 4,
                pointHoverRadius: 6,
                pointBackgroundColor: 'rgba(0, 123, 255, 1)',
                pointHoverBackgroundColor: 'white',
                pointBorderColor: 'white',
                pointHoverBorderColor: 'rgba(0, 123, 255, 1)'
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    display: true,
                    labels: {
                        color: 'white'
                    }
                },
                title: {
                    display: true,
                    text: 'Requests Count by Hour (for a Date)',
                    color: 'white',
                    font: {
                        size: 16
                    }
                },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: 'white',
                    bodyColor: 'white',
                    borderColor: 'rgba(0,123,255,0.5)',
                    borderWidth: 1
                }
            },
            interaction: {
                mode: 'nearest',
                axis: 'x',
                intersect: false
            },
            scales: {
                x: {
                    ticks: {
                        color: 'white'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    }
                },
                y: {
                    beginAtZero: true,
                    precision: 0,
                    ticks: {
                        color: 'white',
                        stepSize: 1,
                        callback: function (value) {
                            return Number.isInteger(value) ? value : null;
                        }
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    }
                }
            }
        }
    });

    // On page load
    const todayStr = new Date().toISOString().split('T')[0];
    $('#logDate').val(todayStr);
    loadApiLogData(todayStr);

    // On date change
    $('#logDate').on('change', function () {
        const selectedDate = this.value;
        loadApiLogData(selectedDate);
    });

    async function loadApiLogData(dateStr) {
        try {
            const url = new URL(`${apiConnection}api/VastApi/GetAllVastApiLogs`);
            if (dateStr) {
                url.searchParams.append("date", dateStr);
            }

            const response = await fetch(url.toString(), {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${jwtToken}`
                }
            });

            if (!response.ok) throw new Error("Failed to load API log data");

            const result = await response.json();
            const logs = result.Entity || [];

            const formattedLogs = logs.map(item => ({
                id: item.Id,
                statusCode: item.StatusCode,
                // Keep original ISO date for processing
                requestDateTimeRaw: item.RequestDateTime,
                responseDateTimeRaw: item.ResponseDateTime,
                // Add formatted date for display
                requestDateTime: formatDateTime(item.RequestDateTime),
                responseDateTime: formatDateTime(item.ResponseDateTime),
                executionTimeMs: item.ExecutionTimeMs,
                vastVersion: item.VastVersion || '-',
                isValid: item.IsValid
            }));

            // Update DataTable
            apiLogTable.clear().rows.add(formattedLogs).draw();
            document.getElementById('totalRequests').textContent = `Total Requests: ${formattedLogs.length}`;
            // Update Chart with hourly data
            updateChartByHour(formattedLogs);

        } catch (error) {
            console.error("Error loading API logs:", error);
            Swal.fire("Error", "Failed to load API log data.", "error");
        }
    }

    function updateChartByHour(logs) {
        const counts = groupLogsByHour(logs);

        // Create labels like "00:00", "01:00", ..., "23:00"
        const labels = [];
        const data = [];

        for (let h = 0; h < 24; h++) {
            labels.push(h.toString().padStart(2, '0') + ':00');
            data.push(counts[h]);
        }

        apiLogChart.data.labels = labels;
        apiLogChart.data.datasets[0].data = data;
        apiLogChart.update();
    }

    function groupLogsByHour(logs) {
        // Create an object to hold counts per hour (0-23)
        const counts = {};

        // Initialize all hours with zero count
        for (let h = 0; h < 24; h++) {
            counts[h] = 0;
        }

        logs.forEach(log => {
            if (!log.requestDateTime || log.requestDateTime === '-') return;
            const date = new Date(log.requestDateTimeRaw);
            if (isNaN(date.getTime())) return;

            const hour = date.getHours();
            counts[hour] = (counts[hour] || 0) + 1;
        });

        return counts;
    }
    function parseCustomDateString(str) {
        const [datePart, timePart] = str.split(', ');
        const [day, month, year] = datePart.split('/');
        const [time, meridian] = timePart.split(' ');
        let [hours, minutes, seconds] = time.split(':');

        hours = parseInt(hours);
        if (meridian.toLowerCase() === 'pm' && hours !== 12) hours += 12;
        if (meridian.toLowerCase() === 'am' && hours === 12) hours = 0;

        const isoString = `${year}-${pad(month)}-${pad(day)}T${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
        return new Date(isoString);
    }

    function pad(val) {
        return val.toString().padStart(2, '0');
    }

    function formatDateTime(dateStr) {
        if (!dateStr) return '-';
        const date = new Date(dateStr);
        return isNaN(date.getTime()) ? '-' : date.toLocaleString();
    }

    //export button operations
    // Helper: Convert table data to CSV string
    function convertTableToCSV() {
        const headers = [];
        $('#tblVastApiLog thead th').each(function () {
            headers.push($(this).text().trim());
        });

        const rows = apiLogTable.rows().data().toArray();

        const csvRows = [];
        csvRows.push(headers.join(','));

        rows.forEach(row => {
            const rowData = [
                // Sr. No. (use row index + 1)
                rows.indexOf(row) + 1,
                row.id,
                row.statusCode,
                row.requestDateTime,
                row.responseDateTime,
                row.executionTimeMs,
                row.vastVersion,
                row.isValid ? 'Yes' : 'No' // Valid as Yes/No
            ];
            // Escape any commas in values
            csvRows.push(rowData.map(field => `"${field}"`).join(','));
        });

        return csvRows.join('\r\n');
    }

    // CSV Export button click
    $('#btnExportCsv').on('click', function () {
        const csv = convertTableToCSV();
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = `VastApiLog_${$('#logDate').val() || 'all'}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    });

    $('#btnExportExcel').on('click', exportStyledExcel);
    
    function exportStyledExcel() {
        const rows = apiLogTable.rows().data().toArray();

        const headers = [
            { label: "Sr. No.", key: null },
            { label: "Request ID", key: "id" },
            { label: "Status Code", key: "statusCode" },
            { label: "Request Date Time", key: "requestDateTime" },
            { label: "Response Date Time", key: "responseDateTime" },
            { label: "Execution Time (ms)", key: "executionTimeMs" },
            { label: "Vast Version", key: "vastVersion" },
            { label: "Valid", key: "isValid" }
        ];

        let xml = `<?xml version="1.0"?>
    <?mso-application progid="Excel.Sheet"?>
    <Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
              xmlns:o="urn:schemas-microsoft-com:office:office"
              xmlns:x="urn:schemas-microsoft-com:office:excel"
              xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
              xmlns:html="http://www.w3.org/TR/REC-html40">
        <Styles>
            <Style ss:ID="HeaderStyle">
                <Font ss:Bold="1" ss:Color="#FFFFFF" ss:Size="10"/>
                <Interior ss:Color="#4F81BD" ss:Pattern="Solid"/>
                <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>
                <Borders>
                    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
                    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
                    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
                    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
                </Borders>
            </Style>
            <Style ss:ID="DataStyle">
                <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>
                <Borders>
                    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
                    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
                    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
                    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#000000"/>
                </Borders>
            </Style>
        </Styles>

        <Worksheet ss:Name="VastApiLog">
        <Table ss:DefaultColumnWidth="100" ss:DefaultRowHeight="25">
            <Column ss:AutoFitWidth="1" ss:Width="40"/>`;

        // Auto-generate columns (after Sr. No.)
        for (let i = 1; i < headers.length; i++) {
            xml += `<Column ss:AutoFitWidth="1" ss:Width="120"/>`;
        }

        // Header Row
        xml += `<Row ss:StyleID="HeaderStyle">`;
        headers.forEach(h => {
            xml += `<Cell><Data ss:Type="String">${h.label}</Data></Cell>`;
        });
        xml += `</Row>`;

        // Data Rows
        rows.forEach((row, idx) => {
            xml += `<Row ss:StyleID="DataStyle">`;
            headers.forEach((h, colIdx) => {
                let value;

                if (colIdx === 0) {
                    value = idx + 1; // Sr. No.
                    xml += `<Cell><Data ss:Type="Number">${value}</Data></Cell>`;
                } else {
                    value = row[h.key];
                    if (h.key === "isValid") {
                        value = value ? 'Yes' : 'No';
                        xml += `<Cell><Data ss:Type="String">${value}</Data></Cell>`;
                    } else if (typeof value === "number") {
                        xml += `<Cell><Data ss:Type="Number">${value}</Data></Cell>`;
                    } else {
                        xml += `<Cell><Data ss:Type="String">${value ?? ''}</Data></Cell>`;
                    }
                }
            });
            xml += `</Row>`;
        });

        xml += `</Table></Worksheet></Workbook>`;

        const blob = new Blob([xml], { type: "application/vnd.ms-excel" });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = `VastApiLog_${$('#logDate').val() || 'all'}.xls`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // Export to PDF (minimal: opens a new tab with plain table for printing/saving as PDF)
    $('#btnExportPdf').on('click', async function () {
        const rows = apiLogTable.rows().data().toArray();
        if (!rows.length) {
            Swal.fire('No Data', 'No data to export.', 'warning');
            return;
        }

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        // Title
        doc.setFontSize(16);
        doc.text("VAST API Logs", 105, 15, null, null, "center");

        // Define table columns and rows
        const head = [[
            "Sr. No.", "Request Id", "Status Code",
            "Request Time", "Response Time",
            "Execution Time (ms)", "Vast Version", "Valid"
        ]];

        const body = rows.map((row, index) => [
            index + 1,
            row.id,
            row.statusCode,
            row.requestDateTime,
            row.responseDateTime,
            row.executionTimeMs,
            row.vastVersion,
            row.isValid ? "Yes" : "No"
        ]);

        // AutoTable
        doc.autoTable({
            startY: 25,
            head: head,
            body: body,
            styles: { halign: 'center' },
            headStyles: { fillColor: [22, 160, 133] } // teal
        });

        // Save the PDF
        doc.save("VAST_API_Logs.pdf");
    });

    // Print button click
    $('#btnPrint').on('click', function () {
        const printWindow = window.open('', '', 'height=600,width=900');
        printWindow.document.write('<html><head><title>VAST API Logs</title>');
        printWindow.document.write('<style>table {width: 100%; border-collapse: collapse;} th, td {border: 1px solid #ddd; padding: 8px; text-align:center;} th {background-color: #f2f2f2;}</style>');
        printWindow.document.write('</head><body >');
        printWindow.document.write('<h2>VAST API Logs</h2>');
        printWindow.document.write(document.getElementById('tblVastApiLog').outerHTML);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
        printWindow.close();
    });

});
