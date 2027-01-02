import { adayBilgisi, bekleyenAdaylar } from './adaylar';
import { ajanAnahtari, onayKaydinaCevir, type AjanOnerisi, type OneriKarari } from './ajanOnerileri';
import { asamaBul } from './ajansta';
import { takmaAdlar } from './alanSablonu';
import type { AramaKaydi, AramaTuru } from './arama';
import { onaydakiIsler } from './bekleyenIsler';
import { asamaAdi } from './icerikAsamalari';
import { TUR_ADI, type IcerikDosyasi } from './icerikProfilleri';
import { kimdeAdi } from './isler';
import { isAnahtari, kararAnahtari } from './onaySayisi';
import { gorunum, onayKayitlari, oneriAnahtari, type OnayKaydi } from './onaylar';
import { kisaTarih } from './ozelGunler';
import { OYUN_VAKA_IDLERI } from './temizlik';
import { bekletiliyorMu, gonderiKovasi, kemalAdimi, kemaldeMi, KOVA_ADLARI, satirDurumu, satirYeri, type YapilacakSatiri } from './yapilacaklar';
import { TYPE_LABELS, WIKI_TYPES } from '../components/wiki/wikiSchema';
import type { Item } from '../types';

/**
 * Tek aramanın kayıtları (2 Ocak 2027): KKM kayıtları, Yapılacaklar tablosu, onaylar ve ajansın içerik dosyası aranacak
 * satırlara çevrilir. Saf; okunmuş veriyi alır, hiçbir yere yazmaz. Arama `arama.ts`'te. Test: `aramaKayitlari.test.ts`.
 */

/** Uygulamanın kendi iç kayıtları: açılacak bir ekranları yok */
const IC_KAYITLAR = new Set<string>(['map_settings', 'map_pin', 'tuval', 'site_ayar', 'gece_hazirlik', 'kkm_ayar']);
export const DEFTER_ETIKETI = 'gunluk-not';
export const defterNotuMu = (i: Item) => (i.tags || []).includes(DEFTER_ETIKETI);

/** Viki dışındaki türler: hangi düğmenin altında, ekrandaki adı */
const TUR_YERI: Record<string, [AramaTuru, string]> = {
  marka: ['marka', 'Marka'], drop: ['marka', 'Drop'], merch_urun: ['marka', 'Ürün'], channel: ['marka', 'Kanal'],
  ilham_madde: ['marka', 'İlham'], ilham_gorsel: ['marka', 'Galeri görseli'], ilham_kaynak: ['marka', 'İlham panosu'],
  blog_post: ['icerik', 'Blog yazısı'], kitap_proje: ['icerik', 'Kitap'], kitap_bolum: ['icerik', 'Kitap bölümü'],
  sosyal_gonderi: ['icerik', 'Kendi gönderin'], sosyal_seri: ['icerik', 'Seri'],
  oyun_tanitim: ['oyun', 'Oyun'], oyun_is: ['oyun', 'Oyun işi'], gdd_bolum: ['oyun', 'Tasarım adımı'], oyun_fikir: ['oyun', 'Oyun fikri'],
  fikir: ['not', 'Fikir']
};
/** Tanınmayan tür kaybolmasın: alanına göre */
const ALAN_YERI: Record<string, AramaTuru> = {
  merch: 'marka', markalar: 'marka', galeri: 'marka', ilham: 'marka', blog: 'icerik', kitap: 'icerik', sosyal: 'icerik', oyun: 'oyun', brainstorm: 'not', komuta: 'not'
};
const yaz = (...l: Array<string | false | undefined>) => l.filter(Boolean).join(', ');
const metni = (v: unknown) => (typeof v === 'string' ? v : '');

