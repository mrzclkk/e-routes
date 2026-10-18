import { describe, expect, it } from 'vitest';
import { metrePerPt, TAKIP_ESIGI, takipGorunumunde } from '@/utils/takipGorunumu';

const KONUM = { latitude: 40.76, longitude: 30.34 };

/** KONUM'dan doğuya `pt` ekran noktası kaymış merkez (verilen zoom'da). */
function doguya(pt: number, zoom: number) {
  const metre = pt * metrePerPt(KONUM.latitude, zoom);
  const derece = metre / (111_320 * Math.cos((KONUM.latitude * Math.PI) / 180));
  return { latitude: KONUM.latitude, longitude: KONUM.longitude + derece };
}

describe('metrePerPt', () => {
  it("ekvatorda z0'da ~156 km, her zoom yarıya iner", () => {
    expect(metrePerPt(0, 0)).toBeCloseTo(156543.03, 1);
    expect(metrePerPt(40.76, 17) / metrePerPt(40.76, 16)).toBeCloseTo(0.5, 9);
  });
});

describe('takipGorunumunde', () => {
  it('konumun üstündeki kamera görünümde', () => {
    expect(takipGorunumunde({ center: KONUM, zoom: 15 }, { center: KONUM })).toBe(true);
  });

  it('eşiğin altındaki kayma görünümde (sürüşte kamera araca biraz geriden yetişir)', () => {
    const z = 17;
    expect(
      takipGorunumunde({ center: doguya(TAKIP_ESIGI.pt - 5, z), zoom: z }, { center: KONUM }),
    ).toBe(true);
  });

  it('eşiği aşan kayma görünümde DEĞİL (istasyona odaklanma, elle kaydırma)', () => {
    const z = 15;
    expect(
      takipGorunumunde({ center: doguya(TAKIP_ESIGI.pt + 5, z), zoom: z }, { center: KONUM }),
    ).toBe(false);
  });

  it('kayma ekran noktasıyla ölçülür: aynı metre uzakta yakınlaşınca görünümden çıkar', () => {
    const merkez = doguya(40, 15); // z15'te 40 pt
    expect(takipGorunumunde({ center: merkez, zoom: 15 }, { center: KONUM })).toBe(true);
    expect(takipGorunumunde({ center: merkez, zoom: 17 }, { center: KONUM })).toBe(false); // 160 pt
  });

  it('sürüş hedefi: zoom, yön ve eğim farkı da görünümden çıkarır', () => {
    const hedef = { center: KONUM, zoom: 17, heading: 90, pitch: 45 };
    expect(takipGorunumunde({ ...hedef }, hedef)).toBe(true);
    expect(takipGorunumunde({ ...hedef, zoom: 15.5 }, hedef)).toBe(false);
    expect(takipGorunumunde({ ...hedef, heading: 140 }, hedef)).toBe(false);
    expect(takipGorunumunde({ ...hedef, pitch: 0 }, hedef)).toBe(false);
    expect(takipGorunumunde({ ...hedef, heading: 100, pitch: 40, zoom: 17.3 }, hedef)).toBe(true);
  });

  it('yön farkı 360°ü sarar: 355° ile 5° arası 10°', () => {
    const hedef = { center: KONUM, zoom: 17, heading: 5 };
    expect(takipGorunumunde({ center: KONUM, zoom: 17, heading: 355 }, hedef)).toBe(true);
  });

  it('hedefte verilmeyen alanlar karşılaştırılmaz (ana ekran yalnız merkezi verir)', () => {
    expect(
      takipGorunumunde({ center: KONUM, zoom: 12, heading: 200, pitch: 60 }, { center: KONUM }),
    ).toBe(true);
  });

  it('zoom bilinmiyorsa merkez karşılaştırılamaz: görünümde sayılır (kip değişir, eski davranış)', () => {
    expect(takipGorunumunde({ center: doguya(500, 15) }, { center: KONUM })).toBe(true);
  });
});
