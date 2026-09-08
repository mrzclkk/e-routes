import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import OptionRow from '@/components/OptionRow';
import Sheet from '@/components/Sheet';
import { mapAppOptions, openDirections, type MapApp } from '@/services';
import type { Coords } from '@/types';
import { colors, spacing, type as typeScale } from '@/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  destination: Coords;
  destinationLabel?: string;
  /** Verilmezse harita uygulaması kullanıcının o anki konumundan başlıyor. */
  origin?: Coords | null;
};

/**
 * "Hangi harita uygulamasında açılsın?" seçici.
 *
 * Uygulama kendi rotasını zaten hesaplıyor (Rota sekmesi); bu, sürüş sırasında
 * sesli yönlendirme için işi Apple/Google Haritalar'a DEVRETMEK içindir --
 * ikisi farklı iş, o yüzden ayrı butonlar.
 *
 * Seçim hatırlanmıyor: her seferinde soruyor. Kalıcı tercih (profilde
 * `preferredSort` gibi) sonradan eklenebilir; şu an kullanıcının hangisini
 * istediği yolculuğa göre değişebiliyor.
 */
export default function MapAppPicker({
  visible,
  onClose,
  destination,
  destinationLabel,
  origin,
}: Props) {
  const [hata, setHata] = useState<string | null>(null);

  const sec = async (app: MapApp) => {
    setHata(null);
    const acildi = await openDirections(app, destination, destinationLabel, origin);
    if (acildi) {
      onClose();
      return;
    }
    setHata('Uygulama açılamadı. Kaldırılmış olabilir, başka bir seçenek dene.');
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Nerede açılsın?" closeLabel="Vazgeç">
      {mapAppOptions().map((secenek) => (
        <OptionRow
          key={secenek.id}
          label={secenek.label}
          hint={secenek.hint}
          // Kalıcı bir tercih tutulmadığı için hiçbiri işaretli değil.
          selected={false}
          onPress={() => void sec(secenek.id)}
        />
      ))}
      {hata ? <Text style={styles.hata}>{hata}</Text> : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  hata: { ...typeScale.small, color: colors.danger, marginTop: spacing.md },
});
