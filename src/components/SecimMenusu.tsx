import { Text } from 'react-native';
import ListRow from '@/components/ListRow';
import ListSection from '@/components/ListSection';
import Sheet from '@/components/Sheet';
import { secimKapat, secimSec, useSecimMenusu } from '@/components/secimDeposu';
import { makeStyles } from '@/theme/useTheme';

/**
 * Android seçim menüsü (spec 2026-09-25, alt iş A): alttan açılan sayfa,
 * bütün seçenekler + "Vazgeç". `RootNavigator`'a yalnız Android'de bir kez
 * bağlanıyor. `Sheet` React Native `Modal`'ını `onRequestClose` ile kullandığı
 * için geri tuşu ve zemine dokunma menüyü kapatıyor. Kapanınca içerik son
 * istekten çizilmeye devam ediyor ki Modal aşağı kayarken boşalmasın.
 */
export default function SecimMenusu() {
  const styles = useStyles();
  const { istek, acik } = useSecimMenusu();
  return (
    <Sheet visible={acik} onClose={secimKapat} title={istek?.baslik ?? ''} closeLabel="Vazgeç">
      {istek?.mesaj ? <Text style={styles.mesaj}>{istek.mesaj}</Text> : null}
      {istek ? (
        <ListSection>
          {istek.secenekler.map((secenek, sira) => (
            <ListRow
              key={`${sira}-${secenek.label}`}
              title={secenek.label}
              destructive={secenek.destructive}
              onPress={() => secimSec(sira)}
            />
          ))}
        </ListSection>
      ) : null}
    </Sheet>
  );
}

const useStyles = makeStyles((c, t) => ({
  mesaj: { ...t.bodySoft, color: c.inkSoft },
}));
