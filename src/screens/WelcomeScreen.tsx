import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

/**
 * Faz 0'ın kabul kriteri: uygulama açıldığında görünen basit karşılama ekranı.
 * Faz 1'de yerini sekmeli navigasyon iskeletine bırakacak.
 */
export default function WelcomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.logo}>⚡</Text>
      <Text style={styles.title}>E-Route</Text>
      <Text style={styles.subtitle}>Hoş geldin!</Text>
      <Text style={styles.hint}>Elektrikli araçlar için şarj istasyonu ve rota planlayıcı.</Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 32,
  },
  logo: {
    fontSize: 56,
    marginBottom: 12,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#0f172a',
  },
  subtitle: {
    fontSize: 18,
    color: '#334155',
    marginTop: 4,
  },
  hint: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 20,
  },
});
