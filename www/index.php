<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>AEROPROTECT | InfluxDB Live Dashboard</title>
<style>
body{margin:0;background:#f3f7fb;font-family:system-ui,sans-serif;color:#172b45}
.wrap{max-width:1280px;margin:auto;padding:24px}
.top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:16px}
.grid4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:14px}
.card{background:#fff;border:1px solid #e7edf4;border-radius:14px;padding:16px;box-shadow:0 6px 20px rgba(23,65,110,.05)}
.val{font-size:28px;font-weight:800;margin-top:6px}
.controls{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
button,select{padding:8px 12px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;cursor:pointer;font-weight:600}
button.primary{background:#1769aa;color:#fff;border-color:#1769aa}
canvas{width:100%;height:260px;display:block}
table{width:100%;border-collapse:collapse;font-size:13px}
th,td{padding:8px;border-bottom:1px solid #eef2f6;text-align:left}
.meta-bad{color:#b42318;font-weight:600}
button:disabled{opacity:.55;cursor:wait}
.table-scroll{overflow-x:auto}
@media(max-width:800px){.grid4{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style>
</head>
<body>
<div class="wrap">
  <div class="top">
    <div><h1 style="margin:0">AEROPROTECT Local Dashboard</h1><small id="meta">Menghubungkan ke InfluxDB...</small><br><small id="ctrlMsg" role="status"></small></div>
    <div class="controls">
      <select id="range" aria-label="Rentang waktu"><option value="15m">15 menit</option><option value="1h" selected>1 jam</option><option value="6h">6 jam</option><option value="24h">24 jam</option></select>
      <button class="primary" onclick="sendCtrl('polinela/udara/aeroprotect/kipas/set','auto')">Kipas Auto</button>
      <button onclick="sendCtrl('polinela/udara/aeroprotect/kipas/set','on')">Kipas ON</button>
      <button onclick="sendCtrl('polinela/udara/aeroprotect/kipas/set','off')">Kipas OFF</button>
      <button onclick="sendCtrl('polinela/udara/aeroprotect/buzzer/set','off')">Mute Buzzer</button>
      <button onclick="sendCtrl('polinela/udara/aeroprotect/kalibrasi','1')">Kalibrasi Udara</button>
    </div>
  </div>
  <div class="grid4">
    <div class="card"><div>MQ-135 RAW / AQI</div><div class="val" id="vGas">-</div></div>
    <div class="card"><div>PM2.5 (µg/m³)</div><div class="val" id="vPm">-</div></div>
    <div class="card"><div>Suhu (°C)</div><div class="val" id="vTemp">-</div></div>
    <div class="card"><div>Kelembapan (%)</div><div class="val" id="vHum">-</div></div>
  </div>
  <div class="card" style="margin-bottom:14px">
    <h3 style="margin:0 0 10px">Grafik InfluxDB (Biru: MQ-135 RAW | Hijau: PM2.5)</h3>
    <canvas id="chart"></canvas>
  </div>
  <div class="card">
    <h3 style="margin:0 0 10px">Riwayat Terbaru</h3>
    <div class="table-scroll"><table><thead><tr><th>Waktu</th><th>MQ-135</th><th>PM2.5</th><th>Suhu</th><th>RH</th><th>Status</th></tr></thead><tbody id="rows"></tbody></table></div>
  </div>
</div>
<script>
const c = document.getElementById('chart'), ctx = c.getContext('2d');
function drawChart(rows){
  const r = c.getBoundingClientRect();
  const w = r.width, h = r.height, dpr = window.devicePixelRatio || 1;
  c.width = Math.round(w*dpr); c.height = Math.round(h*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,w,h);
  if(!rows.length) return;
  const maxGas = Math.max(500, ...rows.map(x=>x.mq135_raw));
  const maxPm  = Math.max(100, ...rows.map(x=>x.pm25));
  const plot = (key, max, color) => {
    ctx.beginPath();
    rows.forEach((d,i)=>{
      const x = (i/Math.max(1,rows.length-1))*(w-40)+20;
      const y = h - 20 - (d[key]/max)*(h-40);
      i ? ctx.lineTo(x,y) : ctx.moveTo(x,y);
    });
    ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.stroke();
  };
  plot('mq135_raw', maxGas, '#1769aa');
  plot('pm25', maxPm, '#16a36a');
  ctx.font = '12px system-ui,sans-serif';
  ctx.fillStyle = '#1769aa'; ctx.textAlign = 'left'; ctx.fillText(`maks ${maxGas}`, 4, 12);
  ctx.fillStyle = '#0f7a4e'; ctx.textAlign = 'right'; ctx.fillText(`maks ${maxPm.toFixed(0)} µg/m³`, w-4, 12);
}
const esc = s => String(s).replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);
function setMeta(text, bad){
  const m = document.getElementById('meta');
  m.textContent = text; m.className = bad ? 'meta-bad' : '';
}
function clearView(){
  ['vGas','vPm','vTemp','vHum'].forEach(id => document.getElementById(id).textContent = '-');
  document.getElementById('rows').innerHTML = '';
  drawChart([]);
}
async function loadData(){
  const range = document.getElementById('range').value;
  let data;
  try {
    data = await (await fetch(`/api/history.php?range=${range}`)).json();
  } catch { data = {ok:false}; }
  if(range !== document.getElementById('range').value) return;
  if(!data.ok){ setMeta(data.error || 'Server dashboard tidak merespons', true); return; }
  if(!data.rows.length){ clearView(); setMeta('Tidak ada data dari alat pada rentang waktu ini', true); return; }
  const rows = data.rows, last = rows[rows.length-1];
  document.getElementById('vGas').textContent = `${last.mq135_raw} / AQI ${last.aqi}`;
  document.getElementById('vPm').textContent = last.pm25.toFixed(1);
  document.getElementById('vTemp').textContent = last.suhu.toFixed(1);
  document.getElementById('vHum').textContent = last.kelembapan.toFixed(0);
  const stale = Date.now() - new Date(last.time) > 120000;
  setMeta(`${stale?'ALAT OFFLINE, data terakhir | ':''}Status: ${last.status} | Kipas: ${last.kipas?'ON':'OFF'} | Update: ${new Date(last.time).toLocaleString('id-ID')}`, stale);
  drawChart(rows);
  document.getElementById('rows').innerHTML = rows.slice(-10).reverse().map(d=>`<tr><td>${new Date(d.time).toLocaleTimeString('id-ID')}</td><td>${d.mq135_raw}</td><td>${d.pm25.toFixed(1)}</td><td>${d.suhu.toFixed(1)}</td><td>${d.kelembapan.toFixed(0)}%</td><td>${esc(d.status)}</td></tr>`).join('');
}
async function sendCtrl(topic, value){
  const msg = document.getElementById('ctrlMsg'), btns = document.querySelectorAll('.controls button');
  btns.forEach(b => b.disabled = true);
  msg.className = ''; msg.textContent = 'Mengirim perintah...';
  try {
    const res = await fetch('/api/control.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({topic,value})});
    const data = await res.json();
    if(!data.ok) throw new Error(data.error);
    msg.textContent = 'Perintah terkirim ke broker';
  } catch(e) {
    msg.className = 'meta-bad'; msg.textContent = `Perintah gagal: ${e.message}`;
  } finally { btns.forEach(b => b.disabled = false); }
}
document.getElementById('range').onchange = loadData;
loadData(); setInterval(loadData, 5000);
</script>
</body></html>
