import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Polyline } from 'react-native-svg';
import { warna } from './tema';

const TINGGI = 120;
const TEPI = 6;

export default function Grafik({ judul, satuan, rows, kunci, warnaGaris, maksMinimal }) {
  const [lebar, setLebar] = useState(0);
  const maks = Math.max(maksMinimal, ...rows.map((r) => r[kunci]));

  // Posisi X mengikuti waktu, jadi jeda saat alat mati tetap terlihat.
  const awal = rows.length ? rows[0].waktu.getTime() : 0;
  const durasi = rows.length ? Math.max(1, rows[rows.length - 1].waktu.getTime() - awal) : 1;
  const titik = rows
    .map((r) => {
      const x = TEPI + ((r.waktu.getTime() - awal) / durasi) * (lebar - 2 * TEPI);
      const y = TINGGI - TEPI - (r[kunci] / maks) * (TINGGI - 2 * TEPI);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <View style={gaya.bungkus}>
      <View style={gaya.kepala}>
        <Text style={[gaya.judul, { color: warnaGaris }]}>{judul}</Text>
        <Text style={gaya.maks}>{`skala 0–${Math.round(maks)}${satuan}`}</Text>
      </View>
      <View onLayout={(e) => setLebar(e.nativeEvent.layout.width)} style={{ height: TINGGI }}>
        {lebar > 0 && (
          <Svg width={lebar} height={TINGGI}>
            {[TEPI, TINGGI / 2, TINGGI - TEPI].map((y) => (
              <Line key={y} x1={0} x2={lebar} y1={y} y2={y} stroke={warna.garis} strokeWidth={1} />
            ))}
            <Polyline points={titik} fill="none" stroke={warnaGaris} strokeWidth={2} />
          </Svg>
        )}
      </View>
    </View>
  );
}

const gaya = StyleSheet.create({
  bungkus: { marginTop: 12 },
  kepala: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  judul: { fontSize: 14, fontWeight: '700' },
  maks: { fontSize: 12, color: warna.redup },
});
