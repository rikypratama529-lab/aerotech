import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { ambilRiwayat, rapikanAlamat } from './api';
import Tombol from './Tombol';
import { warna } from './tema';

export default function Pengaturan({ server, onSimpan, onBatal }) {
  const [isi, setIsi] = useState(server);
  const [galat, setGalat] = useState('');
  const [memeriksa, setMemeriksa] = useState(false);

  async function simpan() {
    const alamat = rapikanAlamat(isi);
    if (!alamat) {
      setGalat('Alamat tidak valid. Contoh: 192.168.1.10');
      return;
    }
    setGalat('');
    setMemeriksa(true);
    try {
      await ambilRiwayat(alamat, '15m');
      await onSimpan(alamat);
    } catch (e) {
      setGalat(e.message);
      setMemeriksa(false);
    }
  }

  return (
    <View style={gaya.kartu}>
      <Text style={gaya.judul}>Alamat server</Text>
      <Text style={gaya.info}>
        Isi dengan IP laptop yang menjalankan dashboard. HP dan laptop harus di WiFi yang sama.
      </Text>
      <TextInput
        style={gaya.input}
        value={isi}
        onChangeText={setIsi}
        onSubmitEditing={simpan}
        placeholder="192.168.1.10"
        placeholderTextColor={warna.redup}
        accessibilityLabel="Alamat server"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />
      {!!galat && <Text style={gaya.galat}>{galat}</Text>}
      <View style={gaya.baris}>
        <Tombol label={memeriksa ? 'Memeriksa...' : 'Hubungkan'} utama nonaktif={memeriksa} onPress={simpan} />
        {!!server && <Tombol label="Batal" nonaktif={memeriksa} onPress={onBatal} />}
      </View>
    </View>
  );
}

const gaya = StyleSheet.create({
  kartu: { backgroundColor: warna.kartu, borderRadius: 14, borderWidth: 1, borderColor: warna.garis, padding: 16 },
  judul: { fontSize: 18, fontWeight: '700', color: warna.teks },
  info: { fontSize: 14, lineHeight: 20, color: warna.redup, marginTop: 6 },
  input: {
    borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 10, padding: 12,
    fontSize: 16, color: warna.teks, marginTop: 14,
  },
  galat: { color: warna.bahaya, fontSize: 14, marginTop: 8 },
  baris: { flexDirection: 'row', gap: 8, marginTop: 14 },
});
