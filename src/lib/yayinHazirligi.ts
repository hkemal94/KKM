import { ANAHTAR_OYUNLARI, sayfaAdresi } from '../../public/yukleme-anahtari/oyunlar.js';
import { belgeyiOku } from './depoBelgesi';
import { DepoOkumaHatasi } from './depoOkuma';
import { onbellekKur } from './onbellek';
import { CIKIS_YOLU, cikisiCoz, type CikisDenetimi, type CikisDurumu, type CikisMaddesi } from './cikisHazirlik';

/**
 * Yayın hazırlığı (15 Aralık, Kemal onayladı; plan: ajansın
 * `oneriler/2026-12-15-kkm-yayin-hazirligi-plani.md`). Bütün oyunlar aynı 40
 * maddeyi görür; maddelerin adı, sırası, grubu ve kimin işi olduğu yalnız
 * burada yazılır. Her oyunun durumu kendi deposunda, bugünkü çıkış dosyasının
 * (`docs/cikis-hazirlik.json`) içinde, `yayin` alanında durur; ajans öneri
 * PR'ıyla günceller. KKM yalnız okur; Kemal "Yaptım" deyince ajansa istek
 * düşer (`kkm/istekler.json`), kayda bir şey yazılmaz.
 *
 * Dosyanın yeni biçimi (eski alanlar `gruplar`, `veriler` durabilir):
 * {
 *   "oyun": "DK Lite", "denetim": "2026-12-15",
 *   "yayin": { "maddeler": { "<madde kimliği>": { "durum": "yapildi|taslak|yapilmadi|gerekmiyor|bilinmiyor",
 *     "asama": "suruyor", "sira": "Kemal|Kol|Ajans|sonra", "not": "…", "kanit": "docs/… ya da https://…", "tarih": "2026-12-15" } },
 *     "baglantilar": { "magaza": "https://play.google.com/store/…", "gizlilik": "https://…" } },
 *   "gruplar": [ … oyun içi ayrıntı, eski biçim … ], "veriler": [ … ]
 * }
 * `asama` isteğe bağlı: bitmemiş ama süren iş (14 günü dolmamış kapalı test); durum "taslak" kalır, sayıya girmez.
 * `gerekmiyor`: bu sürümde yapılmayacak iş (ör. reklamsız oyunda reklam birimleri); toplama girmez, nedeni `not`ta yazar.
 * `sira` isteğe bağlı: iş şu an kimde; "sonra" = önce başka maddeler bitmeli. Yazılmamışsa maddenin sahibine (`kim`) bakılır.
 * `yayin` yoksa (eski biçim) eski maddelerden bilinenler çevrilir, gerisi "bilinmiyor".
 */

export type YayinDurumu = 'yapildi' | 'taslak' | 'yapilmadi' | 'gerekmiyor' | 'bilinmiyor';
export type YayinSirasi = 'Kemal' | 'Kol' | 'Ajans' | 'sonra';

export interface YayinTanimi {
  id: string;
  /** Kalıcı madde numarası; ekrandaki yeri listedeki sırasıdır */
  no: number;
  grup: string;
  ad: string;
  /** Kimin işi: Kemal, Ajans ya da ikisi */
  kim: string;
  /** Kanıtın ne olduğu (dosya ya da yer); oyunun dosyasında kanıt yoksa gösterilir */
  kanitIpucu: string;
}

export const YAYIN_GRUPLARI: { id: string; ad: string }[] = [
  { id: 'hesaplar', ad: 'Hesaplar' },
  { id: 'oyun', ad: 'Oyunun içi' },
  { id: 'hukuki', ad: 'Hukuki ve site' },
  { id: 'magaza', ad: 'Mağaza sayfası' },
  { id: 'formlar', ad: 'Play Console formları' },
  { id: 'paket', ad: 'Paket' },
  { id: 'yayin', ad: 'Yayın' }
];

const t = (no: number, id: string, grup: string, ad: string, kim: string, kanitIpucu: string): YayinTanimi => ({ id, no, grup, ad, kim, kanitIpucu });

