import { base64Coz, github, GithubHatasi } from './oyunAyarlari';
import { AJANS_DEPOSU } from './ajansDeposu';
import { ajansDosyasiOku } from './ajansOkuma';
import { ajansaDosyaYaz } from './tepsiAjansa';

/**
 * Ajanlar ve otomasyonlar (2 Kasım, yol haritası 4. adım).
 *
 * Ajan kartları ajansın gizli deposundaki `.claude/agents/*.md` dosyalarından
 * okunur (ad, açıklama, model); kadro değişirse ekran kendiliğinden değişir.
 * Hat ve KKM ekranı aşağıdaki tablodan (Kemal'in kadrosu, 2 Kasım).
 *
 * Zamanlayıcı ayarı `kkm/zamanlayici.json`: Kemal "Kaydet"e basınca KKM
 * yazar. 12 Kasım (Kemal: "gerçekten çalışsın"): her gece tek gece turu var;
 * tur başlarken bu dosyayı okur ve o gece sırası gelen ajanları çalıştırır.
 * Ekranda yapılan değişiklik ertesi gece geçerli olur. KKM kayıtlarına
 * hiçbir şey yazılmaz.
 */

export const AJANLAR_KLASORU = '.claude/agents';
export const ZAMANLAYICI_YOLU = 'kkm/zamanlayici.json';

export interface AjanBilgisi {
  /** Dosya adı (ör. kod-gelistiricisi) */
  ad: string;
  /** Okunur ad (açıklamanın ilk cümlesi) */
  baslik: string;
  aciklama: string;
  model: string;
  /** Dosyadaki model kodu (opus · sonnet · haiku) */
  modelKodu?: string;
  hat: string;
  ekran: string;
  /** Künye: kullandığı araçlar ve dosyanın gövdesi (görevi, kuralları) */
  araclar?: string;
  govde?: string;
}

/** Kadronun hattı ve bağlı olduğu KKM ekranı (docs/ajan-soru-turu.md) */
export const HATLAR: Record<string, { hat: string; ekran: string }> = {
  'video-yapimcisi': { hat: 'Video', ekran: 'İçerik' },
  'video-editoru': { hat: 'Video', ekran: 'İçerik' },
  'sosyal-medya-stratejisti': { hat: 'Sosyal medya', ekran: 'İçerik' },
  'sosyal-medya-yapimcisi': { hat: 'Sosyal medya', ekran: 'İçerik' },
  'sosyal-medya-dagitimcisi': { hat: 'Sosyal medya', ekran: 'İçerik' },
  'merch-konseptcisi': { hat: 'Merch', ekran: 'Marka ve merch' },
  'merch-tasarimcisi': { hat: 'Merch', ekran: 'Marka ve merch' },
  'lore-arastirmacisi': { hat: 'Evren', ekran: 'Viki' },
  'viki-editoru': { hat: 'Evren', ekran: 'Viki' },
  'kanon-denetcisi': { hat: 'Evren', ekran: 'Viki' },
  'harita-ajani': { hat: 'Harita', ekran: 'Harita' },
  'bulten-ajani': { hat: 'Bülten', ekran: 'İçerik' },
  'oyun-tasarimcisi': { hat: 'Oyun', ekran: 'Oyunlar' },
  'oyun-gelistiricisi': { hat: 'Oyun', ekran: 'Oyunlar' },
  'kod-bakimcisi': { hat: 'Kod', ekran: 'Ajanlar ve otomasyonlar' },
  'kod-gelistiricisi': { hat: 'Kod', ekran: 'Ajanlar ve otomasyonlar' },
  'magaza-hazirlikcisi': { hat: 'Oyun', ekran: 'Oyunlar' },
  'karakter-sanatcisi': { hat: 'Oyun', ekran: 'Oyunlar' },
  'ses-tasarimcisi': { hat: 'Oyun', ekran: 'Oyunlar' },
  'marka-tasarimcisi': { hat: 'Merch', ekran: 'Marka ve merch' },
  illustrator: { hat: 'Görsel', ekran: 'Oyunlar' }
};
/** Bir KKM ekranına bağlı ajanlar (ajan düğmesinde seçim için) */
export const ekranAjanlari = (ekran: string) => Object.entries(HATLAR).filter(([, h]) => h.ekran === ekran).map(([ad]) => ad);
/** Tanınmayan hat en sona */
const HAT_SIRASI = ['Görsel', 'Video', 'Sosyal medya', 'Merch', 'Evren', 'Harita', 'Bülten', 'Oyun', 'Kod'];

