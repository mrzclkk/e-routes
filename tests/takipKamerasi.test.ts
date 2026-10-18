import { describe, expect, it } from 'vitest';
import { takipKamerasi } from '@/screens/home/takipKamerasi';

const KONUM = { latitude: 40.77, longitude: 30.39 };

describe('takipKamerasi', () => {
  it('takip kapalıyken ya da konum yokken kamera oynamaz', () => {
    expect(takipKamerasi('follow', 'none', KONUM)).toBeNull();
    expect(takipKamerasi('follow', 'follow', null)).toBeNull();
  });

  it('takip AZ ÖNCE açıldıysa oynamaz (konum tuşunun odaklanması sürüyor)', () => {
    expect(takipKamerasi('none', 'follow', KONUM)).toBeNull();
  });

  it('takipte yeni konum: yalnız merkez kayar, açıya dokunulmaz', () => {
    expect(takipKamerasi('follow', 'follow', KONUM)).toEqual({ center: KONUM });
  });

  it('pusula kipi sürerken dokunmaz: kamerayı PusulaTakibi merkez + yönle tek çağrıda taşır', () => {
    // Eskiden burada yalnız merkezli bir çağrı gidiyor, pusulanın yalnız yönlü
    // çağrısıyla birbirini yarıda kesiyordu (konum tuşu ilk dokunuşta konuma dönemiyordu).
    expect(takipKamerasi('heading', 'heading', KONUM)).toBeNull();
  });

  it('pusuladan takibe dönünce harita KUZEYE döner', () => {
    expect(takipKamerasi('heading', 'follow', KONUM)).toEqual({ center: KONUM, heading: 0 });
  });

  it('takipten pusulaya geçerken açıyı pusula verir, burada sıfırlanmaz', () => {
    expect(takipKamerasi('follow', 'heading', KONUM)).toEqual({ center: KONUM });
  });
});
