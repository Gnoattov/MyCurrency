import { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen({ route }) {
  const { user } = route.params ?? {};
  const [coins, setCoins] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const response = await fetch('https://economia.awesomeapi.com.br/json/last/BTC-BRL,ETH-BRL,USD-BRL,EUR-BRL');
        const data = await response.json();
        const coinsArray = Object.values(data);
        setCoins(coinsArray);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#4A8FD4" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.welcome}>Olá, {user?.firstName || 'Usuário'}!</Text>
      <ScrollView>
        {coins.map(coin => (
          <View key={coin.code} style={styles.card}>
            <Text style={styles.code}>{coin.code}</Text>
            <Text style={styles.price}>R$ {parseFloat(coin.bid).toFixed(2)}</Text>
            <Text style={parseFloat(coin.pctChange) >= 0 ? styles.up : styles.down}>
              {coin.pctChange}%
            </Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111424', padding: 16 },
  center: { flex: 1, backgroundColor: '#111424', justifyContent: 'center', alignItems: 'center' },
  welcome: { color: '#FFF', fontSize: 20, marginBottom: 20 },
  card: { backgroundColor: '#1E2235', padding: 16, borderRadius: 12, marginBottom: 12 },
  code: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  price: { color: '#FFF', fontSize: 16, marginTop: 5 },
  up: { color: '#2ECC71', marginTop: 5 },
  down: { color: '#E74C3C', marginTop: 5 },
});