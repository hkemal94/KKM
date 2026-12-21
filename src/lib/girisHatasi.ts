/**
 * Giriş ekranının hata dili (21 Aralık, Kemal: "Bağlanılamadı: auth/popup-closed-by-user"
 * yazıyor, giriş yapamıyorum). Firebase'in ham kodu ana metinde görünmez; Türkçe, sade
 * bir cümleye çevrilir. Ham kod istenirse küçük "ayrıntı" satırında kalır.
 *
 * Saf fonksiyonlar; kayda yazmaz. Ekran: `App.tsx` → giriş ekranı.
 */

export interface GirisHatasi {
  /** Ekranda görünen cümle */
  metin: string;
  /** Sönük ayrıntı satırı (ham kod) */
  ayrinti?: string;
  /** Bu hatada giriş kendiliğinden "bu sayfada" (yönlendirmeli) yola geçer */
  yonlendir: boolean;
}

/** Açılır pencere bu kadar sürede "kapandı" döndüyse pencere hiç açılamamış sayılır.
 *  Firebase pencereye bilgisayarda 2 sn'de bir bakar (telefonda 10 sn'de bir); kapalı
 *  bulunca 8 sn bekleyip hata verir. Açılır açılmaz kapanan pencerede hata bilgisayarda
 *  ~8–10 sn'de gelir; Kemal pencereyi kendisi kapattıysa (hesap seçmeye bakarken) daha geç.
 *  Telefonda iki durum her zaman ayrılamaz; o yüzden "bu sayfada devam et" yolu da var. */
export const HEMEN_KAPANDI_MS = 11_000;

const KISALT = (kod: string) => kod.replace(/^auth\//, '');

/** Bu hata gelince popup yerine yönlendirmeli girişe geçilir mi */
export function yonlendirmeyeDusulsunMu(kod: string | undefined, gecenMs: number): boolean {
  const k = KISALT(kod || '');
  if (k === 'popup-blocked' || k === 'operation-not-supported-in-this-environment' || k === 'cancelled-popup-request') return true;
  // Pencere hiç açılamadı ya da açılır açılmaz kapandı: Kemal kapatmış olamaz
  if (k === 'popup-closed-by-user' && gecenMs >= 0 && gecenMs < HEMEN_KAPANDI_MS) return true;
  return false;
}

/**
 * Firebase hata kodunu Türkçe cümleye çevirir. `adres`: unauthorized-domain
 * mesajında hangi adresin ekleneceği (ör. kemskomutamerkezi.cloud.run).
 */
export function girisHatasiMetni(kod: string | undefined, secenek: { gecenMs?: number; adres?: string } = {}): GirisHatasi {
  const ham = (kod || '').trim();
  const k = KISALT(ham);
  const ayrinti = ham ? `Ayrıntı: ${ham}` : undefined;
  const yonlendir = yonlendirmeyeDusulsunMu(ham, secenek.gecenMs ?? Number.POSITIVE_INFINITY);
  const devam = 'Bu sayfada devam ediyoruz…';
  switch (k) {
    case 'popup-closed-by-user':
      return yonlendir
        ? { metin: `Giriş penceresi açılamadı. ${devam}`, ayrinti, yonlendir }
        : { metin: 'Giriş penceresi kapandı. Yeniden dene.', ayrinti, yonlendir };
    case 'popup-blocked':
      return { metin: `Tarayıcı giriş penceresini engelledi. ${devam}`, ayrinti, yonlendir };
    case 'cancelled-popup-request':
      return { metin: `Giriş penceresi açılamadı. ${devam}`, ayrinti, yonlendir };
    case 'operation-not-supported-in-this-environment':
      return { metin: `Bu tarayıcı giriş penceresini açmıyor. ${devam}`, ayrinti, yonlendir };
    case 'user-cancelled':
    case 'redirect-cancelled-by-user':
      return { metin: 'Giriş yarıda kaldı. Yeniden dene.', ayrinti, yonlendir };
    case 'network-request-failed':
      return { metin: 'Bağlantı yok gibi görünüyor. İnternetini kontrol edip yeniden dene.', ayrinti, yonlendir };
    case 'unauthorized-domain':
      return {
        metin: `Bu adres giriş için tanımlı değil. Firebase konsolunda Authentication → Settings → Authorized domains listesine ${secenek.adres || 'bu sayfanın adresini'} ekle, sonra yeniden dene.`,
        ayrinti, yonlendir,
      };
    case 'too-many-requests':
      return { metin: 'Çok sık denendi. Birkaç dakika bekleyip yeniden dene.', ayrinti, yonlendir };
    case 'web-storage-unsupported':
      return { metin: 'Tarayıcı bu sayfanın bilgi saklamasına izin vermiyor (gizli sekme olabilir). Normal bir sekmede dene.', ayrinti, yonlendir };
    case 'user-disabled':
      return { metin: 'Bu Google hesabıyla giriş kapalı.', ayrinti, yonlendir };
    default:
      return { metin: 'Giriş olmadı. Yeniden dene.', ayrinti, yonlendir };
  }
}

/** Google'dan dönüldü ama giriş tamamlanmadı (yönlendirmeli giriş, sonuç boş) */
export const YONLENDIRME_BOS_METNI =
  'Google\'dan dönüşte giriş tamamlanamadı. Bu tarayıcı yönlendirmeli girişi engelliyor olabilir; başka bir tarayıcıda ya da bilgisayarda dene.';
