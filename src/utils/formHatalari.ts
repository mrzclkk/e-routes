/**
 * Alan bazlı form hataları (`{ alan: mesaj }`) için küçük yardımcılar.
 */

/**
 * Kullanıcı bir alanı düzenlemeye başlayınca o alanın hatasını siler: "Geçerli
 * bir e-posta yaz." düzelttikten sonra, bir sonraki "Hesap oluştur"a kadar
 * ekranda kalmasın. Alanın hatası yoksa AYNI nesneyi döndürür — `setState` bunu
 * "değişmedi" sayar, her tuş vuruşunda boş yere render olmaz.
 */
export function alanHatasiniKaldir(
  hatalar: Record<string, string>,
  alan: string,
): Record<string, string> {
  if (!(alan in hatalar)) return hatalar;
  const { [alan]: _eski, ...kalan } = hatalar;
  return kalan;
}