/** KKM kayıtları. Öneriler (`aday`) onaydır, `onayKayitlariniKur`'dadır. */
export function maddeKayitlari(items: Item[]): AramaKaydi[] {
  const bul = new Map(items.map(i => [i.id, i]));
  const adi = (id: unknown) => (typeof id === 'string' ? metni(bul.get(id)?.title) : '');
  return items.flatMap((i): AramaKaydi[] => {
    const m = (i.metadata || {}) as Record<string, any>;
    const merch = i.type === 'drop' || i.type === 'merch_urun';
    // Arşivden yalnız merch görünür (Merch → Arşiv)
    if ((i.archived && !merch) || i.type === 'aday' || IC_KAYITLAR.has(i.type)) return [];
    // Vikinin kendisinin de göstermedikleri (`WikiShell`)
    if (OYUN_VAKA_IDLERI.has(i.id) || (i.id === 'duzada_world_details' && i.type !== 'ada')) return [];
    // Bir maddeye dönüşmüş fikir: maddesi zaten sonuçta
    if (i.type === 'fikir' && m.donusenId && !defterNotuMu(i)) return [];
    const viki = i.type !== 'marka' && WIKI_TYPES.includes(i.type);
    const [tur, ad] = viki ? ['viki' as const, TYPE_LABELS[i.type] || ''] : defterNotuMu(i) ? ['not' as const, 'Not'] : TUR_YERI[i.type] ?? [ALAN_YERI[i.area] ?? 'viki', ''];
    const oyun = tur === 'oyun' && i.type !== 'oyun_tanitim' ? metni((bul.get(metni(m.oyunId) || 'oyun_tanitim')?.metadata as any)?.ad) : '';
    const bolumler = Array.isArray(m.wikiSections) ? m.wikiSections.map((b: any) => `${metni(b?.title)} ${metni(b?.content)}`) : [];
    const baglar = (i.links || []).map(adi).filter(Boolean);
    return [{
      anahtar: `madde:${i.id}`, tur, baslik: (i.type === 'oyun_tanitim' && metni(m.ad).trim()) || metni(i.title).trim() || 'Adsız',
      alt: yaz(ad, viki ? adi(m.placeId) : oyun, merch && metni(i.status), i.type === 'merch_urun' && adi(m.dropId), merch && i.archived && 'arşivde', viki && i.isProposal && 'öneri'),
      govde: [...takmaAdlar(i), i.notes, ...bolumler, (i.tags || []).filter(t => t !== DEFTER_ETIKETI).join(' '), baglar.length ? `Bağlı: ${baglar.join(', ')}` : ''].filter(Boolean).join(' · '),
      zaman: i.updatedAt, hedef: { tur: 'madde', id: i.id }
    }];
  });
}

/** Yapılacaklar tablosu. Kemal'deki satır Onay bekleyenler'de, öbürleri Yapılacaklar'da açılır. */
export function tabloKayitlari(satirlar: YapilacakSatiri[], simdi = new Date()): AramaKaydi[] {
  return satirlar.map(s => {
    const yer = satirYeri(s), kova = gonderiKovasi(s), kemalde = kemaldeMi(s);
    const durum = yer === 'kapandi' ? (satirDurumu(s) === 'sil' ? 'Silinsin' : 'Bitti') : kova ? KOVA_ADLARI[kova] : !kemalde ? 'Göndermediğin' : bekletiliyorMu(s, simdi) ? 'Beklettiğin' : 'Senden beklenen';
    return {
      anahtar: `satir:${s.code}`, tur: 'is', baslik: s.title, alt: yaz(durum, s.code), govde: [kemalAdimi(s), s.desc, s.comment].filter(Boolean).join(' · '),
      bitti: yer === 'kapandi', zaman: Date.parse(s.changedAt || s.sentAt || '') || 0,
      hedef: kemalde ? { tur: 'onay', anahtar: `satir:${s.code}` } : { tur: 'is', kod: s.code }
    };
  });
}

