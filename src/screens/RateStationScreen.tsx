import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import {
  Button,
  ListRow,
  ListSection,
  SheetHeader,
  StarRating,
  useKlavyeBitti,
} from '@/components';
import { useStationRatings } from '@/hooks';
import type { RootStackParamList } from '@/navigation/types';
import type { StationRating } from '@/types';
import { radius, spacing } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

/**
 * Puan verme sayfası (V2) — native iOS sayfası olarak açılır.
 *
 * Form, puanlar Firestore'dan gelene kadar ÇİZİLMEZ ve ayrı bileşende
 * `key={myRating?.id ?? 'yeni'}` ile kurulur: alanlar `useState(myRating?.…)`
 * ile başlıyor ve bu yalnız ilk render'da çalışıyor. Aynı bileşende kalsaydı
 * daha önce puan vermiş kullanıcıya form boş açılırdı — projede iki kez
 * yaşanan hata (kararlar.md, "Faz 6'da bulunan hata").
 */
export default function RateStationScreen() {
  const styles = useStyles();
  const colors = useColors();
  const navigation = useNavigation();
  const { station } = useRoute<RouteProp<RootStackParamList, 'RateStation'>>().params;
  const { myRating, loading, busy, error, submitRating, removeRating } = useStationRatings(
    station.id,
  );

  return (
    <ScrollView
      style={styles.dolu}
      contentContainerStyle={styles.icerik}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      automaticallyAdjustKeyboardInsets
    >
      <SheetHeader
        layout="large"
        title={myRating ? 'Puanın' : 'Puan ver'}
        subtitle={station.name}
        onClose={() => navigation.goBack()}
      />
      {loading ? (
        <ActivityIndicator color={colors.inkSoft} style={styles.yukleniyor} />
      ) : (
        <PuanFormu
          key={myRating?.id ?? 'yeni'}
          myRating={myRating}
          busy={busy}
          error={error}
          onSubmit={async (puan, yorum) => {
            if (await submitRating(puan, yorum)) navigation.goBack();
          }}
          onDelete={async () => {
            if (await removeRating()) navigation.goBack();
          }}
        />
      )}
    </ScrollView>
  );
}

function PuanFormu({
  myRating,
  busy,
  error,
  onSubmit,
  onDelete,
}: {
  myRating: StationRating | null;
  busy: boolean;
  error: string | null;
  onSubmit: (score: number, comment: string | null) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const styles = useStyles();
  const colors = useColors();
  const [puan, setPuan] = useState(myRating?.score ?? 0);
  const [yorum, setYorum] = useState(myRating?.comment ?? '');
  // Çok satırlı alanda return satır ekler; klavyeyi kapatan tuş yok — "Bitti" çubuğu.
  const { inputAccessoryViewID, aksesuar } = useKlavyeBitti(undefined, true);

  return (
    <View style={styles.form}>
      <View style={styles.yildizlar}>
        <StarRating
          value={puan}
          onChange={setPuan}
          size={40}
          disabled={busy}
          accessibilityLabel="Puanın"
        />
      </View>

      <ListSection footer="Hakaret, tehdit, ayrımcılık, cinsel içerik ve spam yasaktır; kurallara uymayan yorumlar kaldırılır.">
        <View style={styles.yorumKutusu}>
          <TextInput
            value={yorum}
            onChangeText={setYorum}
            placeholder="İstediğin gibi çalıştı mı? (isteğe bağlı)"
            placeholderTextColor={colors.inkMuted}
            multiline
            inputAccessoryViewID={inputAccessoryViewID}
            editable={!busy}
            accessibilityLabel="Yorum"
            style={styles.yorum}
          />
          {aksesuar}
        </View>
      </ListSection>

      {error ? <Text style={styles.hata}>{error}</Text> : null}

      <Button
        label={myRating ? 'Güncelle' : 'Puanı gönder'}
        block
        size="lg"
        loading={busy}
        disabled={puan < 1}
        onPress={() => void onSubmit(puan, yorum.trim() || null)}
      />

      {myRating ? (
        <ListSection>
          <ListRow title="Puanı sil" destructive onPress={() => void onDelete()} />
        </ListSection>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  dolu: { flex: 1, backgroundColor: c.groupedBackground },
  icerik: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xxxl },
  yukleniyor: { marginTop: spacing.xxl },
  form: { gap: spacing.lg, marginTop: spacing.lg },
  yildizlar: { alignItems: 'center', paddingVertical: spacing.md },
  yorumKutusu: { padding: spacing.lg, minHeight: 120 },
  yorum: {
    fontFamily: t.body.fontFamily,
    fontSize: t.body.fontSize,
    color: c.ink,
    minHeight: 96,
    textAlignVertical: 'top',
    borderRadius: radius.sm,
  },
  hata: { ...t.footnote, color: c.danger },
}));
