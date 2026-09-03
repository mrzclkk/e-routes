import { render, screen } from '@testing-library/react-native';
import MapScreen from '../map';

jest.mock('../../../src/features/map/useNearbyStations', () => ({
  useNearbyStations: () => ({ stations: [] }),
}));

describe('MapScreen', () => {
  it('renders the map view', async () => {
    // @testing-library/react-native v14'te render() async - setRenderResult()
    // await edilen act() içinde çalışıyor, bu yüzden await şart.
    await render(<MapScreen />);
    expect(screen.getByTestId('map-view')).toBeTruthy();
  });
});