/** Ortak 25 madde (plan, 2. bölüm) ve 24 Aralık'ta eklenen 26–30, 1 Ocak'ta eklenen 31–40. Numara ve kimlikler değişmez; ajans dosyada bu kimlikleri yazar. */
export const YAYIN_MADDELERI: YayinTanimi[] = [
  t(1, 'play-hesabi', 'hesaplar', 'Play geliştirici hesabı onaylı', 'Kemal', 'uygulama oluşturulabiliyor'),
  t(2, 'tacir-beyani', 'hesaplar', 'Tacir (satıcı) beyanı', 'Kemal', 'kapali-test.md'),
  t(3, 'reklam-hesabi', 'hesaplar', 'Reklam hesabı, uygulama, reklam birimleri', 'Kemal', 'admob-adimlari.md'),
  t(4, 'reklam-odeme', 'hesaplar', 'Reklam ödeme profili', 'Kemal', ''),
  t(5, 'oyun-ici', 'oyun', 'Oyun içi hazırlık (menü, ses, dil, kayıt…)', 'Ajans', 'cikis-hazirlik.json'),
  t(6, 'reklam-oyunda', 'oyun', 'Reklam oyunun içinde', 'Ajans', 'birleşen öneri'),
  t(7, 'reklam-onay-formu', 'oyun', 'Reklam onay formu (Avrupa)', 'Ajans', 'birleşen öneri'),
  // 31–40: Kemal'in yayın kuralları (28 Aralık); listede karşılığı olmayan on tanesi
  t(32, 'reklam-karari', 'oyun', 'Reklam yalnız isteğe bağlı ve ödüllü; kişisel reklam ve kumar kapalı', 'Ajans + Kemal', ''),
  t(8, 'hukuki-sayfalar', 'hukuki', 'Gizlilik, koşullar, KVKK yayında', 'Ajans yazar, Kemal onaylar', 'herkese açık adres'),
  t(9, 'lisanslar', 'hukuki', 'Lisanslar ve emeği geçenler', 'Ajans + Kemal', 'oyunda Hakkında'),
  t(10, 'app-ads', 'hukuki', 'app-ads.txt sitede', 'Ajans', 'kems.company/app-ads.txt'),
  t(31, 'ad-ve-kimlik', 'magaza', 'Mağaza adı ve uygulama kimliği kesin', 'Ajans + Kemal', ''),
  t(11, 'magaza-metni', 'magaza', 'Ad, kısa ve uzun açıklama (TR, EN, PT)', 'Ajans taslak, Kemal onay', 'aciklama-taslak.md'),
  t(12, 'ikon', 'magaza', 'İkon 512', 'Ajans', 'public/ikon'),
  t(13, 'ekran-goruntuleri', 'magaza', 'Ekran görüntüleri', 'Ajans', 'magaza/gorseller'),
  t(14, 'one-cikan-gorsel', 'magaza', 'Öne çıkan görsel 1024×500', 'Ajans taslak, Kemal onay', 'magaza/gorseller'),
  t(15, 'kategori-iletisim', 'magaza', 'Kategori, etiket, iletişim', 'Kemal', 'magaza-ayarlari.md'),
  t(16, 'ad-aramasi', 'magaza', 'Aynı ad var mı araması', 'Kemal', ''),
  t(17, 'veri-guvenligi', 'formlar', 'Veri güvenliği formu', 'Ajans taslak', 'veri-guvenligi-reklamli.md'),
  t(18, 'yas-derecelendirmesi', 'formlar', 'Yaş derecelendirmesi', 'Ajans taslak', 'yas-derecelendirmesi.md'),
  t(19, 'icerik-beyanlari', 'formlar', 'Uygulama içeriği beyanları', 'Ajans taslak', 'play-console-beyanlari.md'),
  t(20, 'android-paketi', 'paket', 'Android paketi üretiliyor', 'Ajans', 'android-paketi.md'),
  t(33, 'surum-numarasi', 'paket', 'Sürüm numarası tek yerden geliyor', 'Ajans', ''),
  // Kemal, 24 Aralık: simülatör yeşil olmadan imzalı paket üretilmez, hiçbir paket testçiye gitmez.
  t(26, 'acilis-denemesi', 'paket', 'Simülatör açılış denemesi (Android 13–16)', 'Ajans', '"Android paketi" iş akışı'),
  t(34, 'bilinen-hatalar', 'paket', 'Geri tuşu, çift satın alma, saat geri alma ve takılan reklam denendi', 'Ajans', ''),
  t(21, 'yukleme-anahtari', 'paket', 'Yükleme anahtarı ve sırlar', 'Kemal', 'paket özeti "İmzalı"'),
  t(22, 'play-uygulama', 'yayin', 'Uygulama Play\'de oluşturuldu, bilgiler girildi', 'Kemal', ''),
  // Kemal, 24 Aralık: her oyunda kapalı test başlamadan önce bu dördü hazır olur (DK Lite'tan ders).
  t(27, 'admob-test-modu', 'yayin', 'AdMob kaydı var, yüklenecek sürüm test modunda', 'Ajans + Kemal', 'paket özeti'),
  t(28, 'testci-listesi', 'yayin', 'Testçi listesi: Google grubu kanala bağlı', 'Kemal', ''),
  t(29, 'testci-siparisi', 'yayin', 'Testers Community siparişi (ücretli)', 'Kemal', ''),
  t(30, 'kemal-telefonu', 'yayin', 'Aynı paket dahili paylaşımla Kemal\'in telefonunda açıldı', 'Ajans + Kemal', ''),
  t(35, 'inceleme-onayi', 'yayin', 'İncelemeye gönderme: Kemal açıkça onayladı', 'Kemal', ''),
  t(23, 'kapali-test', 'yayin', 'Kapalı test: en az 12 kişi, 14 gün', 'Kemal', ''),
  t(36, 'arama-kelimesi', 'yayin', 'Testin ilk günü arama kelimesi girildi (erişimi yüksek olan)', 'Kemal', ''),
  t(37, 'lansman-raporu', 'yayin', 'Her yüklemeden sonra lansman öncesi rapora ve çökmelere bakıldı', 'Ajans + Kemal', ''),
  t(38, 'test-raporlari', 'yayin', 'Testçilerin raporları okundu', 'Ajans', ''),
  t(24, 'acik-yayin', 'yayin', 'Herkese açık yayın başvurusu', 'Kemal', ''),
  t(39, 'on-kayit', 'yayin', 'Ön kayıt açık, profil bağlantıları oraya gidiyor', 'Ajans + Kemal', ''),
  t(25, 'magaza-baglantisi', 'yayin', 'Mağaza bağlantısı ve app-ads doğrulaması', 'Ajans', ''),
  t(40, 'tanitim-kurali', 'yayin', 'Tanıtım: oyun çıkmadan gönderi yok, yazı ve ekran aynı dilde', 'Ajans + Kemal', '')
];
/**
 * Sonradan eklenen maddeler (26 dışında): oyunun dosyasında henüz yazmıyorsa "bilinmiyor" görünür ama "Senin payın"a
 * düşmez; ajans yazana kadar Kemal'den bir şey beklenmez.
 */
