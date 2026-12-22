const TIMEOUT_MS = 8000;

export const TOPIK = {
  kipas: 'polinela/udara/aeroprotect/kipas/set',
  buzzer: 'polinela/udara/aeroprotect/buzzer/set',
  kalibrasi: 'polinela/udara/aeroprotect/kalibrasi',
};

// "192.168.1.10" -> "http://192.168.1.10:8081" (8081 = port web di docker-compose.yml)
export function rapikanAlamat(input) {
  let alamat = input.trim().replace(/\/+$/, '');
  if (!alamat) return '';
  if (!/^https?:\/\//i.test(alamat)) alamat = `http://${alamat}`;
  if (/^http:\/\/\d+(\.\d+){3}$/i.test(alamat)) alamat += ':8081';
  return /^https?:\/\/[^\s/:]+(:\d+)?$/i.test(alamat) ? alamat : '';
}

// InfluxDB bisa mengirim 9 digit pecahan detik; Date di HP hanya pasti menerima 3.
export function bacaWaktu(teks) {
  return new Date(teks.replace(/(\.\d{3})\d+/, '$1'));
}

async function minta(url, opsi) {
  const pembatal = new AbortController();
  const timer = setTimeout(() => pembatal.abort(), TIMEOUT_MS);
  let data;
  try {
    const res = await fetch(url, { ...opsi, signal: pembatal.signal });
    data = await res.json();
  } catch {
    throw new Error('Server tidak merespons. Periksa alamat server dan WiFi.');
  } finally {
    clearTimeout(timer);
  }
  if (!data?.ok) throw new Error(data?.error || 'Server mengirim jawaban yang tidak dikenal');
  return data;
}

export async function ambilRiwayat(server, rentang) {
  const data = await minta(`${server}/api/history.php?range=${rentang}`);
  return data.rows.map((r) => ({ ...r, waktu: bacaWaktu(r.time) }));
}

export function kirimPerintah(server, topic, value) {
  return minta(`${server}/api/control.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic, value }),
  });
}
