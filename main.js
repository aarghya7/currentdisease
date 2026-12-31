// Approximate State coordinates for India Map
const stateCoords = {
    "Andhra Pradesh": [15.9129, 79.7400],
    "Assam": [26.2006, 92.9376],
    "Bihar": [25.0961, 85.3131],
    "Chhattisgarh": [21.2787, 81.8661],
    "Delhi": [28.7041, 77.1025],
    "Goa": [15.2993, 74.1240],
    "Gujarat": [22.2587, 71.1924],
    "Haryana": [29.0588, 76.0856],
    "Himachal Pradesh": [31.1048, 77.1734],
    "Jharkhand": [23.6102, 85.2799],
    "Karnataka": [15.3173, 75.7139],
    "Kerala": [10.8505, 76.2711],
    "Madhya Pradesh": [22.9734, 78.6569],
    "Maharashtra": [19.7515, 75.7139],
    "Odisha": [20.9517, 85.0985],
    "Punjab": [31.1471, 75.3412],
    "Rajasthan": [27.0238, 74.2179],
    "Tamil Nadu": [11.1271, 78.6569],
    "Telangana": [18.1124, 79.0193],
    "Uttar Pradesh": [26.8467, 80.9462],
    "Uttarakhand": [30.0668, 79.0193],
    "West Bengal": [22.9868, 87.8550]
};

function initMap(stateCounts) {
    const map = L.map('india-map').setView([22.5937, 78.9629], 5);
   L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png?key=cb1_5yrx_1_5970a1328fc685f9aaf431ec', {
    attribution: '&copy; OpenStreetMap'
}).addTo(map);

    Object.entries(stateCounts).forEach(([state, count]) => {
        const coords = stateCoords[state];
        if (!coords) return;
        const radius = Math.min(6 + count * 2, 25);
        L.circleMarker(coords, {
            radius: radius,
            fillColor: '#f43f5e',
            color: '#fff',
            weight: 1,
            opacity: 0.9,
            fillOpacity: 0.7
        }).addTo(map).bindPopup(`<b>${state}</b><br>Outbreaks: ${count}`);
    });
}

function initChart(diseaseCounts) {
    const topEntries = Object.entries(diseaseCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 7);

    const ctx = document.getElementById('diseaseChart').getContext('2d');
    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: topEntries.map(e => e[0]),
            datasets: [{
                data: topEntries.map(e => e[1]),
                backgroundColor: ['#f43f5e', '#fb923c', '#facc15', '#38bdf8', '#818cf8', '#c084fc', '#34d399'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom', labels: { color: '#cbd5e1', boxWidth: 12 } }
            },
            animation: { animateScale: true, animateRotate: true }
        }
    });
}

fetch('outbreaks.csv')
    .then(res => res.text())
    .then(text => {
        const lines = text.split('\n').filter(l => l.trim() !== '');
        const headers = lines[0].split(',');
        const rows = lines.slice(1).map(line => {
            // Simple split, handles basic CSV
            const cols = line.split(',');
            return {
                id: cols[0] || '',
                state: cols[4] || 'Unknown',
                disease: cols[6] || 'Unknown',
                date: cols[8] || '',
                status: cols[10] || 'Under Control',
                raw: cols
            };
        });

        // Metrics
        document.getElementById('total-outbreaks').textContent = rows.length.toLocaleString();

        const stateCounts = {};
        const diseaseCounts = {};

        rows.forEach(r => {
            // Clean state name
            const st = r.state.trim();
            if (st) stateCounts[st] = (stateCounts[st] || 0) + 1;
            
            const dis = r.disease.split('-')[0].trim();
            if (dis) diseaseCounts[dis] = (diseaseCounts[dis] || 0) + 1;
        });

        document.getElementById('total-states').textContent = Object.keys(stateCounts).length;

        const topDisease = Object.entries(diseaseCounts).sort((a, b) => b[1] - a[1])[0];
        document.getElementById('top-disease').textContent = topDisease ? topDisease[0] : 'N/A';

        // Render Map & Chart
        initMap(stateCounts);
        initChart(diseaseCounts);

        // Render Table (first 15 rows)
        const tbody = document.getElementById('outbreak-table');
        tbody.innerHTML = rows.slice(0, 15).map(r => `
            <tr class="hover:bg-white/5 transition">
                <td class="py-3 px-4 font-mono text-xs text-slate-400">${r.id}</td>
                <td class="py-3 px-4 font-semibold text-slate-200">${r.state}</td>
                <td class="py-3 px-4 text-rose-300">${r.disease}</td>
                <td class="py-3 px-4 text-slate-400">${r.date}</td>
                <td class="py-3 px-4">
                    <span class="px-2 py-1 text-xs rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        ${r.status}
                    </span>
                </td>
            </tr>
        `).join('');
    })
    .catch(err => console.error("Error loading data:", err));