/** Kems (CEO): dosyası yok, ana oturumdur */
export const KEMS: AjanBilgisi = {
  ad: 'Kems', baslik: 'Kems (CEO)', model: 'güçlü', hat: 'Yönetim', ekran: 'Ajans',
  aciklama: 'İşi dağıtır, takip eder, denetler; kendisi iş tutmaz.'
};
/** Kadroda olup ajan dosyası olmayanlar (22 Aralık): modeli ve gece turunda günü yok */
export const DIS_KADRO: AjanBilgisi[] = [
  {
    ad: 'Kol', baslik: 'Ajan Kolu', model: '', hat: 'Tarayıcı işleri', ekran: 'Yapılacaklar',
    aciklama: 'Tarayıcı işleri, Canva, Flow\'da karakter çizimi, Meta ve Drive düzeni. PR\'ları birleştirir; kems.company sitesini yalnız sen "yayınla" deyince.'
  },
  { ad: 'antigravity', baslik: 'Antigravity', model: '', hat: 'Görsel ve ses', ekran: 'Oyunlar', aciklama: 'Pullar, Cards Club\'ın resimli kartları ve ses adayları.' }
];

/** Evren ajanları: zamanlayıcı açılınca her gece az az (Kemal, 2 Kasım) */
export const EVREN_AJANLARI = ['lore-arastirmacisi', 'viki-editoru', 'kanon-denetcisi'];

export const MODEL_ADI: Record<string, string> = { opus: 'güçlü', sonnet: 'orta', haiku: 'hızlı' };
export type ModelKodu = 'opus' | 'sonnet' | 'haiku';
export const MODELLER: Array<{ kod: ModelKodu; ad: string; aciklama: string }> = [
  { kod: 'opus', ad: 'Güçlü', aciklama: 'en dikkatli; limitten en çok yer' },
  { kod: 'sonnet', ad: 'Orta', aciklama: 'çoğu iş için yeterli' },
  { kod: 'haiku', ad: 'Hızlı', aciklama: 'kısa ve basit işler; limitten az yer' }
];

/** Dosyanın baş kısmını (--- ... ---) okur */
export function ajanDosyasiniCoz(ad: string, metin: string): AjanBilgisi | null {
  const m = metin.match(/^---\n([\s\S]*?)\n---/);
  if (!m) return null;
  const alan: Record<string, string> = {};
  for (const satir of m[1].split('\n')) {
    const i = satir.indexOf(': ');
    if (i > 0) alan[satir.slice(0, i).trim()] = satir.slice(i + 2).trim();
  }
  const aciklama = alan.description || '';
  const nokta = aciklama.indexOf('. ');
  const h = HATLAR[ad] || { hat: 'Diğer', ekran: '—' };
  return {
    ad, baslik: nokta > 0 ? aciklama.slice(0, nokta) : ad,
    aciklama: nokta > 0 ? aciklama.slice(nokta + 2) : aciklama,
    model: MODEL_ADI[alan.model] || alan.model || '—', modelKodu: alan.model, ...h,
    araclar: alan.tools || '', govde: metin.slice(m[0].length).trim()
  };
}

const hatSirasi = (h: string) => (HAT_SIRASI.includes(h) ? HAT_SIRASI.indexOf(h) : HAT_SIRASI.length);

