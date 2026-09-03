import { Platform } from 'react-native';
import { PROVIDER_GOOGLE } from 'react-native-maps';

/**
 * Google Maps sağlayıcısı yalnızca Android'de zorlanır; iOS'ta platform
 * varsayılanı (Apple Maps) kullanılır. Bkz. spec §8 (Harita çizimi kararı)
 * ve eski projenin K-04 kaydı. Android Faz 6'ya kadar hedeflenmiyor ama bu
 * dosya o faza hazır bekliyor.
 */
export const mapProvider = Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined;
