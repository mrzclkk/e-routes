import { useCallback, useMemo, useState } from 'react';
import { Keyboard, Platform, ScrollView, SectionList, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Button from '@/components/Button';
import PressableScale from '@/components/PressableScale';
import SearchField from '@/components/SearchField';
import Sheet from '@/components/Sheet';
import { TURKEY_PROVINCES, type Province } from '@/data/turkeyProvinces';
import type { ProvinceSelection } from '@/hooks';
import { DOKUNMA_MIN, HIT_SLOP_MIN, radius, spacing } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

export type { ProvinceSelection };

type Props = {
  visible: boolean;
  onClose: () => void;
  value: ProvinceSelection;
  onChange: (next: ProvinceSelection) => void;
};

/**
 * Türkiye'nin 81 ili, seçilen ilin ilçeleri açılır ve çoklu seçilebilir.
 *
 * İki aşamalı: önce il seçiliyor (tek seçim — kullanıcı aynı anda birden
 * çok ilin istasyonlarını görmek istemiyor, "nereye gidiyorum" sorusunun
 * cevabı tek). İl seçilince o ilin ilçeleri **aynı panelde** açılıyor, ayrı
 * bir ekrana geçmiyor — geri gelip ili değiştirmek tek dokunuş kalsın diye.
 *
 * İlçede çoklu seçim: kullanıcı "Kadıköy ve Üsküdar" gibi birkaçını
 * işaretleyebilir. Hiç ilçe işaretlenmemişse ilin TAMAMI anlamına geliyor —
 * "önce hepsi, sonra daralt" akışı, "önce hiçbiri, sonra ekle"den daha az
 * dokunuş istiyor.
 */
export default function ProvincePicker({ visible, onClose, value, onChange }: Props) {
  // Kapandığında taslağı bırak; yeniden açılış kayıtlı seçimden başlasın.
  // İçerik, kapanış animasyonu BİTENE kadar ekranda kalır (`Sheet.onClosed`) —
  // hemen sökülürse panel aşağı kaymadan kayboluyordu.
  const [monte, setMonte] = useState(visible);
  if (visible && !monte) setMonte(true);
  if (!monte) return null;
  return (
    <ProvincePickerContent
      visible={visible}
      onClose={onClose}
      value={value}
      onChange={onChange}
      onClosed={() => setMonte(false)}
    />
  );
}

function ProvincePickerContent({
  visible,
  onClose,
  value,
  onChange,
  onClosed,
}: Props & { onClosed: () => void }) {
  const styles = useStyles();
  const colors = useColors();
  // Panel içi geçici seçim: kullanıcı "Uygula"ya basana kadar dışarıya
  // yansımıyor, "X"e basıp vazgeçebilsin.
  const [taslakIl, setTaslakIl] = useState<string | null>(value?.province ?? null);
  const [taslakIlceler, setTaslakIlceler] = useState<string[]>(value?.districts ?? []);
  // Tek arama kutusu iki listeye birden hizmet ediyor: il görünümündeyken
  // illeri, ilçe görünümündeyken ilçeleri süzüyor. Görünüm değişince
  // sıfırlanıyor -- kalan sorgu yeni listeyi sessizce budardı.
  const [arama, setArama] = useState('');

  const secilenIl = useMemo(
    () => TURKEY_PROVINCES.find((p) => p.name === taslakIl) ?? null,
    [taslakIl],
  );

  const ilSec = useCallback((province: Province) => {
    // Liste değişiyor; açık kalan klavye yeni (ilçe) listesinin yarısını örter.
    // İlçe aramak isteyen kutuya yeniden dokunur.
    Keyboard.dismiss();
    setTaslakIlceler([]);
    setArama('');
    setTaslakIl((onceki) => {
      // Aynı ile tekrar basmak ilçe listesini kapatıp ile geri dönüyor.
      if (onceki === province.name) return null;
      return province.name;
    });
  }, []);

  /** Türkçe'ye duyarlı küçültme: "İzmir" araması "izmir" ile eşleşmeli. */
  const sorgu = arama.trim().toLocaleLowerCase('tr');

  const filtrelenmisBolumler = useMemo(() => {
    if (!sorgu) return ILLER_BOLUMLU;
    return ILLER_BOLUMLU.map((bolum) => ({
      ...bolum,
      data: bolum.data.filter((il) => il.name.toLocaleLowerCase('tr').includes(sorgu)),
    })).filter((bolum) => bolum.data.length > 0);
  }, [sorgu]);

  const filtrelenmisIlceler = useMemo(() => {
    if (!secilenIl) return [];
    if (!sorgu) return secilenIl.districts;
    return secilenIl.districts.filter((ilce) => ilce.toLocaleLowerCase('tr').includes(sorgu));
  }, [secilenIl, sorgu]);

  const ilceyiCevir = useCallback((ilce: string) => {
    setTaslakIlceler((onceki) =>
      onceki.includes(ilce) ? onceki.filter((i) => i !== ilce) : [...onceki, ilce],
    );
  }, []);

  const uygula = useCallback(() => {
    onChange(taslakIl ? { province: taslakIl, districts: taslakIlceler } : null);
    onClose();
  }, [taslakIl, taslakIlceler, onChange, onClose]);

  const temizle = useCallback(() => {
    setTaslakIl(null);
    setTaslakIlceler([]);
    onChange(null);
    onClose();
  }, [onChange, onClose]);

  return (
    <Sheet
      visible={visible}
      onClosed={onClosed}
      onClose={onClose}
      title={secilenIl ? secilenIl.name : 'İl seç'}
      action={taslakIl ? { label: 'Temizle', onPress: temizle } : undefined}
      closeLabel="İptal"
      // İl listesi kendi VirtualizedList'ini (SectionList) taşıyor; React
      // Native bunun düz bir ScrollView içine sarılmasına izin vermiyor.
      // İlçe görünümü de tutarlılık için aynı yolu izliyor, kendi ScrollView'ı var.
      scrollable={false}
    >
      <SearchField
        value={arama}
        onChangeText={setArama}
        placeholder={secilenIl ? 'İlçe ara' : 'İl ara'}
        accessibilityLabel={secilenIl ? 'İlçe ara' : 'İl ara'}
      />

      {secilenIl ? (
        <ScrollView
          style={styles.sabitAlan}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <PressableScale
            feedback="row"
            haptic={false}
            accessibilityRole="button"
            accessibilityLabel="İl listesine geri dön"
            onPress={() => {
              setArama('');
              setTaslakIl(null);
            }}
            style={styles.geriSatiri}
          >
            <MaterialCommunityIcons name="chevron-left" size={20} color={colors.inkSoft} />
            <Text style={styles.geriMetni}>Tüm iller</Text>
          </PressableScale>

          {/* Arama sırasında gizli: "Tümü" bir ilçe değil, sorguyla eşleşmesi
              de beklenmiyor -- süzülmüş listenin başında durması kafa karıştırır. */}
          {sorgu ? null : (
            <>
              <PressableScale
                feedback="toggle"
                accessibilityRole="checkbox"
                accessibilityState={{ checked: taslakIlceler.length === 0 }}
                accessibilityLabel={`${secilenIl.name} ilinin tamamı`}
                onPress={() => setTaslakIlceler([])}
                style={[styles.ilceSatiri, taslakIlceler.length === 0 && styles.ilceSatiriSecili]}
              >
                <Text style={styles.ilceMetni}>Tümü</Text>
                {taslakIlceler.length === 0 ? (
                  <MaterialCommunityIcons name="check" size={18} color={colors.brand} />
                ) : null}
              </PressableScale>

              <View style={styles.ayirac} />
            </>
          )}

          {filtrelenmisIlceler.length === 0 ? (
            <Text style={styles.bosSonuc}>Eşleşen ilçe yok</Text>
          ) : null}

          {filtrelenmisIlceler.map((ilce) => {
            const secili = taslakIlceler.includes(ilce);
            return (
              <PressableScale
                key={ilce}
                feedback="toggle"
                accessibilityRole="checkbox"
                accessibilityState={{ checked: secili }}
                accessibilityLabel={ilce}
                onPress={() => ilceyiCevir(ilce)}
                style={[styles.ilceSatiri, secili && styles.ilceSatiriSecili]}
              >
                <Text style={styles.ilceMetni}>{ilce}</Text>
                {secili ? (
                  <MaterialCommunityIcons name="check" size={18} color={colors.brand} />
                ) : null}
              </PressableScale>
            );
          })}
        </ScrollView>
      ) : (
        <SectionList
          sections={filtrelenmisBolumler}
          keyExtractor={(item) => item.name}
          style={styles.sabitAlan}
          stickySectionHeadersEnabled
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ListEmptyComponent={<Text style={styles.bosSonuc}>Eşleşen il yok</Text>}
          renderSectionHeader={({ section }) => (
            <Text style={styles.bolumBasligi}>{section.title}</Text>
          )}
          renderItem={({ item }) => (
            <PressableScale
              feedback="row"
              haptic={false}
              accessibilityRole="button"
              accessibilityLabel={item.name}
              onPress={() => ilSec(item)}
              style={styles.ilSatiri}
            >
              <Text style={styles.ilMetni}>{item.name}</Text>
              <MaterialCommunityIcons name="chevron-right" size={18} color={colors.inkMuted} />
            </PressableScale>
          )}
        />
      )}

      <Button label="Uygula" block onPress={uygula} style={styles.uygulaButonu} />
    </Sheet>
  );
}

/**
 * İller ilk harfe göre bölümlere ayrılıyor (A, B, C...) — 81 kalemlik düz
 * bir liste kaydırması uzun sürerdi, bölüm başlıkları gözü hızlı taşıyor.
 */
const ILLER_BOLUMLU = (() => {
  const gruplar = new Map<string, Province[]>();
  for (const il of TURKEY_PROVINCES) {
    const harf = il.name[0].toLocaleUpperCase('tr');
    if (!gruplar.has(harf)) gruplar.set(harf, []);
    gruplar.get(harf)!.push(il);
  }
  return [...gruplar.entries()].map(([title, data]) => ({ title, data }));
})();

const useStyles = makeStyles((c, t) => ({
  // Sabit yükseklik (maxHeight değil): VirtualizedList kendi görünüm
  // penceresini ölçebilmek için sınırlı ve kesin bir yüksekliğe ihtiyaç
  // duyuyor. İl listesi ve ilçe görünümü aynı alanı paylaşıyor.
  //
  // Arama kutusu eklenince panelin toplam boyu aynı kalsın diye kısaltıldı
  // (420 → 364): `Sheet` %85 ile sınırlı, taşarsa "Uygula" butonu kırpılırdı.
  //
  // `flexShrink: 1`: klavye açılınca `Sheet` klavyenin üstünde kalan alana
  // kısalıyor; liste bu yüksekliğe kadar küçülüp "Uygula"yı görünür tutuyor
  // (`minHeight` en az iki-üç satır bıraksın diye).
  sabitAlan: { height: 364, flexShrink: 1, minHeight: 96, marginTop: spacing.md },
  bosSonuc: { ...t.small, color: c.inkSoft, paddingVertical: spacing.lg },
  bolumBasligi: {
    ...t.caption,
    fontWeight: '700',
    color: c.inkSoft,
    backgroundColor: c.paper,
    paddingVertical: spacing.xs,
  },
  ilSatiri: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: HIT_SLOP_MIN,
    paddingHorizontal: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: c.separator,
  },
  ilMetni: { ...t.body },

  geriSatiri: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    marginBottom: spacing.xs,
  },
  geriMetni: { ...t.small, color: c.inkSoft },
  ayirac: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: c.separator,
    marginVertical: spacing.sm,
  },
  ilceSatiri: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // iOS'ta sıkı liste (38); Android'de Material'ın 48dp dokunma alt sınırı (denetim D8).
    minHeight: Platform.OS === 'android' ? DOKUNMA_MIN : HIT_SLOP_MIN - 6,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
  },
  ilceSatiriSecili: { backgroundColor: c.surfaceSunken },
  ilceMetni: { ...t.body },

  uygulaButonu: { marginTop: spacing.lg },
}));
