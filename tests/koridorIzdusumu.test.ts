import { describe, expect, it } from 'vitest';
import { cumulativeAlong, koridorIzdusumcusu, projectOntoPolyline } from '@/utils/geo';
import type { Coords } from '@/types';

/** Tekrarlanabilir sözde-rastgele (testler kararlı olsun). */
function rastgele(tohum: number) {
  let s = tohum;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** İstanbul → Ankara ölçeğinde kıvrımlı bir çizgi. */
function cizgi(r: () => number, n: number): Coords[] {
  const out: Coords[] = [];
  let lat = 41.0;
  let lon = 29.0;
  for (let i = 0; i < n; i += 1) {
    out.push({ latitude: lat, longitude: lon });
    lat += (r() - 0.6) * 0.02;
    lon += r() * 0.02;
  }
  return out;
}

describe('koridorIzdusumcusu', () => {
  it('koridor içindeki her nokta için kaba kuvvetle birebir aynı sonucu verir', () => {
    const r = rastgele(7);
    const hat = cizgi(r, 400);
    const kum = cumulativeAlong(hat);
    const PAY = 600;
    const izdus = koridorIzdusumcusu(hat, kum, PAY);
    let icerde = 0;
    for (let i = 0; i < 4000; i += 1) {
      const p = { latitude: 40.0 + r() * 2, longitude: 28.5 + r() * 9 };
      const kaba = projectOntoPolyline(p, hat, kum);
      const hizli = izdus(p);
      if (kaba.perpendicularMeters <= PAY) {
        icerde += 1;
        expect(hizli).not.toBeNull();
        expect(hizli!.perpendicularMeters).toBeCloseTo(kaba.perpendicularMeters, 6);
        expect(hizli!.progressMeters).toBeCloseTo(kaba.progressMeters, 6);
      } else if (hizli) {
        expect(hizli.perpendicularMeters).toBeGreaterThan(PAY);
      }
    }
    // Test gerçekten koridor içi noktaları da denesin.
    const yakin = hat.slice(0, 300).map((c, i) => ({
      latitude: c.latitude + (i % 2 ? 0.003 : -0.003),
      longitude: c.longitude,
    }));
    for (const p of yakin) {
      const kaba = projectOntoPolyline(p, hat, kum);
      const hizli = izdus(p);
      if (kaba.perpendicularMeters <= PAY) {
        icerde += 1;
        expect(hizli!.progressMeters).toBeCloseTo(kaba.progressMeters, 6);
        expect(hizli!.perpendicularMeters).toBeCloseTo(kaba.perpendicularMeters, 6);
      }
    }
    expect(icerde).toBeGreaterThan(100);
  });

  it('koridordan uzak noktada null döner', () => {
    const hat = [
      { latitude: 40, longitude: 30 },
      { latitude: 40, longitude: 30.1 },
    ];
    const izdus = koridorIzdusumcusu(hat, cumulativeAlong(hat), 600);
    expect(izdus({ latitude: 40.5, longitude: 30.05 })).toBeNull();
  });
});
