import { useEffect, useState } from 'react';
import { Alert, AppState, StyleSheet, Text, View } from 'react-native';
import { ambilRiwayat, kirimPerintah, TOPIK } from './api';
import Grafik from './Grafik';
import Tombol from './Tombol';
import { warna, warnaStatus } from './tema';

const JEDA_MS = 5000;
const BATAS_OFFLINE_MS = 120000;
const RENTANG = [['15m', '15 mnt'], ['1h', '1 jam'], ['6h', '6 jam'], ['24h', '24 jam']];

const dua = (n) => String(n).padStart(2, '0');
const jam = (d) => `${dua(d.getHours())}.${dua(d.getMinutes())}.${dua(d.getSeconds())}`;
const tanggalJam = (d) => `${dua(d.getDate())}/${dua(d.getMonth() + 1)} ${jam(d)}`;

export default function Dashboard({ server }) {
  const [rentang, setRentang] = useState('1h');
  const [rows, setRows] = useState(null);
  const [galat, setGalat] = useState('');
  const [pesan, setPesan] = useState(null);
  const [mengirim, setMengirim] = useState(false);

  useEffect(() => {
    let berhenti = false;
    let sibuk = false;

    async function muat() {
      if (sibuk || AppState.currentState === 'background') return;
      sibuk = true;
      try {
        const data = await ambilRiwayat(server, rentang);
        if (!berhenti) { setRows(data); setGalat(''); }
      } catch (e) {
        if (!berhenti) setGalat(e.message);
      } finally {
        sibuk = false;
      }
    }

    muat();
    const timer = setInterval(muat, JEDA_MS);
    const langganan = AppState.addEventListener('change', (s) => s === 'active' && muat());
    return () => {
      berhenti = true;
      clearInterval(timer);
      langganan.remove();
    };
  }, [server, rentang]);

  async function kirim(topik, nilai, nama) {
    setMengirim(true);
    setPesan({ teks: 'Mengirim perintah...' });
    try {
      await kirimPerintah(server, topik, nilai);
      setPesan({ teks: `${nama}: perintah terkirim ke broker` });
    } catch (e) {
      setPesan({ teks: `${nama} gagal: ${e.message}`, gagal: true });
    } finally {
      setMengirim(false);
    }
  }

  function konfirmasiKalibrasi() {
    Alert.alert('Kalibrasi udara?', 'Pastikan alat berada di udara bersih sebelum kalibrasi.', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Kalibrasi', onPress: () => kirim(TOPIK.kalibrasi, '1', 'Kalibrasi') },
    ]);
  }

  const akhir = rows?.length ? rows[rows.length - 1] : null;
  const offline = akhir && Date.now() - akhir.waktu.getTime() > BATAS_OFFLINE_MS;
  const peringatan = galat
    || (rows && !akhir && 'Tidak ada data dari alat pada rentang waktu ini.')
    || (offline && 'Alat offline. Angka di bawah adalah data terakhir.');

  return (
    <>
      {!!peringatan && <Text style={gaya.peringatan}>{peringatan}</Text>}

      <View style={gaya.kartu}>
        <Text style={gaya.label}>Kualitas udara</Text>
        <Text style={[gaya.status, { color: (akhir && warnaStatus[akhir.status]) || warna.teks }]}>
          {akhir ? akhir.status : rows || galat ? '-' : 'Memuat...'}
        </Text>
        {akhir && (
          <Text style={gaya.redup}>
            {`Kipas ${akhir.kipas ? 'ON' : 'OFF'} · Data ${tanggalJam(akhir.waktu)}`}
          </Text>
        )}
      </View>

      <View style={gaya.grid}>
        <Angka label="AQI" nilai={akhir?.aqi} catatan={akhir && `MQ-135: ${akhir.mq135_raw}`} />
        <Angka label="PM2.5" nilai={akhir?.pm25.toFixed(1)} catatan="µg/m³" />
        <Angka label="Suhu" nilai={akhir?.suhu.toFixed(1)} catatan="°C" />
        <Angka label="Kelembapan" nilai={akhir?.kelembapan.toFixed(0)} catatan="%" />
      </View>

      <View style={gaya.kartu}>
        <Text style={gaya.judul}>Kontrol alat</Text>
        <View style={gaya.baris}>
          <Tombol label="Kipas Auto" nonaktif={mengirim} onPress={() => kirim(TOPIK.kipas, 'auto', 'Kipas Auto')} />
          <Tombol label="Kipas ON" nonaktif={mengirim} onPress={() => kirim(TOPIK.kipas, 'on', 'Kipas ON')} />
          <Tombol label="Kipas OFF" nonaktif={mengirim} onPress={() => kirim(TOPIK.kipas, 'off', 'Kipas OFF')} />
        </View>
        <View style={gaya.baris}>
          <Tombol label="Mute Buzzer" nonaktif={mengirim} onPress={() => kirim(TOPIK.buzzer, 'off', 'Mute Buzzer')} />
          <Tombol label="Kalibrasi" nonaktif={mengirim} onPress={konfirmasiKalibrasi} />
        </View>
        {pesan && <Text style={[gaya.pesan, pesan.gagal && { color: warna.bahaya }]}>{pesan.teks}</Text>}
      </View>

      <View style={gaya.kartu}>
        <Text style={gaya.judul}>Grafik</Text>
        <View style={gaya.baris}>
          {RENTANG.map(([kode, label]) => (
            <Tombol key={kode} label={label} utama={kode === rentang} onPress={() => setRentang(kode)} />
          ))}
        </View>
        <Grafik judul="MQ-135" satuan="" rows={rows || []} kunci="mq135_raw" warnaGaris={warna.utama} maksMinimal={500} />
        <Grafik judul="PM2.5" satuan=" µg/m³" rows={rows || []} kunci="pm25" warnaGaris={warna.hijau} maksMinimal={100} />
      </View>

      <View style={gaya.kartu}>
        <Text style={gaya.judul}>Riwayat terbaru</Text>
        {(rows || []).slice(-10).reverse().map((r) => (
          <View key={r.time} style={gaya.riwayat}>
            <View style={gaya.riwayatAtas}>
              <Text style={gaya.riwayatWaktu}>{tanggalJam(r.waktu)}</Text>
              <Text style={{ fontWeight: '700', color: warnaStatus[r.status] || warna.teks }}>{r.status}</Text>
            </View>
            <Text style={gaya.redup}>
              {`MQ-135 ${r.mq135_raw} · PM2.5 ${r.pm25.toFixed(1)} · ${r.suhu.toFixed(1)}°C · ${r.kelembapan.toFixed(0)}%`}
            </Text>
          </View>
        ))}
        {!rows?.length && <Text style={gaya.redup}>Belum ada data.</Text>}
      </View>
    </>
  );
}

