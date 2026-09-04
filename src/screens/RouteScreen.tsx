import { useNavigation } from '@react-navigation/native';
import { Button, ScreenPlaceholder } from '@/components';

export default function RouteScreen() {
  const navigation = useNavigation();

  return (
    <ScreenPlaceholder
      icon="routes"
      title="Rota"
      description="Varış noktanı gir, alternatif rotalar arasından seç. Seçtiğin rotanın üzerindeki istasyonlar listelenir."
      phase="Faz 7–8"
    >
      <Button label="Rota seçimini aç" onPress={() => navigation.navigate('RouteSelect')} />
    </ScreenPlaceholder>
  );
}
