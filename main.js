// Load JSON data and render
async function init() {
    const res = await fetch('data/diseases.json');
    const data = await res.json();

    renderNCDCards(data.ncd);
    renderTrends(data.urban_trends);
    renderOutbreaks(data.outbreaks);
    renderCityBars(data.city_diabetes);
}

function renderNCDCards(ncd) {
    const container = document.getElementById('ncd-cards');
    const items = [
        { key: 'hypertension', label: 'Hypertension', color: '#e94560' },
        { key: 'diabetes', label: 'Diabetes', color: '#0f3460' },
        { key: 'oral_cancer', label: 'Oral Cancer', color: '#533483' },
        { key: 'breast_cancer', label: 'Breast Cancer', color: '#e94560' },
        { key: 'cervical_cancer', label: 'Cervical Cancer', color: '#0f3460' },
    ];

    container.innerHTML = items.map(item => {
        const d = ncd[item.key];
        const diagnosed = d.diagnosed.toLocaleString();
        const screened = d.screened.toLocaleString();
        return `
            <div class="card" style="border-top-color: ${item.color}">
                <div class="label">${item.label}</div>
                <div class="value">${diagnosed}</div>
                <div class="detail">Diagnosed / ${screened} screened</div>
            </div>
        `;
    }).join('');
}

function renderTrends(trends) {
    const container = document.getElementById('trend-chart');
    const items = [
        { label: 'Type 2 Diabetes', old: trends.t2d['2000_2005'], new: trends.t2d['2021_2025'] },
        { label: 'Hypertension', old: trends.hypertension['2000_2005'], new: trends.hypertension['2021_2025'] },
        { label: 'General Obesity', old: trends.general_obesity['2000_2005'], new: trends.general_obesity['2016_2020'] },
        { label: 'Abdominal Obesity', old: trends.abdominal_obesity['2000_2005'], new: trends.abdominal_obesity['2016_2020'] },
    ];

    container.innerHTML = items.map(item => `
        <div class="trend-row">
            <div class="trend-label">${item.label}</div>
            <div class="trend-bar-bg">
                <div class="trend-bar old" style="width: ${item.old}%">${item.old}%</div>
            </div>
            <span style="color:#888">→</span>
            <div class="trend-bar-bg">
                <div class="trend-bar new" style="width: ${item.new}%">${item.new}%</div>
            </div>
        </div>
    `).join('');
}

function renderOutbreaks(outbreaks) {
    document.getElementById('outbreak-total').textContent =
        `${outbreaks.total_weeks_1_to_10} outbreaks reported`;

    const list = document.getElementById('outbreak-list');
    list.innerHTML = outbreaks.main_diseases.map(d => `<li>${d}</li>`).join('');
}

function renderCityBars(cityData) {
    const container = document.getElementById('city-bars');
    const max = Math.max(...Object.values(cityData));
    container.innerHTML = Object.entries(cityData).map(([city, pct]) => `
        <div class="city-bar-row">
            <div class="city-name">${city}</div>
            <div class="city-bar-bg">
                <div class="city-bar" style="width: ${(pct / max) * 100}%">${pct}%</div>
            </div>
        </div>
    `).join('');
}

init();