function Angka({ label, nilai, catatan }) {
  return (
    <View style={[gaya.kartu, gaya.angka]}>
      <Text style={gaya.label}>{label}</Text>
      <Text style={gaya.nilai}>{nilai ?? '-'}</Text>
      <Text style={gaya.redup}>{catatan || ' '}</Text>
    </View>
  );
}

const gaya = StyleSheet.create({
  kartu: { backgroundColor: warna.kartu, borderRadius: 14, borderWidth: 1, borderColor: warna.garis, padding: 16 },
  peringatan: {
    color: warna.bahaya, backgroundColor: '#fef3f2', borderRadius: 10,
    padding: 12, fontSize: 14, fontWeight: '600', overflow: 'hidden',
  },
  label: { fontSize: 14, color: warna.redup },
  redup: { fontSize: 13, color: warna.redup, marginTop: 2 },
  status: { fontSize: 34, fontWeight: '800', marginVertical: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  angka: { flexGrow: 1, flexBasis: '45%' },
  nilai: { fontSize: 28, fontWeight: '800', color: warna.teks, marginTop: 4 },
  judul: { fontSize: 17, fontWeight: '700', color: warna.teks },
  baris: { flexDirection: 'row', gap: 8, marginTop: 10 },
  pesan: { fontSize: 14, color: warna.redup, marginTop: 10 },
  riwayat: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: warna.garis },
  riwayatAtas: { flexDirection: 'row', justifyContent: 'space-between' },
  riwayatWaktu: { fontSize: 14, color: warna.teks },
});
