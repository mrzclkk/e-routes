import { StyleSheet, Text, View } from 'react-native';

export default function RouteScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Rota planlama — Faz 5’te geliyor.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  text: { fontSize: 15 },
});
