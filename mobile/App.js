import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Dashboard from './src/Dashboard';
import Pengaturan from './src/Pengaturan';
import { warna } from './src/tema';

const KUNCI_SERVER = 'server';

export default function App() {
  const [server, setServer] = useState(null); // null = masih dibaca dari penyimpanan
  const [mengatur, setMengatur] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KUNCI_SERVER)
      .then((v) => setServer(v || ''))
      .catch(() => setServer(''));
  }, []);

  async function simpan(alamat) {
    await AsyncStorage.setItem(KUNCI_SERVER, alamat);
    setServer(alamat);
    setMengatur(false);
  }

  const tampilPengaturan = mengatur || server === '';

  return (
    <SafeAreaProvider>
      <SafeAreaView style={gaya.layar}>
        <StatusBar style="dark" />
        <View style={gaya.kepala}>
          <Text style={gaya.judul} accessibilityRole="header">AEROPROTECT</Text>
          {!!server && !mengatur && (
            <Pressable onPress={() => setMengatur(true)} hitSlop={12} accessibilityRole="button">
              <Text style={gaya.tautan}>Server</Text>
            </Pressable>
          )}
        </View>
        <ScrollView contentContainerStyle={gaya.isi} keyboardShouldPersistTaps="handled">
          {server !== null && (tampilPengaturan
            ? <Pengaturan server={server} onSimpan={simpan} onBatal={() => setMengatur(false)} />
            : <Dashboard key={server} server={server} />)}
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const gaya = StyleSheet.create({
  layar: { flex: 1, backgroundColor: warna.latar },
  kepala: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12,
  },
  judul: { fontSize: 22, fontWeight: '800', color: warna.teks },
  tautan: { fontSize: 15, fontWeight: '600', color: warna.utama },
  isi: { padding: 16, paddingTop: 4, gap: 12 },
});
