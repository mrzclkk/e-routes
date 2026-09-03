import { render, screen } from '@testing-library/react-native';
import MapScreen from '../map';

jest.mock('../../../src/features/map/useNearbyStations', () => ({
  useNearbyStations: () => ({ stations: [] }),
}));

describe('MapScreen', () => {
  it('renders the map view', () => {
    render(<MapScreen />);
    expect(screen.getByTestId('map-view')).toBeTruthy();
  });
});
