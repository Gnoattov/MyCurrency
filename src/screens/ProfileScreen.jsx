import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ProfileScreen({ navigation, route }) {
  const { user } = route.params ?? {};

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Perfil</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Nome:</Text>
        <Text style={styles.value}>{user?.firstName} {user?.lastName}</Text>
        <Text style={styles.label}>Email:</Text>
        <Text style={styles.value}>{user?.email}</Text>
      </View>
      <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('Login')}>
        <Text style={styles.buttonText}>Sair</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111424', padding: 20 },
  title: { color: '#FFF', fontSize: 28, fontWeight: 'bold', marginBottom: 30 },
  card: { backgroundColor: '#1E2235', padding: 20, borderRadius: 12 },
  label: { color: '#8A8F9E', fontSize: 14, marginTop: 10 },
  value: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  button: { backgroundColor: '#E74C3C', padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 30 },
  buttonText: { color: '#FFF', fontWeight: 'bold' },
});