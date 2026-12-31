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

function parseCSV(text) {
    const rows = [];
    let row = [], cell = '', inQuotes = false;
    for (let i = 0; i < text.length; i++) {
        const ch = text[i], next = text[i + 1];
        if (ch === '"' && inQuotes && next === '"') { cell += '"'; i++; }
        else if (ch === '"') { inQuotes = !inQuotes; }
        else if (ch === ',' && !inQuotes) { row.push(cell.trim()); cell = ''; }
        else if ((ch === '\n' || ch === '\r') && !inQuotes) {
            if (ch === '\r' && next === '\n') i++;
            row.push(cell.trim());
            if (row.some(c => c !== '')) rows.push(row);
            row = []; cell = '';
        } else { cell += ch; }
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
    for (const cell of row) {
        for (const state of Object.keys(stateCoords)) {
            if (cell.toLowerCase().includes(state.toLowerCase())) return state;
        }
    }
    return 'Unknown';
}

let activeMarker = null;
let mapInstance = null;

function selectState(stateName, stateData, map, markersByState) {
    document.getElementById('selected-state-name').textContent = stateName;
    const info = stateData[stateName];
    const detailBox = document.getElementById('state-detail');
    const sortedDiseases = Object.entries(info.diseases).sort((a, b) => b[1] - a[1]);

    detailBox.innerHTML = `
        <div class="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30">
            <p class="text-[11px] uppercase tracking-wider text-rose-300 font-semibold">Main Disease Highlight</p>
            <p class="text-xl font-extrabold text-white mt-1">${info.topDisease}</p>
            <p class="text-xs text-stone-300 mt-1">${info.count} total outbreaks in dataset</p>
        </div>
        <div class="space-y-2 pt-1">
            ${sortedDiseases.slice(0, 5).map(([dis, cnt]) => `
                <div class="flex justify-between items-center text-xs bg-white/5 px-3 py-2 rounded-lg border border-white/5">
                    <span class="text-stone-200">${dis}</span>
                    <span class="mono font-bold text-emerald-300">${cnt}</span>
                </div>
            `).join('')}
        </div>
    `;

    if (activeMarker) {
        activeMarker.getElement()?.querySelector('.node-core')?.classList.remove('active');
    }
    const marker = markersByState[stateName];
    if (marker) {
        marker.getElement()?.querySelector('.node-core')?.classList.add('active');
        activeMarker = marker;
        map.flyTo(stateCoords[stateName], 5, { duration: 0.8 });
        marker.openPopup();
    }
}

function initMap(stateData) {
    mapInstance = L.map('india-map', {
        center: [22.5937, 78.9629],
        zoom: 4.5,
        minZoom: 4,
        maxZoom: 8
    });

    // Keyless Esri Dark Gray Canvas Basemap (no API KEY REQUIRED watermark)
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ'
    }).addTo(mapInstance);

    setTimeout(() => mapInstance.invalidateSize(), 250);

    const markersByState = {};

    Object.entries(stateData).forEach(([state, info]) => {
        const coords = stateCoords[state];
        if (!coords) return;

        const size = Math.min(24 + info.count * 1.1, 52);

        const icon = L.divIcon({
            className: '',
            html: `
                <div style="position:relative; width:${size}px; height:${size}px;">
                    <div class="radar-ring"></div>
                    <div class="radar-ring emerald"></div>
                    <div class="node-core"></div>
                </div>
            `,
            iconSize: [size, size],
            iconAnchor: [size / 2, size / 2],
            popupAnchor: [0, -size / 2]
        });

        const marker = L.marker(coords, { icon }).addTo(mapInstance);

        marker.bindPopup(`
            <div style="min-width:175px;">
                <div style="font-size:10px; letter-spacing:0.08em; text-transform:uppercase; color:#ff5e3a; font-weight:700;">State Hotspot</div>
                <div style="font-size:17px; font-weight:800; color:#fff; margin:2px 0;">${state}</div>
                <div style="font-size:12px; color:#d6d3d1;">Main Disease: <b style="color:#fbbf24;">${info.topDisease}</b></div>
                <div style="font-size:12px; color:#a8a29e; margin-top:2px;">Outbreaks: <b>${info.count}</b></div>
            </div>
        `);

        marker.on('click', () => selectState(state, stateData, mapInstance, markersByState));
        markersByState[state] = marker;
    });

    const topState = Object.entries(stateData).sort((a, b) => b[1].count - a[1].count)[0]?.[0];
    if (topState) {
        setTimeout(() => selectState(topState, stateData, mapInstance, markersByState), 600);
    }
}

function initChart(diseaseCounts) {
    const topEntries = Object.entries(diseaseCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6);

    const ctx = document.getElementById('diseaseChart').getContext('2d');
    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: topEntries.map(e => e[0]),
            datasets: [{
                data: topEntries.map(e => e[1]),
                backgroundColor: ['#ff5e3a', '#10b981', '#22d3ee', '#fbbf24', '#a78bfa', '#fb923c'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '68%',
            plugins: {
                legend: { position: 'bottom', labels: { color: '#a8a29e', boxWidth: 10, font: { size: 10 } } }
            },
            animation: { animateRotate: true, animateScale: true }
        }
    });
}

fetch('outbreaks.csv')
    .then(res => res.text())
    .then(text => {
        const parsed = parseCSV(text);
        const rows = parsed.slice(1);

        const records = rows.map(cols => {
            const state = findStateInRow(cols);
            const diseaseCell = cols.find(c => /diarrhoea|malaria|dengue|cholera|fever|poisoning|measles|chickenpox|hepatitis|jaundice/i.test(c)) || 'Unknown';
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
                if (!stateData[r.state]) stateData[r.state] = { count: 0, diseases: {} };
                stateData[r.state].count++;
                stateData[r.state].diseases[r.disease] = (stateData[r.state].diseases[r.disease] || 0) + 1;
            }
            if (r.disease !== 'Unknown') {
                diseaseCounts[r.disease] = (diseaseCounts[r.disease] || 0) + 1;
            }
        });

        Object.values(stateData).forEach(obj => {
            const sorted = Object.entries(obj.diseases).sort((a, b) => b[1] - a[1]);
            obj.topDisease = sorted[0] ? sorted[0][0] : 'Unknown';
        });

        document.getElementById('total-states').textContent = Object.keys(stateData).length;
        const topGlobal = Object.entries(diseaseCounts).sort((a, b) => b[1] - a[1])[0];
        document.getElementById('top-national-disease').textContent = topGlobal ? topGlobal[0] : 'N/A';

        const tickerItems = Object.entries(stateData)
            .sort((a, b) => b[1].count - a[1].count)
            .slice(0, 8)
            .map(([st, info]) => `● ${st}: ${info.count} outbreaks — Main: ${info.topDisease}`);
        document.getElementById('live-ticker').textContent = tickerItems.join('     ');

        initMap(stateData);
        initChart(diseaseCounts);

        const tbody = document.getElementById('outbreak-table');
        tbody.innerHTML = records.slice(0, 20).map(r => `
            <tr class="hover:bg-white/5 transition">
                <td class="py-3 px-4 mono text-xs text-stone-400">${r.id}</td>
                <td class="py-3 px-4 font-semibold text-white">${r.state}</td>
                <td class="py-3 px-4 text-rose-300">${r.disease}</td>
                <td class="py-3 px-4 mono text-xs text-stone-400">${r.date}</td>
                <td class="py-3 px-4">
                    <span class="px-2.5 py-1 text-xs rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        ${r.status}
                    </span>
                </td>
            </tr>
        `).join('');
    })
    .catch(err => console.error("Error loading data:", err));
