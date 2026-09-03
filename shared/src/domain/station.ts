import type { Coordinate } from './geo.ts';

export type ConnectorType =
  | 'CCS2'
  | 'CHADEMO'
  | 'TYPE2_SOCKET'
  | 'TYPE2_CABLE'
  | 'TESLA'
  | 'SCHUKO'
  | 'UNKNOWN';

export type SocketStatus =
  | 'AVAILABLE'
  | 'OCCUPIED'
  | 'RESERVED'
  | 'OUT_OF_SERVICE'
  | 'UNKNOWN';

export interface Money {
  amount: number;
  currency: 'TRY';
}

export interface StationSocket {
  id: string;
  connector: ConnectorType;
  powerKw: number;
  status: SocketStatus;
  pricePerKwh: Money | null;
}

export interface StationSource {
  provider: string;
  providerStationId: string;
  fetchedAt: string;
}

export interface Station {
  id: string;
  name: string;
  operator: string | null;
  location: Coordinate;
  address: { line: string | null; city: string | null; district: string | null };
  sockets: StationSocket[];
  maxPowerKw: number;
  minPricePerKwh: Money | null;
  availableSocketCount: number | null;
  totalSocketCount: number;
  liveDataAt: string | null;
  sources: StationSource[];
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
}
