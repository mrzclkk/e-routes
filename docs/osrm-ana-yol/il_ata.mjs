// İl eşlemesi (ulke_analiz.py kullanır): stdin'den [{lat, lon}] okur, il adlarını JSON dizi olarak yazar.
// Çalıştırma: node --import tsx docs/osrm-ana-yol/il_ata.mjs < noktalar.json
import { readFileSync } from 'node:fs';
import { provinceForPoint } from '../../src/data/turkeyProvinces.ts';

const noktalar = JSON.parse(readFileSync(0, 'utf-8'));
const iller = noktalar.map((p) => provinceForPoint({ latitude: p.lat, longitude: p.lon }) ?? '?');
process.stdout.write(JSON.stringify(iller));