export const SONRADAN_EKLENEN: ReadonlySet<string> = new Set(YAYIN_MADDELERI.filter(m => m.no > 26).map(m => m.id));
export const YAYIN_TOPLAM = YAYIN_MADDELERI.length;

export interface YayinMaddesi extends YayinTanimi {
  durum: YayinDurumu;
  /** Bitmedi ama sürüyor (`suruyorMu`) */
  suruyor?: boolean;
  /** İş şu an kimde; dosyada yazmıyorsa yok */
  sira?: YayinSirasi;
  not: string;
  /** Depodaki dosya yolu ya da https adresi; yoksa boş */
  kanit: string;
  tarih: string;
  /** Durum eski biçimden çevrildiyse true */
  eskidenCevrildi: boolean;
}

export interface YayinHazirligi {
  oyun: string;
  denetim: string;
  /** Dosyada `yayin` alanı var mı */
  bicim: 'yeni' | 'eski';
  maddeler: YayinMaddesi[];
  /** Eski biçimin grupları (oyun içi ayrıntı); yoksa null */
  eski: CikisDenetimi | null;
  veriler: string[];
  /** `yayin.baglantilar`: ajansın yazdığı açık bağlantılar (oyun, magaza, gizlilik, appAds); Bağlantılar bölümü okur */
  baglantilar: Record<string, string>;
}

export interface YayinSayimi { yapildi: number; taslak: number; yapilmadi: number; gerekmiyor: number; bilinmiyor: number;
  /** Gerekmeyenler dışındaki madde sayısı */
  toplam: number }

const yazi = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** Dosyadaki durum yazısı; eski "var / yarim / yok" da kabul edilir. Tanınmayan "bilinmiyor". */
export function durumuCoz(v: unknown): YayinDurumu {
  const s = yazi(v).toLocaleLowerCase('tr');
  if (s === 'yapildi' || s === 'yapıldı' || s === 'var') return 'yapildi';
  if (s === 'taslak' || s === 'yarim' || s === 'yarım') return 'taslak';
  if (s === 'yapilmadi' || s === 'yapılmadı' || s === 'yok') return 'yapilmadi';
  if (s === 'gerekmiyor') return 'gerekmiyor';
  return 'bilinmiyor';
}