/** Ajans deposundaki ajanlar, hat sırasıyla */
export async function ajanlariOku(anahtar: string): Promise<AjanBilgisi[]> {
  const liste = await github<Array<{ name: string; type: string }>>(anahtar, `/repos/${AJANS_DEPOSU}/contents/${AJANLAR_KLASORU}`);
  const dosyalar = liste.filter(f => f.type === 'file' && f.name.endsWith('.md'));
  const ajanlar = await Promise.all(dosyalar.map(async f => {
    const d = await github<{ content: string }>(anahtar, `/repos/${AJANS_DEPOSU}/contents/${AJANLAR_KLASORU}/${f.name}`);
    return ajanDosyasiniCoz(f.name.slice(0, -3), base64Coz(d.content));
  }));
  return ajanlar.filter((a): a is AjanBilgisi => !!a)
    .sort((a, b) => hatSirasi(a.hat) - hatSirasi(b.hat) || a.baslik.localeCompare(b.baslik, 'tr'));
}

// ---------------------------------------------------------------- zamanlayıcı

export type GunKodu = 'MO' | 'TU' | 'WE' | 'TH' | 'FR' | 'SA' | 'SU';
export const GUNLER: Array<{ kod: GunKodu; ad: string; uzun: string }> = [
  { kod: 'MO', ad: 'Pzt', uzun: 'Pazartesi' }, { kod: 'TU', ad: 'Sal', uzun: 'Salı' }, { kod: 'WE', ad: 'Çar', uzun: 'Çarşamba' }, { kod: 'TH', ad: 'Per', uzun: 'Perşembe' },
  { kod: 'FR', ad: 'Cum', uzun: 'Cuma' }, { kod: 'SA', ad: 'Cmt', uzun: 'Cumartesi' }, { kod: 'SU', ad: 'Paz', uzun: 'Pazar' }
];

export interface AjanZamani {
  acik: boolean;
  /**
   * hergun · gunler (haftanın günleri; `hafta` ile iki haftada bir) ·
   * ayda (ayın son `gunler[0]` günü) · kosul (yalnız iş olunca, her gece
   * bakılır) · tarih (tek seferlik)
   */
  tur: 'hergun' | 'gunler' | 'ayda' | 'kosul' | 'tarih';
  /** Eski alan (ajan başına saat); 12 Kasım'dan beri tur saati geçerli */
  saat?: string;
  gunler?: GunKodu[];
  /** gunler için: her hafta · tek haftalar · çift haftalar (ISO hafta numarası) */
  hafta?: 'her' | 'tek' | 'cift';
  /** YYYY-AA-GG */
  tarih?: string;
}

export interface Zamanlayici {
  guncellendi?: string;
  /** Gece turunun saati, 'SS:DD' İstanbul (12 Kasım: tek tur) */
  turSaati?: string;
  /** false: bütün tur durdu (ayarlar kalır) */
  turAcik?: boolean;
  /** Atlanacak gecelerin tarihi (turun çalıştığı gün, YYYY-AA-GG) */
  atla?: string[];
  /** O gece günü olmasa da bir kerelik çalışacak ajanlar: { 'YYYY-AA-GG': ['ajan', …] } */
  ekstra?: Record<string, string[]>;
  ajanlar: Record<string, AjanZamani>;
}

export type TurAyari = Omit<Zamanlayici, 'guncellendi' | 'ajanlar'>;

/** Tarihi 'YYYY-AA-GG' yazar (yerel gün) */
export const gunYaz = (t: Date) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;

/** Sıradaki turun günü: tur saati geçtiyse yarın */
export function siradakiTurGunu(turSaati: string, simdi = new Date()): Date {
  const [s, d] = turSaati.split(':').map(Number);
  const t = new Date(simdi);
  if (simdi.getHours() * 60 + simdi.getMinutes() >= s * 60 + d) t.setDate(t.getDate() + 1);
  t.setHours(12, 0, 0, 0);
  return t;
}

export const VARSAYILAN_TUR_SAATI = '01:00';

