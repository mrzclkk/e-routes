import { Linking, Platform } from 'react-native';
import type { Coords } from '@/types';

/** Kullanıcının yol tarifini devredebileceği harita uygulamaları. */
export type MapApp = 'apple' | 'google' | 'other';

export interface MapAppOption {
  id: MapApp;
  label: string;
  hint: string;
}

/**
 * Bu platformda sunulacak seçenekler.
 *
 * Apple Maps yalnızca iOS'ta var. Android'de Google Maps'e ek olarak
 * `geo:` şemasıyla sistemin kendi seçicisi sunuluyor — kullanıcının Yandex,
 * Waze gibi başka bir uygulaması olabilir, onu bizim listelememize gerek yok.
 */
export function mapAppOptions(): MapAppOption[] {
  if (Platform.OS === 'ios') {
    return [
      { id: 'apple', label: 'Apple Haritalar', hint: 'iOS ile birlikte gelir' },
      { id: 'google', label: 'Google Haritalar', hint: 'Kurulu değilse tarayıcıda açılır' },
    ];
  }
  return [
    { id: 'google', label: 'Google Haritalar', hint: 'Kurulu değilse tarayıcıda açılır' },
    { id: 'other', label: 'Başka bir uygulama', hint: 'Telefondaki harita uygulamalarını sorar' },
  ];
}

/**
 * Yol tarifi bağlantısı.
 *
 * NEDEN GOOGLE İÇİN `https` ŞEMASI: `comgooglemaps://` ile uygulamanın kurulu
 * olup olmadığını sormak iOS'ta `LSApplicationQueriesSchemes` girdisi
 * gerektiriyor; o olmadan `canOpenURL` her zaman `false` dönüyor ve seçenek
 * yanlışlıkla "yok" görünüyor. Evrensel `https` bağlantısı bu sorunu tümden
 * atlıyor: uygulama kuruluysa onu açıyor, değilse tarayıcıda Google Haritalar
 * açılıyor -- iki durumda da kullanıcı yol tarifini görüyor.
 *
 * `origin` verilmezse uygulamalar kullanıcının o anki konumunu başlangıç
 * alıyor; rota ekranındaki gibi başlangıç elle seçilmişse geçiliyor.
 */
export function directionsUrl(
  app: MapApp,
  destination: Coords,
  destinationLabel?: string,
  origin?: Coords | null,
): string {
  const hedef = `${destination.latitude},${destination.longitude}`;
  const baslangic = origin ? `${origin.latitude},${origin.longitude}` : '';

  if (app === 'google') {
    const parcalar = [
      'https://www.google.com/maps/dir/?api=1',
      `destination=${hedef}`,
      'travelmode=driving',
    ];
    if (baslangic) parcalar.push(`origin=${baslangic}`);
    return parcalar.join('&');
  }

  if (app === 'apple') {
    // `dirflg=d` sürüş; `saddr` boş bırakılırsa Apple Haritalar mevcut
    // konumdan başlıyor.
    const parcalar = [`daddr=${hedef}`, 'dirflg=d'];
    if (baslangic) parcalar.push(`saddr=${baslangic}`);
    return `maps://?${parcalar.join('&')}`;
  }

  // Android'in şema seçicisi. Etiket `q=` içinde gidiyor ki seçici listesinde
  // istasyonun adı görünsün.
  const etiket = destinationLabel ? `(${destinationLabel})` : '';
  return `geo:${hedef}?q=${hedef}${encodeURIComponent(etiket)}`;
}

/**
 * Seçilen uygulamada yol tarifini açar.
 *
 * Açılamazsa `false` dönüyor, fırlatmıyor: ekran bunu kullanıcıya
 * anlaşılır bir mesajla söylüyor (uygulama kaldırılmış olabilir).
 */
export async function openDirections(
  app: MapApp,
  destination: Coords,
  destinationLabel?: string,
  origin?: Coords | null,
): Promise<boolean> {
  try {
    await Linking.openURL(directionsUrl(app, destination, destinationLabel, origin));
    return true;
  } catch {
    return false;
  }
}
