import { memo } from 'react';
import { Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { radius, spacing, type Palette } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';
import type { CurrentType } from '@/types';

const SEÇİSİZ_ÇAP = 30;
const SEÇİLİ_ÇAP = 44;

function tonRengi(currentType: CurrentType, colors: Palette): string {
  if (currentType === 'dc') return colors.dc;
  if (currentType === 'ac') return colors.ac;
  return colors.inkMuted;
}

/**
 * Tek istasyon pini (V2, spec K7): daire + beyaz şimşek + beyaz kenar.
 * Seçiliyken büyür ve alt uç kazanır (Apple balonu, `anchor={x:0.5,y:1}`);
 * seçisizken merkezden çapa (`anchor={x:0.5,y:0.5}`) — çağıran ekler.
 *
 * Google marker'ı bitmap'e çeviriyor: `secili` değişince pinin görünümü
 * değişmesi için `Marker`'ın `key`'ine seçili durum katılmalı (v1 kuralı,
 * `kararlar.md` → "marker bitmap tuzağı"); bu bileşen kendisi anımsamaz.
 */
/**
 * `React.memo`: harita çerçevesi kaydırıldığında/GPS her güncellendiğinde
 * üst bileşenler yeniden render oluyor — bu pin'in kendi girdileri
 * (`currentType`/`selected`/`label`) değişmediği sürece yeniden çalışmasına
 * gerek yok (`HaritaPini` bitmap'i yalnız ilk çizimde alıyor, ama React
 * ağacı yine de boşuna yeniden hesaplanıyordu).
 */
function StationMarker({
  currentType,
  selected = false,
  label,
}: {
  currentType: CurrentType;
  selected?: boolean;
  label?: string;
}) {
  const styles = useStyles();
  const colors = useColors();
  const renk = tonRengi(currentType, colors);
  const cap = selected ? SEÇİLİ_ÇAP : SEÇİSİZ_ÇAP;

  if (!selected) {
    return (
      <View style={styles.kap}>
        <View
          style={[
            styles.daire,
            { width: cap, height: cap, borderRadius: cap / 2, backgroundColor: renk },
          ]}
        >
          <MaterialCommunityIcons name="lightning-bolt" size={16} color={colors.onInk} />
        </View>
        {label ? (
          <Text style={styles.etiket} numberOfLines={1}>
            {label}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.kap}>
      <View style={styles.balonKap}>
        <View
          style={[
            styles.daire,
            { width: cap, height: cap, borderRadius: cap / 2, backgroundColor: renk },
          ]}
        >
          <MaterialCommunityIcons name="lightning-bolt" size={22} color={colors.onInk} />
        </View>
        <View style={[styles.uc, { borderTopColor: renk }]} />
      </View>
      {label ? (
        <Text style={[styles.etiket, styles.etiketSecili]} numberOfLines={1}>
          {label}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  kap: { alignItems: 'center' },
  balonKap: { alignItems: 'center' },
  // Gölge YOK: `shadow*`, harita marker'ı bitmap'e çevrilirken dairenin
  // sınırlarını aşıp haritada saydam köşeli bir kare gibi görünüyordu
  // (kullanıcı gerçek cihazda bildirdi). Beyaz kenarlık (`borderWidth`)
  // zeminden ayrışmaya yetiyor.
  daire: {
    borderWidth: 2,
    borderColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uc: {
    width: 0,
    height: 0,
    borderLeftWidth: 7,
    borderRightWidth: 7,
    borderTopWidth: 9,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    marginTop: -2,
  },
  // Zemin YOK'tan zemin VAR'a: altta duran harita, bina/yol adı gibi kendi
  // etiketlerini çiziyor; ikisi aynı noktaya denk gelince metin metnin
  // içinden geçip okunmaz oluyordu (kullanıcı gerçek cihazda bildirdi,
  // "Trugo" etiketi "… Fakültesi" yazısının içinden geçiyordu). Kapsül zemin
  // altındaki her şeyi örtüp okunurluğu garantiliyor.
  etiket: {
    ...t.footnote,
    fontWeight: '600',
    color: c.ink,
    marginTop: 2,
    maxWidth: 140,
    backgroundColor: c.surface,
    paddingHorizontal: spacing.xs,
    paddingVertical: 1,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  etiketSecili: { fontWeight: '700' },
}));

export default memo(StationMarker);