/** "İş olunca" seçeneğinde ajanın neye baktığı (gece turu da aynısını okur) */
export const KOSULLAR: Record<string, string> = {
  'viki-editoru': 'Cevapladığın ve işlenmemiş bir viki sorusu varsa',
  'video-editoru': "Drive'a yeni çekim düştüyse",
  'sosyal-medya-dagitimcisi': 'Onayladığın ve uyarlanmamış bir gönderi taslağı varsa',
  'merch-tasarimcisi': 'Seçtiğin bir merch fikri varsa',
};

/** Ayar yoksa: kapalı */
export const varsayilanZaman = (ad: string): AjanZamani => ({ acik: false, tur: KOSULLAR[ad] ? 'kosul' : 'gunler', gunler: [], hafta: 'her' });

/** ISO hafta numarası (tek / çift hafta için) */
export function isoHafta(t = new Date()): number {
  const d = new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()));
  const gun = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - gun);
  const yilBasi = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yilBasi.getTime()) / 86400000 + 1) / 7);
}

const GUN_SIRASI: GunKodu[] = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

/** Ajan o gün (İstanbul günü) sıradaysa true; "iş olunca" ajanları her gece bakılır */
export function bugunSirada(z: AjanZamani, t = new Date()): boolean {
  if (!z.acik) return false;
  const gun = GUN_SIRASI[t.getDay()];
  if (z.tur === 'hergun' || z.tur === 'kosul') return true;
  if (z.tur === 'gunler') {
    if (!(z.gunler || []).includes(gun)) return false;
    const h = isoHafta(t) % 2 === 1 ? 'tek' : 'cift';
    return !z.hafta || z.hafta === 'her' || z.hafta === h;
  }
  if (z.tur === 'ayda') {
    const hedef = (z.gunler || [])[0];
    if (!hedef || gun !== hedef) return false;
    const yediSonra = new Date(t); yediSonra.setDate(t.getDate() + 7);
    return yediSonra.getMonth() !== t.getMonth();  // ayın son o günü
  }
  if (z.tur === 'tarih') {
    const y = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    return z.tarih === y;
  }
  return false;
}

/**
 * Ajanın çalışacağı sıradaki tur (13 Kasım, Kemal: "Taslağa al" deyince sıradaki
 * geceyi söylesin). Tur durduysa, atlanan geceler, "Bu gece de" eklemeleri ve
 * ajanın günleri gece turuyla (araclar/gece_turu.py sirada) aynı kurala göre.
 * 'kapali': tur durdu ya da ajanın iki ay içinde günü yok.
 */
export function ajaninSiradakiTuru(z: Zamanlayici, ajan: string, simdi = new Date()): Date | 'kapali' {
  if (z.turAcik === false) return 'kapali';
  const ayar = z.ajanlar[ajan];
  const ilk = siradakiTurGunu(z.turSaati || VARSAYILAN_TUR_SAATI, simdi);
  for (let i = 0; i < 62; i++) {
    const t = new Date(ilk); t.setDate(ilk.getDate() + i);
    const g = gunYaz(t);
    if ((z.atla || []).includes(g)) continue;
    if ((ayar && bugunSirada(ayar, t)) || (z.ekstra?.[g] || []).includes(ajan)) return t;
  }
  return 'kapali';
}

/**
 * Ajan sıradaki turda çalışacak mı (23 Aralık, ajanların binası): "gece" günü ya da "Bu gece de" eklemesi,
 * "kosul" yalnız iş varsa, null çalışmaz. Tur durdu ya da gece atlanıyorsa null.
 */
export function buGece(z: Zamanlayici, ajan: string, simdi = new Date()): 'gece' | 'kosul' | null {
  const ilk = siradakiTurGunu(z.turSaati || VARSAYILAN_TUR_SAATI, simdi);
  const tur = ajaninSiradakiTuru(z, ajan, simdi);
  if (tur === 'kapali' || gunYaz(tur) !== gunYaz(ilk)) return null;
  return z.ajanlar[ajan]?.tur === 'kosul' && !(z.ekstra?.[gunYaz(ilk)] || []).includes(ajan) ? 'kosul' : 'gece';
}

