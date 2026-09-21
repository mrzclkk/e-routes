# Mirza — sürüşte otomatik yeniden hesaplama (reroute)

**Tarih:** 2026-09-21 · **İsteyen:** Selim · **Katman:** `src/hooks/`, `src/services/` (senin)

## Neden sana geliyor

`useNavGuide`'ın kendi dokümanı "Yeniden hesaplama (reroute) YOK — o Spec 2C"
diyor, yani bilinçli ertelenmiş bir iş ve tasarımı senin planınla iç içe.
Ekranlar servis çağıramadığı için (`CLAUDE.md`) bu hook/servis işi. Ben
sürüş ekranının diğer iki iyileştirmesini yaptım (sonraki manevra satırı +
gece teması), bu üçüncüsüne dokunmadım.

## Sorun — simülatörde canlı görüldü

Serdivan'dan Bolu'ya rota kurup "Başlat" dediğimde sürüş ekranı **anında**
"Rotadan çıktın / Rotaya geri dön" gösterdi ve öyle kaldı. Sebep basit:
simülatör konumu (40.7594, 30.3444) OSRM'in yola oturttuğu rota başlangıcından
~50 m uzakta, yani `OFFROUTE_ENTER_M` eşiğinin dışında.

Gerçek sürüşte de aynısı olur: bir dönüşü kaçır, ekran seni sonsuza kadar
"geri dön" diye uyarır ve rota asla güncellenmez. Bu bir özellik eksiğinden
çok davranış hatası gibi duruyor — kullanıcı ilk açılışta bile görebiliyor.

Ekran görüntüsü: `docs/evidence/v2/surus-gunduz.png` (kırmızı bant).

## Beklenen davranış

`phase === 'offRoute'` bir süre sürerse, GÜNCEL konumdan asıl varışa rota
yeniden hesaplansın ve rehber yeni rotayla devam etsin.

## Dikkat edilecekler (benim gördüğüm kadarıyla — kararı sen ver)

- **Varış DEĞİŞMEZ.** Yeni rota güncel konumdan `route.points[son]`'a.
  Eklenmiş duraklar varsa (`NavScreen`'deki `duraklar`) onlar da korunmalı;
  şu an "Durağa ekle" akışı `useRoutes().search`'ü aynı şekilde kullanıyor,
  oraya bakabilirsin.
- **Sönümleme zaten var.** `offRoute` GİRİŞİ `OFFROUTE_DEBOUNCE_MS` (5 sn)
  erteleniyor. Reroute bunun ÜSTÜNE kendi eşiğini koymalı — yoksa her
  şerit değişiminde OSRM'e istek gider.
- **Arka arkaya istek olmasın.** Başarısız denemeden sonra geri çekilme
  (backoff) ve aynı anda tek istek; sürüşte ağ sallanıyor.
- **Başarısızlık sessiz kalmasın ama rehberi de bloklamasın.** İstasyon
  listesinde kullandığın desen ("hata boş listeye düşüyor") burada
  uymayabilir — rota hesaplanamazsa eldeki rota durmalı ve banner "rotaya
  geri dön" demeye devam etmeli.
- **`arrivedLatch` sıfırlanması.** Yorumda "Yeni rota = NavScreen yeniden
  mount, o yüzden sıfırlamaya gerek yok" yazıyor. Reroute mount ETMEDEN
  rotayı değiştirecekse bu varsayım bozulur — mandal ve `snapshot`
  (istasyon listesi) yeni rotaya göre tazelenmeli.

## Benim bu turda dokunduklarım (çakışma olmasın diye)

Senin katmanında iki küçük, mekanik ekleme yaptım — `kararlar.md` →
Sahiplik'e istisna olarak işledim:

- `src/types/nav.ts`: `NavGuide`'a `followingManeuver: NextManeuver | null`.
- `src/hooks/useNavGuide.ts`: onu hesaplayıp döndüren iki satır (asıl saf
  hesap benim katmanımda, `src/utils/navGuide.ts` → `followingManeuver`).

Gerisi bende: `ManeuverBanner`, `NavScreen`, `Glass`, `SheetBackground`,
`theme/`, yeni `src/utils/gunes.ts`.

## Not — asıl büyük iş bu değil

Kullanıcıya sürüş ekranı için dört fikir sundum; bu turda "ucuz üçlü"
seçildi. Sıradaki büyük iş **"varışta kalan şarj"**: `Vehicle`'da
`batteryCapacityKwh` var ama kod tabanında hiç menzil/şarj-durumu hesabı
yok. Ona geçersek mevcut şarj yüzdesi girdisi + tüketim modeli gerekecek ve
servis tarafı ağırlıklı olarak sana düşer — ama önce spec yazılacak, haber
veririm.
