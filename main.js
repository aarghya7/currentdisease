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

// Clean CSV parser that respects quotes
function parseCSV(text) {
    const rows = [];
    let row = [];
    let cell = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        const next = text[i + 1];

        if (ch === '"' && inQuotes && next === '"') {
            cell += '"';
            i++;
        } else if (ch === '"') {
            inQuotes = !inQuotes;
        } else if (ch === ',' && !inQuotes) {
            row.push(cell.trim());
            cell = '';
        } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
            if (ch === '\r' && next === '\n') i++;
            row.push(cell.trim());
            if (row.some(c => c !== '')) rows.push(row);
            row = [];
            cell = '';
        } else {
            cell += ch;
        }
    }
    if (cell !== '' || row.length) {
        row.push(cell.trim());
        if (row.some(c => c !== '')) rows.push(row);
    }
    return rows;
}

function findStateInRow(row) {
    for (const cell of row) {
        if (stateCoords[cell]) return cell;
    }
    // Partial match fallback
    for (const cell of row) {
        for (const state of Object.keys(stateCoords)) {
            if (cell.toLowerCase().includes(state.toLowerCase())) return state;
        }
    }
    return 'Unknown';
}

let scanPaused = false;
let activeFocusIndex = 0;

function initMap(stateData) {
    const map = L.map('india-map', {
        center: [22.5937, 78.9629],
        zoom: 5,
        zoomControl: true
    });

    // Use OpenStreetMap Carto dark or OSM tiles
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap &copy; CARTO',
        subdomains: 'abcd',
        maxZoom: 19
    }).addTo(map);

    // Force Leaflet to recalculate size
    setTimeout(() => map.invalidateSize(), 250);

    const hotspotList = [];

    Object.entries(stateData).forEach(([state, info]) => {
        const coords = stateCoords[state];
        if (!coords) return;

        const count = info.count;
        const topDisease = info.topDisease;
        const radius = Math.min(8 + count * 1.5, 26);

        // 1. Pulsing Radar Ring (animated via CSS on DivIcon)
        const radarIcon = L.divIcon({
            className: '',
            html: `
                <div style="position:relative; width:${radius*2}px; height:${radius*2}px;">
                    <div style="
                        position:absolute; inset:0; border-radius:50%;
                        border:2px solid #f43f5e; opacity:0.8;
                        animation: pulse-ring 2s infinite ease-out;
                    "></div>
                    <div style="
                        position:absolute; inset:0; border-radius:50%;
                        border:1px solid #fb923c; opacity:0.6;
                        animation: pulse-ring 2s infinite ease-out 0.7s;
                    "></div>
                </div>
            `,
            iconSize: [radius * 2, radius * 2],
            iconAnchor: [radius, radius]
        });

        L.marker(coords, { icon: radarIcon }).addTo(map);

        // 2. Core glowing dot marker
        const coreMarker = L.circleMarker(coords, {
            radius: Math.max(6, radius * 0.45),
            fillColor: '#f43f5e',
            color: '#ffffff',
            weight: 1.5,
            opacity: 1,
            fillOpacity: 0.85,
            className: 'pulse-marker'
        }).addTo(map);

        coreMarker.bindPopup(`
            <div style="font-family:Inter,sans-serif; min-width:160px;">
                <h3 style="margin:0 0 4px; font-weight:800; color:#f43f5e;">${state}</h3>
                <p style="margin:0; font-size:12px;">Outbreaks: <b>${count}</b></p>
                <p style="margin:2px 0 0; font-size:12px;">Top Disease: <b>${topDisease}</b></p>
            </div>
        `);

        hotspotList.push({ state, coords, coreMarker, count, topDisease });
    });

    // Sort hotspots by outbreak count for radar scanning
    hotspotList.sort((a, b) => b.count - a.count);

    // Auto-scan animation: cycles across hotspots, glows them, opens popup, updates badge
    function cycleHotspot() {
        if (scanPaused || hotspotList.length === 0) return;
        const item = hotspotList[activeFocusIndex % hotspotList.length];
        activeFocusIndex++;

        document.getElementById('scan-badge').textContent = `Scanning: ${item.state} (${item.count})`;
        document.getElementById('top-disease').textContent = `${item.state} → ${item.topDisease}`;

        // Flash marker
        item.coreMarker.setStyle({ fillColor: '#facc15', radius: 18 });
        item.coreMarker.openPopup();

        setTimeout(() => {
            item.coreMarker.setStyle({ fillColor: '#f43f5e', radius: 8 });
        }, 1200);
    }

    cycleHotspot();
    setInterval(cycleHotspot, 2800);

    // Pause/Resume button
    document.getElementById('toggle-anim').addEventListener('click', (e) => {
        scanPaused = !scanPaused;
        e.target.textContent = scanPaused ? '▶ Resume Scan' : '⏸ Pause Scan';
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
        const parsed = parseCSV(text);
        const rows = parsed.slice(1);

        // Extract State & Disease properly from columns
        const records = rows.map(cols => {
            // In IDSP CSV: col 4 is usually "this_week", col 5-6 region/state, col 8-9 disease
            const state = findStateInRow(cols);
            const diseaseCell = cols.find(c => /diarrhoea|malaria|dengue|cholera|fever|poisoning|measles|chickenpox|hepatitis/i.test(c)) || 'Unknown';
            const dateCell = cols.find(c => /^\d{4}-\d{2}-\d{2}/.test(c)) || '';
            return {
                id: cols[0] || '',
                state: state,
                disease: diseaseCell,
                date: dateCell,
                status: cols[cols.length - 3] || 'Under Control'
            };
        });

        document.getElementById('total-outbreaks').textContent = records.length.toLocaleString();

        const stateData = {};
        const diseaseCounts = {};

        records.forEach(r => {
            if (r.state !== 'Unknown') {
                if (!stateData[r.state]) {
                    stateData[r.state] = { count: 0, diseases: {} };
                }
                stateData[r.state].count++;
                stateData[r.state].diseases[r.disease] = (stateData[r.state].diseases[r.disease] || 0) + 1;
            }
            if (r.disease !== 'Unknown') {
                diseaseCounts[r.disease] = (diseaseCounts[r.disease] || 0) + 1;
            }
        });

        // Determine top disease per state
        Object.values(stateData).forEach(obj => {
            const sorted = Object.entries(obj.diseases).sort((a, b) => b[1] - a[1]);
            obj.topDisease = sorted[0] ? sorted[0][0] : 'Unknown';
        });

        const stateNames = Object.keys(stateData);
        document.getElementById('total-states').textContent = stateNames.length;

        const topGlobal = Object.entries(diseaseCounts).sort((a, b) => b[1] - a[1])[0];
        document.getElementById('top-disease').textContent = topGlobal ? topGlobal[0] : 'N/A';

        // Populate live ticker
        const tickerItems = Object.entries(stateData)
            .sort((a, b) => b[1].count - a[1].count)
            .slice(0, 8)
            .map(([st, info]) => `🚨 ${st}: ${info.count} outbreaks (Top: ${info.topDisease})`);
        document.getElementById('live-ticker').textContent = tickerItems.join('   •   ');

        initMap(stateData);
        initChart(diseaseCounts);

        // Render table
        const tbody = document.getElementById('outbreak-table');
        tbody.innerHTML = records.slice(0, 20).map(r => `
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
