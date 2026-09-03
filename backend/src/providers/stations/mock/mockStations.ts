import type { Station } from '../../../../../shared/src/index.ts';

/**
 * İstanbul–Ankara–İzmir korkoridoru boyunca örnek veri. Yalnızca Faz 2
 * geliştirme/test amaçlı — gerçek istasyon bilgisi değildir.
 */
export const MOCK_STATIONS: Station[] = [
  {
    id: 'mock-kinali',
    name: 'Kınalı Dinlenme Tesisi',
    operator: 'ZES',
    location: { lat: 41.13, lon: 28.55 },
    address: { line: 'TEM Otoyolu Kınalı Mevkii', city: 'İstanbul', district: 'Silivri' },
    sockets: [
      { id: 'kinali-1', connector: 'CCS2', powerKw: 150, status: 'AVAILABLE', pricePerKwh: { amount: 9.5, currency: 'TRY' } },
      { id: 'kinali-2', connector: 'CHADEMO', powerKw: 50, status: 'OCCUPIED', pricePerKwh: { amount: 9.5, currency: 'TRY' } },
    ],
    maxPowerKw: 150,
    minPricePerKwh: { amount: 9.5, currency: 'TRY' },
    availableSocketCount: 1,
    totalSocketCount: 2,
    liveDataAt: null,
    sources: [],
    confidence: 'LOW',
  },
  {
    id: 'mock-izmit',
    name: 'İzmit Şarj İstasyonu',
    operator: 'Trugo',
    location: { lat: 40.77, lon: 29.94 },
    address: { line: 'D-100 üzeri', city: 'Kocaeli', district: 'İzmit' },
    sockets: [
      { id: 'izmit-1', connector: 'CCS2', powerKw: 120, status: 'AVAILABLE', pricePerKwh: null },
    ],
    maxPowerKw: 120,
    minPricePerKwh: null,
    availableSocketCount: 1,
    totalSocketCount: 1,
    liveDataAt: null,
    sources: [],
    confidence: 'LOW',
  },
  {
    id: 'mock-bolu',
    name: 'Bolu Dağı Şarj Noktası',
    operator: 'Eşarj',
    location: { lat: 40.73, lon: 31.6 },
    address: { line: 'Bolu Dağı Geçidi', city: 'Bolu', district: 'Merkez' },
    sockets: [
      { id: 'bolu-1', connector: 'TYPE2_CABLE', powerKw: 22, status: 'UNKNOWN', pricePerKwh: null },
      { id: 'bolu-2', connector: 'CCS2', powerKw: 180, status: 'AVAILABLE', pricePerKwh: { amount: 10.2, currency: 'TRY' } },
    ],
    maxPowerKw: 180,
    minPricePerKwh: { amount: 10.2, currency: 'TRY' },
    availableSocketCount: 1,
    totalSocketCount: 2,
    liveDataAt: null,
    sources: [],
    confidence: 'LOW',
  },
  {
    id: 'mock-ankara-merkez',
    name: 'Ankara Merkez Şarj İstasyonu',
    operator: 'ZES',
    location: { lat: 39.93, lon: 32.85 },
    address: { line: 'Kızılay', city: 'Ankara', district: 'Çankaya' },
    sockets: [
      { id: 'ankara-1', connector: 'CCS2', powerKw: 100, status: 'AVAILABLE', pricePerKwh: { amount: 9.9, currency: 'TRY' } },
    ],
    maxPowerKw: 100,
    minPricePerKwh: { amount: 9.9, currency: 'TRY' },
    availableSocketCount: 1,
    totalSocketCount: 1,
    liveDataAt: null,
    sources: [],
    confidence: 'LOW',
  },
];