const SIRALAR: Record<string, YayinSirasi> = { kemal: 'Kemal', kol: 'Kol', ajans: 'Ajans', sonra: 'sonra' };
/** Tanınmayan yazı yok sayılır (maddenin sahibine bakılır) */
const sirayiCoz = (v: unknown): YayinSirasi | undefined => SIRALAR[yazi(v).toLocaleLowerCase('tr')];

/** Kemal'in şu an yapabileceği iş mi: dosyada sıra yazıyorsa o, yazmıyorsa sahibi arasında Kemal varsa evet */
export const kemalinSirasi = (m: Pick<YayinMaddesi, 'id' | 'durum' | 'kim' | 'sira'>) =>
  m.durum !== 'yapildi' && m.durum !== 'gerekmiyor' && !(m.durum === 'bilinmiyor' && !m.sira && SONRADAN_EKLENEN.has(m.id)) && (m.sira ? m.sira === 'Kemal' : /Kemal/.test(m.kim));

const eskidenDurum = (d: CikisDurumu): YayinDurumu => (d === 'var' ? 'yapildi' : d === 'yarim' ? 'taslak' : 'yapilmadi');

/** Birkaç eski maddenin ortak durumu: hepsi var → yapıldı; biri var ya da yarım → taslak; yoksa yapılmadı */
function birlesik(maddeler: CikisMaddesi[]): YayinDurumu {
  if (maddeler.every(m => m.durum === 'var')) return 'yapildi';
  if (maddeler.some(m => m.durum !== 'yok')) return 'taslak';
  return 'yapilmadi';
}

/** Eski listenin oyun içi grupları (5. madde bunlardan çıkar) */
const OYUN_ICI_GRUPLARI = ['menuler', 'sesler', 'titresim', 'erisilebilirlik', 'kayit', 'dil'];
/** Eski madde kimliği → yeni madde (bulunanlar birleşik sayılır) */
const ESKI_ESLEME: Record<string, string[]> = {
  'hukuki-sayfalar': ['gizlilikPolitikasi', 'kvkk', 'kullanimKosullari'],
  'lisanslar': ['lisanslarEmegiGecenler'],
  'magaza-metni': ['aciklama'],
  'ikon': ['ikon'],
  'ekran-goruntuleri': ['magazaGorselleri'],
  'kategori-iletisim': ['magazaAyarlari'],
  'veri-guvenligi': ['veriGuvenligiFormu'],
  'yas-derecelendirmesi': ['yasDerecelendirme'],
  'icerik-beyanlari': ['playBeyanlar'],
  'kapali-test': ['kapaliTest']
};

/** Eski listeden bilinen maddeler: { durum, not } */
function eskidenCevir(eski: CikisDenetimi): Map<string, { durum: YayinDurumu; not: string }> {
  const sonuc = new Map<string, { durum: YayinDurumu; not: string }>();
  const oyunIci = eski.gruplar.filter(g => OYUN_ICI_GRUPLARI.includes(g.id)).flatMap(g => g.maddeler);
  if (oyunIci.length) {
    const eksik = oyunIci.filter(m => m.durum !== 'var').map(m => m.ad);
    sonuc.set('oyun-ici', { durum: birlesik(oyunIci), not: eksik.length ? `Eksik ya da yarım: ${eksik.join(', ')}` : 'Oyun içi maddelerin hepsi var.' });
  }
  const hepsi = new Map(eski.gruplar.flatMap(g => g.maddeler).map(m => [m.id, m] as const));
  for (const [yeni, eskiler] of Object.entries(ESKI_ESLEME)) {
    const bulunan = eskiler.map(id => hepsi.get(id)).filter((m): m is CikisMaddesi => !!m);
    if (!bulunan.length) continue;
    const durum = bulunan.length === 1 ? eskidenDurum(bulunan[0].durum) : birlesik(bulunan);
    sonuc.set(yeni, { durum, not: bulunan.map(m => (m.not ? `${m.ad}: ${m.not}` : m.ad)).join(' · ') });
  }
  return sonuc;
}

