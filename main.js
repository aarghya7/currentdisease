fetch('outbreaks.csv')
  .then(r => r.text())
  .then(text => {
    const rows = text.split('\n').filter(row => row.trim() !== '');
    const dataRows = rows.slice(1);

    document.getElementById('ncd-cards').innerHTML =
      `<div class="card">
         <div class="label">Total Outbreaks</div>
         <div class="value">${dataRows.length}</div>
       </div>`;

    const list = document.getElementById('outbreak-list');
    if (list) {
      list.innerHTML = dataRows.slice(0, 20).map(row => {
        const cols = row.split(',');
        return `<li>${cols.join(' - ')}</li>`;
      }).join('');
    }
  })
  .catch(err => {
    document.getElementById('ncd-cards').innerHTML =
      `<p style="color:red">Error: ${err}</p>`;
  });
