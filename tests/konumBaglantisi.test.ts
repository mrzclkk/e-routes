import { describe, expect, it } from 'vitest';
import { BAGLANTI_MAX_M, BAGLANTI_MIN_M, konumBaglantisi } from '@/utils/konumBaglantisi';
import type { Coords } from '@/types';

const ROTA: Coords = { latitude: 40.7602, longitude: 30.3442 };

/** Rota noktasının `metre` kadar kuzeyinde bir konum (1° enlem ≈ 111 km). */
function kuzeyde(metre: number): Coords {
  return { latitude: ROTA.latitude + metre / 111_000, longitude: ROTA.longitude };
}

describe('konumBaglantisi', () => {
  it('rotaya git ve rotadan çıkma aşamalarında konumdan rotaya çizgi verir', () => {
    const konum = kuzeyde(80);
    expect(konumBaglantisi('toRoute', konum, ROTA)).toEqual([konum, ROTA]);
    expect(konumBaglantisi('offRoute', konum, ROTA)).toEqual([konum, ROTA]);
  });

  it('rotadayken ve varışta çizgi yok: ok zaten rotaya oturmuş noktada', () => {
    const konum = kuzeyde(80);
    expect(konumBaglantisi('guiding', konum, ROTA)).toBeNull();
    expect(konumBaglantisi('arrived', konum, ROTA)).toBeNull();
  });

  it('konum yoksa çizgi yok', () => {
    expect(konumBaglantisi('toRoute', null, ROTA)).toBeNull();
  });

  it('GPS gürültüsü kadar yakınsa çizgi yok', () => {
    expect(konumBaglantisi('toRoute', kuzeyde(BAGLANTI_MIN_M - 3), ROTA)).toBeNull();
    expect(konumBaglantisi('toRoute', kuzeyde(BAGLANTI_MIN_M + 3), ROTA)).not.toBeNull();
  });

  it('çok uzaktaysa ekranı kesen uzun çizgi çizilmez', () => {
    expect(konumBaglantisi('offRoute', kuzeyde(BAGLANTI_MAX_M - 10), ROTA)).not.toBeNull();
    expect(konumBaglantisi('offRoute', kuzeyde(BAGLANTI_MAX_M + 50), ROTA)).toBeNull();
    expect(konumBaglantisi('toRoute', kuzeyde(5_000), ROTA)).toBeNull();
  });
});