/** "bu gece (01:00)" · "yarın gece" · "Salı 18 Kasım gecesi" — tur günü 01:00'de, yani bir önceki günün gecesi */
export function turGecesiYazisi(tur: Date, turSaati: string, simdi = new Date()): string {
  const once = new Date(tur); once.setDate(tur.getDate() - 1);
  const fark = Math.round((new Date(once.getFullYear(), once.getMonth(), once.getDate()).getTime()
    - new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate()).getTime()) / 86400000);
  if (tur.getTime() === siradakiTurGunu(turSaati, simdi).getTime()) return `bu gece (${turSaati})`;
  if (fark === 1) return `yarın gece (${turSaati})`;
  return `${once.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })} gecesi (${turSaati})`;
}

export async function zamanlayiciOku(anahtar: string): Promise<Zamanlayici> {
  try {
    const d = await ajansDosyasiOku(anahtar, ZAMANLAYICI_YOLU);
    const j = JSON.parse(base64Coz(d.content || '')) as Partial<Zamanlayici>;
    return {
      guncellendi: j.guncellendi,
      turAcik: j.turAcik !== false,
      atla: Array.isArray(j.atla) ? j.atla : [],
      ekstra: j.ekstra && typeof j.ekstra === 'object' ? j.ekstra : {},
      turSaati: typeof j.turSaati === 'string' && /^\d{2}:\d{2}$/.test(j.turSaati) ? j.turSaati : VARSAYILAN_TUR_SAATI,
      ajanlar: (j.ajanlar && typeof j.ajanlar === 'object') ? j.ajanlar : {}
    };
  } catch (e) {
    // Yalnız dosya gerçekten yoksa boş başlar (13 Kasım, Kod Bakımcısı: okuma
    // hatasında boş ayarla "Kaydet" dosyanın üstüne yazıyordu)
    if (e instanceof GithubHatasi && e.durum === 404) return { turSaati: VARSAYILAN_TUR_SAATI, ajanlar: {} };
    throw e;
  }
}

/** Ayarı ajansın deposuna yazar (Kemal "Kaydet"e basınca); GitHub adresini döner */
export function zamanlayiciYaz(anahtar: string, ajanlar: Record<string, AjanZamani>, tur: TurAyari = {}): Promise<string> {
  const turSaati = tur.turSaati || VARSAYILAN_TUR_SAATI;
  const bugun = gunYaz(new Date());
  // Geçmiş geceler dosyada birikmesin
  const atla = (tur.atla || []).filter(g => g >= bugun);
  const ekstra = Object.fromEntries(Object.entries(tur.ekstra || {}).filter(([g, l]) => g >= bugun && l.length));
  const temiz: Record<string, AjanZamani> = {};
  for (const [ad, z] of Object.entries(ajanlar)) {
    temiz[ad] = {
      acik: !!z.acik, tur: z.tur,
      ...((z.tur === 'gunler' || z.tur === 'ayda') && z.gunler?.length ? { gunler: z.tur === 'ayda' ? z.gunler.slice(0, 1) : z.gunler } : {}),
      ...(z.tur === 'gunler' && z.hafta && z.hafta !== 'her' ? { hafta: z.hafta } : {}),
      ...(z.tur === 'tarih' && z.tarih ? { tarih: z.tarih } : {})
    };
  }
  const dosya = {
    _aciklama: "Ajanların zamanlayıcısı. Kemal KKM → Ajanlar ve otomasyonlar → Zamanlayıcı'da 'Kaydet'e basınca yazılır. Her gece turSaati'nde tek gece turu çalışır (turAcik false ise hiç çalışmaz, atla'daki gecelerde çalışmaz); tur bu dosyayı okur ve o gece sırası gelen ajanları ve ekstra'daki bir kerelik ajanları çalıştırır (değişiklik ertesi gece geçerli). Saatler İstanbul; hafta tek/çift ISO hafta numarasıdır.",
    guncellendi: new Date().toISOString(),
    turSaati: /^\d{2}:\d{2}$/.test(turSaati) ? turSaati : VARSAYILAN_TUR_SAATI,
    turAcik: tur.turAcik !== false,
    ...(atla.length ? { atla } : {}),
    ...(Object.keys(ekstra).length ? { ekstra } : {}),
    ajanlar: temiz
  };
  const acik = Object.values(temiz).filter(z => z.acik).length;
  return ajansaDosyaYaz(anahtar, ZAMANLAYICI_YOLU, `${JSON.stringify(dosya, null, 2)}\n`, `KKM zamanlayıcı: ${acik} ajan açık`, 'zamanlayıcı');
}