export interface OnayVerisi { oneriler: AjanOnerisi[]; kararlar: Record<string, OneriKarari>; /** Bugün yapılacak işi olan karar dosyası */ karar: { olusturuldu?: string; islemler: Array<{ baslik?: string }> } | null }
const ONAY_YERI = { liste: 'Senden beklenen', bekletilen: 'Beklettiğin', ajansta: 'Ajansta', arsiv: 'Gerekmedi', gizli: 'Gerekmedi' };

/** Onay bekleyenler'deki onay satırları; anahtarları ekrandakiyle aynı (`lib/onaySayisi.ts`) */
export function onayKayitlariniKur(items: Item[], v: OnayVerisi, gun?: string): AramaKaydi[] {
  const verilen = onayKayitlari(items);
  const kayit = (anahtar: string, k: OnayKaydi | undefined, baslik: string, ne: string, govde: string, zaman: number): AramaKaydi => {
    const yer = gorunum(k, gun);
    return { anahtar, tur: 'is', baslik, alt: yaz(ONAY_YERI[yer], ne), govde, zaman, bitti: yer === 'arsiv' || yer === 'gizli', hedef: { tur: 'onay', anahtar } };
  };
  const liste = [
    ...onaydakiIsler(items).map(is => kayit(isAnahtari(is), verilen[isAnahtari(is)], is.ad, 'tek seferlik iş', '', 0)),
    ...bekleyenAdaylar(items).map(a => { const b = adayBilgisi(a); return kayit(oneriAnahtari(a.id), verilen[oneriAnahtari(a.id)], a.title, 'öneri', yaz(b?.soru, b?.cevap), a.createdAt); }),
    // Uygulanmış ajan işinin Onay bekleyenler'de satırı kalmaz
    ...v.oneriler.filter(o => v.kararlar[o.id]?.durum !== 'uygula').map(o => {
      const k = v.kararlar[o.id];
      return kayit(ajanAnahtari(o.id), k && onayKaydinaCevir(k), o.baslik, kimdeAdi(o.ajan), [o.ozet, o.metin].filter(Boolean).join(' · '), Date.parse(o.tarih) || 0);
    }),
    ...(v.karar ? [kayit(kararAnahtari(v.karar), verilen[kararAnahtari(v.karar)], 'Ajansın kararları', 'onay', v.karar.islemler.map(i => metni(i.baslik)).join(' · '), Date.parse(v.karar.olusturuldu || '') || 0)] : [])
  ];
  // Düzenlemeye verilen işin yeni hâli geldiyse eski satır ekranda da yok
  return liste.filter(k => !k.alt.startsWith(ONAY_YERI.ajansta) || asamaBul(k.anahtar, [], v.oneriler).asama !== 'onayda');
}

/** Stüdyo'nun içerikleri (`kkm/icerik.json`) */
export const icerikKayitlari = (d: IcerikDosyasi): AramaKaydi[] => d.icerikler.map(i => ({
  anahtar: `icerik:${i.id}`, tur: 'icerik', baslik: i.baslik,
  alt: yaz(TUR_ADI[i.tur] || 'İçerik', d.profiller.find(p => p.id === i.profil)?.ad, /^\d{4}-\d{2}-\d{2}$/.test(i.gun || '') ? kisaTarih(i.gun!) : asamaAdi(i.asama)),
  govde: [i.seri, i.ozet].filter(Boolean).join(' · '), zaman: Date.parse(i.guncellendi || i.tarih) || 0, hedef: { tur: 'icerik', id: i.id }
}));

/** Menünün sayfaları: ad sayfanın, alt yazı alanın adı (aynıysa boş) */
export const sayfaKayitlari = (alanlar: Array<{ ad: string; sayfalar: Array<{ id: string; ad: string }> }>): AramaKaydi[] => alanlar.flatMap(a => a.sayfalar.map(s => ({
  anahtar: `sayfa:${s.id}`, tur: 'sayfa' as const, baslik: s.ad, alt: s.ad === a.ad ? '' : a.ad, hedef: { tur: 'sayfa' as const, id: s.id }
})));
