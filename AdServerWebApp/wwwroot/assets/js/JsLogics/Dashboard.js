$(document).ready(function () {
    const labels = ["Jan '23", "Feb '23", "Mar '23", "Apr '23", "May '23", "Jun '23"];

    const lineCtx = document.getElementById('lineChart').getContext('2d');
    const barCtx = document.getElementById('barChart').getContext('2d');

    // Line Chart
    const lineChart = new Chart(lineCtx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'This Year',
                    data: [25, 45, 30, 20, 85, 40],
                    borderColor: '#42a5f5',
                    backgroundColor: 'rgba(66, 165, 245, 0.2)',
                    fill: true,
                    tension: 0.4,
                    pointRadius: 0
                },
                {
                    label: 'Last Year',
                    data: [65, 60, 80, 78, 55, 40],
                    borderColor: '#66bb6a',
                    backgroundColor: 'rgba(102, 187, 106, 0.2)',
                    fill: true,
                    tension: 0.4,
                    pointRadius: 0
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    ticks: { color: '#cfd8dc' },
                    grid: { color: 'rgba(255,255,255,0.1)' }
                },
                y: {
                    min: 0,
                    max: 120,
                    ticks: { color: '#cfd8dc' },
                    grid: { color: 'rgba(255,255,255,0.1)' }
                }
            }
        }
    });

    
    const barChart = new Chart(barCtx, {
        type: 'bar',
        data: {
            labels: ['Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'],
            datasets: [
                {
                    label: 'Last Year',
                    data: [40, 45, 50, 48, 44, 46, 47, 49, 45],
                    backgroundColor: '#0d6efd',
                    barThickness: 10
                },
                {
                    label: 'This Year',
                    data: [70, 75, 78, 72, 68, 75, 80, 90, 76],
                    backgroundColor: '#198754',
                    barThickness: 10
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    ticks: { color: '#cfd8dc' },
                    grid: { color: 'rgba(255,255,255,0.1)' }
                },
                y: {
                    min: 0,
                    max: 120,
                    ticks: { color: '#cfd8dc' },
                    grid: { color: 'rgba(255,255,255,0.1)' }
                }
            }
        }
    });
});