/** Dosyanın `yayin.maddeler` alanı: kimlikle anahtarlanmış nesne ya da `id`li dizi */
function yeniMaddeler(yayin: unknown): Map<string, Record<string, unknown>> {
  const sonuc = new Map<string, Record<string, unknown>>();
  if (!yayin || typeof yayin !== 'object') return sonuc;
  const m = (yayin as Record<string, unknown>).maddeler;
  if (Array.isArray(m)) {
    for (const x of m) if (x && typeof x === 'object' && yazi((x as Record<string, unknown>).id)) sonuc.set(yazi((x as Record<string, unknown>).id), x as Record<string, unknown>);
  } else if (m && typeof m === 'object') {
    for (const [k, x] of Object.entries(m as Record<string, unknown>)) if (x && typeof x === 'object') sonuc.set(k, x as Record<string, unknown>);
  }
  return sonuc;
}

/**
 * Ham JSON'u 40 maddelik yayın hazırlığına çevirir. Ne `yayin` ne `gruplar`
 * varsa null. Dosyada olmayan madde "bilinmiyor"dur; taslak hiçbir zaman
 * "yapıldı" sayılmaz.
 */
export function yayiniCoz(ham: unknown): YayinHazirligi | null {
  if (!ham || typeof ham !== 'object') return null;
  const h = ham as Record<string, unknown>;
  const yeniVar = !!h.yayin && typeof h.yayin === 'object';
  const eski = Array.isArray(h.gruplar) ? cikisiCoz(ham) : null;
  if (!yeniVar && !eski) return null;
  const cevrilen = eski ? eskidenCevir(eski) : new Map<string, { durum: YayinDurumu; not: string }>();
  const yeni = yeniMaddeler(h.yayin);
  const asamalar = new Map([...yeni].map(([id, y]) => [id, yazi(y.asama)] as const));
  const hamListe = YAYIN_MADDELERI.map((tanim): YayinMaddesi => {
    const y = yeni.get(tanim.id);
    if (y) return { ...tanim, durum: durumuCoz(y.durum), sira: sirayiCoz(y.sira), not: yazi(y.not), kanit: yazi(y.kanit), tarih: yazi(y.tarih), eskidenCevrildi: false };
    const e = cevrilen.get(tanim.id);
    if (e) return { ...tanim, durum: e.durum, not: e.not, kanit: '', tarih: '', eskidenCevrildi: true };
    return { ...tanim, durum: 'bilinmiyor', not: '', kanit: '', tarih: '', eskidenCevrildi: false };
  });
  const maddeler = hamListe.map(m => (suruyorMu(m, hamListe, asamalar.get(m.id)) ? { ...m, suruyor: true } : m));
  const veriler = (Array.isArray(h.veriler) ? h.veriler : []).map(yazi).filter(Boolean);
  const baglantilar: Record<string, string> = {};
  const hamBag = yeniVar ? (h.yayin as Record<string, unknown>).baglantilar : null;
  if (hamBag && typeof hamBag === 'object' && !Array.isArray(hamBag)) {
    for (const [k, v] of Object.entries(hamBag as Record<string, unknown>)) if (yazi(v)) baglantilar[k] = yazi(v);
  }
  return { oyun: yazi(h.oyun), denetim: yazi(h.denetim), bicim: yeniVar ? 'yeni' : 'eski', maddeler, eski, veriler, baglantilar };
}

export function yayinSayimi(maddeler: { durum: YayinDurumu }[]): YayinSayimi {
  const s: YayinSayimi = { yapildi: 0, taslak: 0, yapilmadi: 0, gerekmiyor: 0, bilinmiyor: 0, toplam: 0 };
  for (const m of maddeler) { s[m.durum]++; if (m.durum !== 'gerekmiyor') s.toplam++; }
  return s;
}

type DurumluMadde = Pick<YayinMaddesi, 'id' | 'durum' | 'suruyor'>;
/**
 * Bitmemiş ("taslak") madde şu an sürüyor mu: dosyada `asama: "suruyor"` yazıyorsa evet, başka aşama yazıyorsa hayır. Yazmıyorsa
 * yalnız kapalı test için bakılır: uygulama Play'de oluşturulduysa test başlamıştır, oluşturulmadıysa hazırlanıyordur (24 Aralık).
 */
export function suruyorMu(m: DurumluMadde, hepsi: DurumluMadde[], asama = ''): boolean {
  if (m.durum !== 'taslak') return false;
  if (asama) return /^s[uü]r[uü]yor$/i.test(asama);
  return m.id === 'kapali-test' && hepsi.some(x => x.id === 'play-uygulama' && x.durum === 'yapildi');
}

