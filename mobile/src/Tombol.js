import { Pressable, StyleSheet, Text } from 'react-native';
import { warna } from './tema';

export default function Tombol({ label, onPress, utama, nonaktif }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={nonaktif}
      accessibilityRole="button"
      style={({ pressed }) => [
        gaya.tombol,
        utama && gaya.utama,
        (pressed || nonaktif) && { opacity: 0.55 },
      ]}
    >
      <Text style={[gaya.teks, utama && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

const gaya = StyleSheet.create({
  tombol: {
    flex: 1, minHeight: 46, borderRadius: 10, borderWidth: 1, borderColor: '#cbd5e1',
    backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8,
  },
  utama: { backgroundColor: warna.utama, borderColor: warna.utama },
  teks: { fontSize: 14, fontWeight: '600', color: warna.teks, textAlign: 'center' },
});