const gunAdlari = (g?: GunKodu[]) => (g || []).map(k => GUNLER.find(x => x.kod === k)?.ad).filter(Boolean).join(', ');

/** "Pzt, Per", "Cuma · tek haftalar", "Ayın son Pazar'ı", "İş olunca", "Kapalı" */
export function zamanOzeti(z: AjanZamani): string {
  if (!z.acik) return 'Yalnız iş verince';
  if (z.tur === 'hergun') return 'Her gece';
  if (z.tur === 'kosul') return 'İş olunca';
  if (z.tur === 'gunler') {
    const g = gunAdlari(z.gunler) || 'gün seçilmedi';
    return z.hafta === 'tek' ? `${g} · tek haftalar` : z.hafta === 'cift' ? `${g} · çift haftalar` : g;
  }
  if (z.tur === 'ayda') return z.gunler?.[0] ? `Ayın son ${GUNLER.find(x => x.kod === z.gunler![0])?.uzun}` : 'Ayda bir · gün seçilmedi';
  if (z.tur === 'tarih') {
    if (!z.tarih) return 'tarih seçilmedi';
    const [y, a, g] = z.tarih.split('-').map(Number);
    return new Date(y, a - 1, g).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
  }
  return 'Kapalı';
}

// ---------------------------------------------------------------- model seçimi

/**
 * Ajanların modeli (2 Kasım, Kemal: "ilgili ajanın hangi yapay zekâ modelini
 * kullanacağını seçebileyim"). Kemal kartta seçer, "Kaydet"le
 * `kkm/ajan-modelleri.json`'a yazılır; Kems ajanı çalıştırırken bu modeli
 * kullanır. Seçim yoksa ajan dosyasındaki model geçerli. Yalnız Claude
 * modelleri (ajanlar Claude'un içinde çalışır).
 */
export const MODELLER_YOLU = 'kkm/ajan-modelleri.json';

export async function modelleriOku(anahtar: string): Promise<Record<string, ModelKodu>> {
  try {
    const d = await ajansDosyasiOku(anahtar, MODELLER_YOLU);
    const j = JSON.parse(base64Coz(d.content || '')) as { ajanlar?: Record<string, string> };
    return Object.fromEntries(Object.entries(j.ajanlar || {}).filter(([, m]) => MODELLER.some(x => x.kod === m))) as Record<string, ModelKodu>;
  } catch (e) {
    if (e instanceof GithubHatasi && e.durum === 404) return {}; // ilk kez: dosya yok
    throw e;
  }
}

export function modelleriYaz(anahtar: string, modeller: Record<string, ModelKodu>): Promise<string> {
  const dosya = {
    _aciklama: "Ajanların modeli. Kemal KKM → Ajanlar ve otomasyonlar'da ajan kartından seçip 'Kaydet'e basınca yazılır. Kems ajanı çalıştırırken bu modeli kullanır; listede olmayan ajan kendi dosyasındaki modelle çalışır.",
    guncellendi: new Date().toISOString(),
    ajanlar: modeller
  };
  return ajansaDosyaYaz(anahtar, MODELLER_YOLU, `${JSON.stringify(dosya, null, 2)}\n`, `KKM ajan modelleri: ${Object.keys(modeller).length} seçim`, 'model ayarı');
}
