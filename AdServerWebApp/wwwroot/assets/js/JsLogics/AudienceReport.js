$(document).ready(function () {
    $(document).on('click', '.genrep', function () {
        $('.rep').removeClass('d-none');
    });
    //function initMap(divId, lat, lng, zoom) {
    //    var map = L.map(divId, {
    //        zoomControl: true,
    //        attributionControl: true
    //    }).setView([lat, lng], zoom);

    //    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {

    //        maxZoom: 19
    //    }).addTo(map);

    //    return map;
    //}

    //// Initialize all maps
    //var mapState = initMap('mapState', 37.7749, -122.4194, 6);
    //var mapUS = initMap('mapUS', 39.8283, -98.5795, 4);
    //var mapWorld = initMap('mapWorld', 20, 0, 2);
    //var mapLocal = initMap('mapLocal', 40.7128, -74.0060, 8);

    //// Fix map rendering inside tabs
    //document.querySelectorAll('button[data-bs-toggle="tab"]').forEach(tab => {
    //    tab.addEventListener('shown.bs.tab', function () {
    //        setTimeout(() => {
    //            mapState.invalidateSize();
    //            mapUS.invalidateSize();
    //            mapWorld.invalidateSize();
    //            mapLocal.invalidateSize();
    //        }, 200);
    //    });
    //});

    let fallbackCenter = { lat: 0, lng: 0 };
    const maps = {}; 
    async function setFallbackCenterDynamically() {
        try {
            const response = await fetch('https://ipapi.co/json/');
            const data = await response.json();

            if (data && data.latitude && data.longitude) {
                fallbackCenter = {
                    lat: parseFloat(data.latitude),
                    lng: parseFloat(data.longitude)
                };
                console.log("Updated fallbackCenter:", fallbackCenter);
            } else {
                console.warn("No location data found, using default.");
            }
        } catch (error) {
            console.error("Failed to fetch location:", error);
        }
    }

 
    async function initSingleMap(mapId, zoomLevel) {
        // Skip if already initialized
        if (maps[mapId]) {
            console.log(`Map '${mapId}' already initialized.`);
            google.maps.event.trigger(maps[mapId], "resize");
            return;
        }

        await setFallbackCenterDynamically();

        const container = document.getElementById(mapId);
        if (!container) {
            console.warn(`Map container '${mapId}' not found`);
            return;
        }

        const map = new google.maps.Map(container, {
            center: fallbackCenter,
            zoom: zoomLevel,
            mapTypeControl: true,
            streetViewControl: false
        });

        maps[mapId] = map; 
        console.log(`Created map: ${mapId}`);
    }

  
    window.initMap = function () {
        initSingleMap("mapState", 6);

        const tabTriggers = document.querySelectorAll('[data-bs-toggle="tab"]');
        tabTriggers.forEach(tab => {
            tab.addEventListener('shown.bs.tab', function (event) {
                const targetId = event.target.getAttribute('data-bs-target')?.replace("#", "");
                switch (targetId) {
                    case "state":
                        initSingleMap("mapState", 6);
                        break;
                    case "us":
                        initSingleMap("mapUS", 4);
                        break;
                    case "world":
                        initSingleMap("mapWorld", 2);
                        break;
                    case "local":
                        initSingleMap("mapLocal", 10);
                        break;
                    default:
                        console.warn("⚠️Unknown tab:", targetId);
                }
            });
        });
    };

    const ctx = document.getElementById('listeningChart').getContext('2d');
    const listeningChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['Oct 1', 'Oct 5', 'Oct 10', 'Oct 15', 'Oct 20', 'Oct 25', 'Oct 30'],
            datasets: [{
                label: 'Listening Hours',
                data: [65, 77, 88, 80, 95, 105, 120],
                borderColor: '#3bacf8',
                backgroundColor: 'rgba(59, 172, 248, 0.2)',
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#3bacf8'
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: { grid: { color: '#44444E' } },
                y: { grid: { color: '#44444E' }, beginAtZero: true }
            }
        }
    });

});