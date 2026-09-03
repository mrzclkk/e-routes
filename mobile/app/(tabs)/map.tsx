import { StyleSheet, View } from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';
import { mapProvider } from '../../src/components/MapProvider';
import { useNearbyStations } from '../../src/features/map/useNearbyStations';

const TURKEY_REGION: Region = {
  latitude: 39.0,
  longitude: 35.2,
  latitudeDelta: 8,
  longitudeDelta: 8,
};

export default function MapScreen() {
  const { stations } = useNearbyStations(TURKEY_REGION);

  return (
    <View style={styles.container}>
      <MapView
        testID="map-view"
        style={styles.map}
        provider={mapProvider}
        initialRegion={TURKEY_REGION}
      >
        {stations.map((station) => (
          <Marker
            key={station.id}
            coordinate={{ latitude: station.location.lat, longitude: station.location.lon }}
            title={station.name}
          />
        ))}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
});
