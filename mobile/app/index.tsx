import { Redirect } from 'expo-router';

/** Uygulama kökü (`/`) doğrudan harita sekmesine yönlendirir. */
export default function Index() {
  return <Redirect href="/map" />;
}