/** Oyun sayfasındaki tek satır (22 Aralık): Google Play'de nerede; dosyada bilgi yoksa boş */
export function playDurumu(maddeler: DurumluMadde[]): string {
  const d = (id: string) => maddeler.find(m => m.id === id)?.durum ?? 'bilinmiyor';
  if (d('acik-yayin') === 'yapildi') return "Google Play'de yayında";
  const test = d('kapali-test');
  if (test === 'bilinmiyor') return '';
  return `Google Play kapalı test: ${test === 'yapildi' ? 'yapıldı' : test === 'taslak' ? (maddeler.some(m => m.id === 'kapali-test' && m.suruyor) ? 'sürüyor' : 'hazırlanıyor') : 'henüz yok'}`;
}

/**
 * Yükleme anahtarını Kemal'in kendi tarayıcısında oluşturduğu tek başına sayfa (23 Aralık; `public/yukleme-anahtari.html`).
 * Yalnız izinli listedeki oyunlarda ve anahtar girilene kadar; KKM'den sayfaya yalnız oyunun kısa kodu gider.
 */
export function anahtarSayfasi(depo: string, m: Pick<YayinMaddesi, 'id' | 'durum'>): string | null {
  const oyun = ANAHTAR_OYUNLARI.find(o => o.depo === depo);
  return oyun && m.id === 'yukleme-anahtari' && m.durum !== 'yapildi' ? sayfaAdresi(oyun) : null;
}

/** Şifre, anahtar, kod taşıyan adres gösterilmez (plan 3c): kullanıcı adı-şifre ya da sorgudaki gizli değer */
const GIZLI_ADRES = /^https:\/\/[^/]*@|[?&#][^\s]*(token|key|secret|sig|signature|password|passwd|sifre|şifre|code|auth)/i;

/**
 * Kanıtın bağlantısı: https adresi aynen, depodaki göreli yol GitHub sayfası olur.
 * Başka her şey (http, `..`, gizli değer taşıyan adres) bağlantı olmaz: null.
 */
export function kanitBaglantisi(depo: string, kanit: string): string | null {
  const k = kanit.trim();
  if (!k || /\s/.test(k)) return null;
  if (/^https:\/\//i.test(k)) return GIZLI_ADRES.test(k) ? null : k;
  if (/^[a-z]+:/i.test(k) || k.startsWith('/') || k.includes('?') || k.split('/').includes('..')) return null;
  return `https://github.com/${depo}/blob/HEAD/${k}`;
}

/** Kemal'in "Yaptım"ı ajansa giden istek metni */
export const yaptimMetni = (oyun: string, depo: string, m: YayinTanimi) =>
  `${oyun || depo} · Yayın hazırlığı ${m.no}. madde "${m.ad}": Kemal "Yaptım" dedi. ${depo} deposundaki ${CIKIS_YOLU} içinde yayin.maddeler["${m.id}"] kanıtıyla güncellensin (öneri PR'ı).`;

/** Bellekte en çok bu kadar durur: uzun süre açık kalan sekme eski sayıyı göstermesin (24 Aralık) */
export const YAYIN_ONBELLEK_MS = 5 * 60_000;
const onbellek = onbellekKur<YayinHazirligi | null>(YAYIN_ONBELLEK_MS);
/** Son okuması tutmayan depolar (bağlantı, sınır, anahtar): "yok" ile karışmasın */
const okunamayan = new Set<string>();
export const yayinOkunamadi = (depo: string) => okunamayan.has(depo);

/** Depodan okur; dosya yoksa ya da tanınmazsa null, okunamazsa hata */
async function yayiniOku(depo: string): Promise<YayinHazirligi | null> {
  let metin: string;
  try { ({ metin } = await belgeyiOku(depo, [CIKIS_YOLU])); }
  catch (e) { if (e instanceof DepoOkumaHatasi && e.sorun === 'dosya-yok') return null; throw e; }
  try { return yayiniCoz(JSON.parse(metin)); } catch { return null; }
}

/** Oyunlar listesi ve oyun sayfası aynı okumayı paylaşır; okunamadıysa null, bir dahakine yeniden denenir */
export async function yayiniOkuOnbellekli(depo: string, yenile = false): Promise<YayinHazirligi | null> {
  try {
    const y = await onbellek.al(depo, () => yayiniOku(depo), { taze: yenile });
    okunamayan.delete(depo);
    return y;
  } catch {
    okunamayan.add(depo);
    return null;
  }
}
