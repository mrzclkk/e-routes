import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Button from '@/components/Button';
import { mapAppOptions, openDirections, type MapApp } from '@/services';
import type { Coords } from '@/types';
import { colors, spacing, type as typeScale } from '@/theme';

type Props = {
  destination: Coords;
  destinationLabel?: string;
  /** Verilmezse harita uygulaması kullanıcının o anki konumundan başlıyor. */
  origin?: Coords | null;
  /** `dikey`: butonlar alt alta (dar ama yüksek yerlerde, ör. rota kartı). */
  yon?: 'yatay' | 'dikey';
  /**
   * `quiet`: çerçevesiz, "bağlantı" ağırlığında. Asıl eylemin (ör. "Rotayı
   * Başlat") yanında dururken çerçeveli hâlleri onunla eşit ağırlıkta
   * görünüyordu.
   */
  variant?: 'secondary' | 'quiet';
  style?: View['props']['style'];
};

/**
 * Yol tarifini devretme butonları — kartın içinde, yan yana.
 *
 * Önce tek buton + alttan açılan seçici vardı; "hangi uygulama" sorusu
 * fazladan iki dokunuş demekti. Seçenek sayısı iki olduğu için ikisini de
 * doğrudan göstermek hem daha az dokunuş hem daha az sürpriz.
 *
 * Uygulama kendi rotasını zaten hesaplıyor (Rota sekmesi); bunlar sürüş
 * sırasında sesli yönlendirme için işi Apple/Google Haritalar'a DEVREDİYOR.
 */
export default function MapAppButtons({
  destination,
  destinationLabel,
  origin,
  yon = 'yatay',
  variant = 'secondary',
  style,
}: Props) {
  const [hata, setHata] = useState<string | null>(null);
  const secenekler = mapAppOptions();

  const ac = async (app: MapApp) => {
    setHata(null);
    const acildi = await openDirections(app, destination, destinationLabel, origin);
    if (!acildi) setHata('Uygulama açılamadı. Kaldırılmış olabilir, diğerini dene.');
  };

  return (
    <View style={style}>
      <View style={yon === 'dikey' ? styles.sutun : styles.satir}>
        {secenekler.map((secenek) => (
          <Button
            key={secenek.id}
            label={secenek.label}
            variant={variant}
            onPress={() => void ac(secenek.id)}
            style={yon === 'dikey' ? undefined : styles.buton}
          />
        ))}
      </View>
      {hata ? <Text style={styles.hata}>{hata}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  satir: { flexDirection: 'row', gap: spacing.sm },
  sutun: { gap: spacing.sm },
  // İkisi eşit genişlikte: biri diğerinden uzun etiketli diye daha geniş
  // görünmesin, "hangisi asıl seçenek" izlenimi doğmasın.
  buton: { flex: 1 },
  hata: { ...typeScale.caption, color: colors.danger, marginTop: spacing.xs },
});
