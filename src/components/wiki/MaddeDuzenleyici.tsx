import React, { useMemo, useState } from 'react';
import { KURUM_TIKI } from '../../lib/markaYapisi';
import { ArrowDown, ArrowUp, Plus, Save, Trash2, X } from 'lucide-react';
import type { Item, WikiSection } from '../../types';
import { parseKunye, kendiMetniYaz, ekSatirlariYaz, ekAdiGecerli } from './kunyeParser';
import { useKaydedilmemis } from '../../lib/kaydedilmemis';
import { BAG_GRUPLARI, BAG_GRUP_SIRASI, bagAdaylari, etkinSablon, ozelAlanKimligi, semaAlanlari, takmaAdlar, type BagGrubu, type SablonAlani, type SemaAlani, type VikiSablonu } from '../../lib/alanSablonu';
import { TYPE_LABELS, WIKI_TYPES, schemaKeyFor, getKunyeFields, getEkBilgiler } from './wikiSchema';
import { CINSIYETLER, cinsiyetOku, cinsiyeteGoreGizli } from '../../lib/kisiKunyeKurallari';
import { BAG_TURLERI, araBagMi, araTemizle, araYazisi, getRelationLabels, resolveAllRelations, type AraBag, type AraKisi, type BagTuru } from '../../utils/relations';
import { bagUygun, kaynakTurleri, uygunTurler } from '../../lib/bagKurallari';
import { GERCEK_YER, gercekYerMi, kaynakAdi as kaynakAdiOku, vikipedidenGetir, type VikipediSonucu } from '../../lib/vikipediKaynagi';

/** Kişinin cinsiyet alanının kayıttaki yolu (`kunyeSorulari.ts`) */
const CINSIYET_YOLU = 'metadata.profile.cinsiyet';

/**
 * Madde düzenleyici (yapisal-4, 25–28). Vikinin yönetim yüzünde "düzenle"ye
 * basınca maddenin üstünde açılır:
 *   - Künye alanları (türün şemasından; Kişi'de "Aile", Aile'de mahalle,
 *     uğraş, bağlı mekânlar / kişiler, adaya geliş)
 *   - Bağlar: hedef madde + sabit listeden bağ türü
 *   - Esin notu: yalnız Kemal görür; okuma yüzünde yok
 *   - Metin (1 Ekim, Kemal: "künye harici düzenleme yapamıyorum"): giriş
 *     metni ve vikide görünen bölümler (başlık + metin; ekle, sil, sırala).
 *     Metni Kemal yazar; burada hiçbir şey kendiliğinden doldurulmaz.
 * 23 Ekim: düzenleyici artık sağdan açılan yan panel (telefonda tam ekran);
 * dört sekme (Künye · Metin · Bağlar · Ayarlar), künyeye girmeyen eski satırlar
 * "Diğer bilgiler" olarak düzenlenir, altta onaylı "Maddeyi sil" durur.
 * Kayda yalnız "Kaydet" ile yazılır.
 */

interface Props {
  item: Item;
  allItems: Item[];
  onKaydet: (item: Item) => Promise<void>;
  /** "Bu türe alan ekle" (3. gece): verilirse yeni alan şablona da yazılır */
  onSablonYaz?: (s: VikiSablonu) => Promise<void>;
  onKapat: () => void;
  /** "Maddeyi sil" (23 Ekim): verilirse panelin altında onaylı silme düğmesi çıkar */
  onSil?: () => Promise<void>;
}

interface Bag { targetId: string; type: BagTuru; isProposal?: boolean; reason?: string; bas?: number; bit?: number; /** ekranda yazılan yıllar ("1950–1975") */ yil?: string; /** Aradaki kişiler (15 Aralık); burada değişmez, korunur */ ara?: AraKisi[]; araSon?: AraBag }

/** Bağın yılları (6. gece): "1950–1975", "1950–" (açık uçlu) ya da "1950" */
const bagYili = (b: Bag) => (typeof b.bas === 'number' ? `${b.bas}–${typeof b.bit === 'number' ? b.bit : ''}` : '');
function yilOku(s: string): { bas?: number; bit?: number } {
  const m = s.trim().match(/^(\d{3,4})\s*(?:[–—-]\s*(\d{3,4})?)?$/);
  if (!m) return {};
  const bas = Number(m[1]), bit = m[2] ? Number(m[2]) : undefined;
  return bit !== undefined && bit >= bas ? { bas, bit } : { bas };
}

const yolOku = (item: Item, yol: string): string => {
  const v = yol.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), item);
  return typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';
};

export const MaddeDuzenleyici: React.FC<Props> = ({ item, allItems, onKaydet, onSablonYaz, onKapat, onSil }) => {
  const sablonAnahtari = schemaKeyFor(item.type) || '';
  /** Bu düzenleyicide eklenen, henüz şablona yazılmamış alanlar */
  const [yeniAlanlar, setYeniAlanlar] = useState<SablonAlani[]>([]);
  const [alanAdi, setAlanAdi] = useState('');
  const [alanBagi, setAlanBagi] = useState<BagGrubu | ''>('');
  const sema: SemaAlani[] = useMemo(() => {
    const s = etkinSablon();
    const taslak = yeniAlanlar.length ? { ...s, [sablonAnahtari]: [...(s[sablonAnahtari] || []), ...yeniAlanlar] } : s;
    return semaAlanlari(sablonAnahtari, taslak).filter(f => f.fieldPath !== 'title' && f.fieldPath !== 'notes');
  }, [sablonAnahtari, yeniAlanlar]);
  const [alanlar, setAlanlar] = useState<Record<string, string>>(() => Object.fromEntries(sema.map(f => [f.fieldPath, yolOku(item, f.fieldPath)])));
  /** Üst madde (4. gece): her madde bir başka maddenin altına konabilir (metadata.placeId) */
  const [ust, setUst] = useState<string>(String(item.metadata?.placeId || ''));
  /** Takma adlar (3. gece): virgülle; eski adlar da burada görünür */
  const ilkTakma = useMemo(() => takmaAdlar(item).join(', '), [item]);
  const [takma, setTakma] = useState<string>(ilkTakma);
  const [baglar, setBaglar] = useState<Bag[]>(() => ((item.metadata?.relations as Bag[]) || []).filter(b => b && b.targetId));
  const [esin, setEsin] = useState<string>(String(item.metadata?.esin || ''));
  /** Gerçek yer (24 Kasım, Kemal; eski "Wikipedia'dan"): madde yerinde kalır, başında rozet ve kaynak bağlantısı görünür */
  const [wikipedia, setWikipedia] = useState<boolean>(gercekYerMi(item));
  const ilkKaynakAdi = kaynakAdiOku(item);
  const [kaynakAdi, setKaynakAdi] = useState<string>(ilkKaynakAdi);
  const ilkKaynakUrl = typeof item.metadata?.kaynakUrl === 'string' ? item.metadata.kaynakUrl : '';
  const [kaynakUrl, setKaynakUrl] = useState<string>(ilkKaynakUrl);
  /** Vikipedi'den getir (14 Kasım): özet aday olarak görünür; kayda Kemal "Kaydet"e basınca girer */
  const [vikiAd, setVikiAd] = useState<string>(item.title);
  const [vikiSonuc, setVikiSonuc] = useState<VikipediSonucu | null>(null);
  const [vikiDurum, setVikiDurum] = useState<'' | 'araniyor' | 'hata'>('');
  const [vikiEklendi, setVikiEklendi] = useState(false);
  const vikiGetir = async () => {
    setVikiDurum('araniyor'); setVikiSonuc(null); setVikiEklendi(false);
    try { setVikiSonuc(await vikipedidenGetir(vikiAd)); setVikiDurum(''); }
    catch { setVikiDurum('hata'); }
  };
  /** Alan boşsa metindeki künye satırından okunan değer — kutuda soluk görünür */
  const metindeki = useMemo(() => new Map(getKunyeFields(item).map(f => [f.id, f.value])), [item]);
  /** Seçili cinsiyet (1 Aralık): erkekte Doğumdaki soyadı ve Doğduğu aile kutusu görünmez; değeri kayıtta kalır */
  const cinsiyet = sablonAnahtari === 'kisi' ? cinsiyetOku(alanlar[CINSIYET_YOLU] || metindeki.get('cinsiyet') || '') : '';
  const gorunenSema = sema.filter(f => !cinsiyeteGoreGizli(cinsiyet, f.id));
  const ipucu = (id: string, soru: string) => (metindeki.get(id) ? `metinde: ${metindeki.get(id)}` : soru);
  /** Maddenin adı (2 Ekim, Kemal: "isimleri değiştirmek mümkün değil") */
  const [ad, setAd] = useState<string>(item.title);
  /** Giriş metni: notlardaki kendi metin (künye satırları hariç) */
  const ilkGiris = useMemo(() => parseKunye(item).kendiMetni, [item]);
  const [giris, setGiris] = useState<string>(ilkGiris);
  /** Diğer bilgiler (23 Ekim): künyeye girmeyen eski "Bilgiler" satırları */
  const ilkEkler = useMemo(() => getEkBilgiler(item, { includeSecrets: true }), [item]);
  const [ekler, setEkler] = useState<{ label: string; value: string }[]>(() => ilkEkler.map(e => ({ label: e.label, value: e.value })));
  const ekDegisti = JSON.stringify(ekler) !== JSON.stringify(ilkEkler.map(e => ({ label: e.label, value: e.value })));
  const ekHatali = ekler.some(e => e.value.trim() && !ekAdiGecerli(e.label));
  const [sekme, setSekme] = useState<'kunye' | 'metin' | 'baglar' | 'ayar'>('kunye');
  const [silOnay, setSilOnay] = useState(false);
  const [siliniyor, setSiliniyor] = useState(false);
  const [bolumler, setBolumler] = useState<WikiSection[]>(() => ((item.metadata?.wikiSections as WikiSection[]) || []).map(b => ({ ...b })));
  // Metin değiştiyse kaydetmeden çıkarken sorulur
  const metinDegisti = ust !== String(item.metadata?.placeId || '') || yeniAlanlar.length > 0 || takma.trim() !== ilkTakma.trim() || ad.trim() !== item.title.trim() || giris.trim() !== ilkGiris.trim() || ekDegisti || JSON.stringify(bolumler) !== JSON.stringify((item.metadata?.wikiSections as WikiSection[]) || [])
    || wikipedia !== gercekYerMi(item) || kaynakUrl.trim() !== ilkKaynakUrl.trim() || kaynakAdi.trim() !== ilkKaynakAdi;
  useKaydedilmemis(metinDegisti);
  const bolumYaz = (n: number, d: Partial<WikiSection>) => setBolumler(bs => bs.map((b, k) => (k === n ? { ...b, ...d } : b)));
  const bolumTasi = (n: number, yon: -1 | 1) => setBolumler(bs => {
    const j = n + yon;
    if (j < 0 || j >= bs.length) return bs;
    const y = bs.slice();
    [y[n], y[j]] = [y[j], y[n]];
    return y;
  });
  /** Markalar'da kurum olarak görünsün mü (1 Ekim, Kemal: "ben tikle seçerim") */
  const kurumTikiVar = item.type !== 'marka' && item.type !== 'kulüp';
  const [kurum, setKurum] = useState<boolean>(item.metadata?.[KURUM_TIKI] === true);
  const [yeniHedef, setYeniHedef] = useState('');
  /** Öbür maddelerin kaydında bu maddeye yazılmış bağlar (21 Ekim): yalnız gösterilir, buradan değişmez */
  const gelenBaglar = useMemo(() => resolveAllRelations(item, allItems)
    .filter(r => r.originItemId !== item.id && !r.isProposal && (r.type !== 'genel bağlantı') && r.sourceId !== item.id)
    // Bu maddenin kendi kaydında aynı kişiyle aynı tür bağ zaten varsa tekrar yazılmaz
    .filter(r => !baglar.some(b => b.targetId === r.sourceId && b.type === r.type)), [item, allItems, baglar]);
  // Bağ türü madde türüne özel (8 Ekim, `lib/bagKurallari.ts`): bu maddenin
  // kurabileceği türler; hedef listesi seçilen türe uyan maddeler
  const izinliTurler = useMemo(() => kaynakTurleri(item.type), [item.type]);
  const [yeniTur, setYeniTur] = useState<BagTuru>('genel bağlantı');
  const [yaziliyor, setYaziliyor] = useState(false);

  const hedefler = useMemo(() => allItems
    .filter(i => i.id !== item.id && !i.archived && !i.isProposal && WIKI_TYPES.includes(i.type) && i.type !== 'oda')
    .sort((a, b) => a.title.localeCompare(b.title, 'tr')), [allItems, item.id]);
  /** Üst madde adayları: kendisi ve kendi alt maddeleri hariç (döngü olmasın) */
  const ustAdaylari = useMemo(() => {
    const altlar = new Set<string>([item.id]);
    let degisti = true;
    while (degisti) {
      degisti = false;
      for (const i of allItems) {
        const p = i.metadata?.placeId;
        if (p && altlar.has(p) && !altlar.has(i.id)) { altlar.add(i.id); degisti = true; }
      }
    }
    return hedefler.filter(h => !altlar.has(h.id));
  }, [hedefler, allItems, item.id]);
  /** Mahalle alanı için seçenekler: üst düzey 'yer' kayıtları (mahalleler) */
  const mahalleSecenekleri = useMemo(() => hedefler.filter(i => i.type === 'yer' && !i.metadata?.placeId).map(i => i.title), [hedefler]);

  const kaydet = async () => {
    setYaziliyor(true);
    try {
      const metadata = { ...(item.metadata || {}) } as Record<string, unknown>;
      const profil = { ...((metadata.profile as Record<string, unknown>) || {}) };
      const ozel = { ...((metadata.alanlar as Record<string, unknown>) || {}) };
      for (const f of sema) {
        const v = (alanlar[f.fieldPath] || '').trim();
        if (f.fieldPath.startsWith('metadata.profile.')) profil[f.fieldPath.slice('metadata.profile.'.length)] = v;
        else if (f.fieldPath.startsWith('metadata.alanlar.')) ozel[f.fieldPath.slice('metadata.alanlar.'.length)] = v;
        else if (f.fieldPath.startsWith('metadata.')) metadata[f.fieldPath.slice('metadata.'.length)] = v;
      }
      // Diğer bilgiler (23 Ekim): yalnız değiştiyse; eski profil satırları boşaltılır
      let ekNotlari = item.notes;
      if (ekDegisti) {
        const temiz = ekler.map(e => ({ label: e.label.trim(), value: e.value.replace(/\s*\n\s*/g, ' ').trim() })).filter(e => e.label && e.value);
        const notlardan = ilkEkler.filter(e => e.id.startsWith('ek_')).map(e => ({ label: e.label, value: e.value }));
        ekNotlari = ekSatirlariYaz(item, notlardan, temiz);
        for (const e of ilkEkler) if (e.id.startsWith('eski_')) profil[e.id.slice(5)] = '';
      }
      metadata.profile = profil;
      if (Object.keys(ozel).length) metadata.alanlar = ozel;
      // Takma adlar: eski adlardan silinen de silinir
      const takmaListe = Array.from(new Set(takma.split(/[,;]/).map(t => t.trim()).filter(Boolean)));
      if (takmaListe.length || Array.isArray(metadata.aliases)) metadata.aliases = takmaListe;
      if (Array.isArray(metadata.eskiAdlar)) metadata.eskiAdlar = (metadata.eskiAdlar as unknown[]).filter(e => typeof e === 'string' && takmaListe.includes(e));
      // Yeni alanlar önce şablona (kayıt reddedilirse madde de yazılmaz)
      if (yeniAlanlar.length && onSablonYaz) {
        const s = etkinSablon();
        await onSablonYaz({ ...s, [sablonAnahtari]: [...(s[sablonAnahtari] || []), ...yeniAlanlar] });
      }
      // Firestore: undefined yazılmaz
      metadata.relations = baglar.map(b => {
        const o: Record<string, unknown> = { targetId: b.targetId, type: b.type };
        if (b.isProposal) o.isProposal = true;
        if (b.reason) o.reason = b.reason;
        // Aradaki kişiler (15 Aralık) olduğu gibi korunur
        const ara = araTemizle(b.ara);
        if (ara.length) o.ara = ara;
        if (ara.length && araBagMi(b.araSon)) o.araSon = b.araSon;
        const y = b.yil !== undefined ? yilOku(b.yil) : { bas: b.bas, bit: b.bit };
        if (typeof y.bas === 'number') o.bas = y.bas;
        if (typeof y.bit === 'number') o.bit = y.bit;
        return o;
      });
      metadata.esin = esin.trim();
      // Üst madde: kayıt birleşerek yazıldığı için kaldırınca boş yazılır
      if (ust || metadata.placeId) metadata.placeId = ust;
      // Bölümler: boş başlık ve boş metinli olanlar atılır; undefined yazılmaz
      metadata.wikiSections = bolumler
        .map(b => ({ id: b.id, title: b.title.trim(), content: b.content.trim(), status: b.status || 'resmi' }))
        .filter(b => b.title || b.content);
      // Tik kalkınca false yazılır: kayıt birleşerek yazıldığı için anahtarı silmek yetmez
      if (kurumTikiVar && (kurum || metadata[KURUM_TIKI] !== undefined)) metadata[KURUM_TIKI] = kurum;
      // Gerçek yer işareti: kayıt birleşerek yazıldığı için kaldırınca boş yazılır; eski 'wikipedia' işareti dokunulmadıkça kalır
      if (wikipedia !== gercekYerMi(item)) metadata.kaynak = wikipedia ? GERCEK_YER : '';
      if (wikipedia || metadata.kaynakUrl !== undefined) metadata.kaynakUrl = wikipedia ? kaynakUrl.trim() : '';
      if (wikipedia || metadata.kaynakAdi !== undefined) metadata.kaynakAdi = wikipedia ? kaynakAdi.trim() : '';
      const notesTaban = ekDegisti ? { ...item, notes: ekNotlari } : item;
      const notes = giris.trim() === ilkGiris.trim() ? notesTaban.notes : kendiMetniYaz(notesTaban, giris);
      // Boş ad yazılmaz; eski ad kalır
      const title = ad.trim() || item.title;
      await onKaydet({ ...item, title, notes, metadata: metadata as Item['metadata'], updatedAt: Date.now() });
      onKapat();
    } catch {
      // Sunucu yazmadı: uyarıyı uygulama gösterir; düzenleyici açık kalır,
      // yazılan metin kaybolmaz (2 Ekim gece)
    } finally {
      setYaziliyor(false);
    }
  };

  const sil = async () => {
    if (!onSil) return;
    setSiliniyor(true);
    try {
      await onSil();
      onKapat();
    } catch {
      // Silinemedi: uyarıyı uygulama gösterir; panel açık kalır
    } finally {
      setSiliniyor(false);
    }
  };

  const secim = 'text-[13px] bg-white dark:bg-[#2E2E2E] border border-bej/70 dark:border-[#3A3A3A] rounded px-2 py-1.5 focus:outline-hidden focus:border-kiremit';
  const girdi = 'w-full text-[13px] bg-white dark:bg-[#2E2E2E] border border-bej/70 dark:border-[#3A3A3A] rounded px-2.5 py-1.5 focus:outline-hidden focus:border-kiremit';

  const sekmeler: Array<[typeof sekme, string]> = [['kunye', 'Künye'], ['metin', 'Metin'], ['baglar', 'Bağlar'], ['ayar', 'Ayarlar']];

  return (
    <div className="fixed inset-0 z-[55] flex flex-col bg-[#FAF8F5] dark:bg-[#262626] sm:left-auto sm:w-[480px] sm:border-l sm:border-bej/70 dark:sm:border-[#525252] sm:shadow-2xl">
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-bej/70 dark:border-[#3A3A3A]">
        <h2 className="font-sans text-[15px] font-bold">Düzenle · {TYPE_LABELS[item.type] || item.type}</h2>
        <button type="button" onClick={onKapat} aria-label="Kapat" className="p-1 text-gri hover:text-lacivert dark:text-bej/85 dark:hover:text-[#ECECEA]"><X size={16} /></button>
      </div>
      <div className="flex overflow-x-auto border-b border-bej/70 dark:border-[#3A3A3A] px-2" role="tablist">
        {sekmeler.map(([k, ad_]) => (
          <button key={k} type="button" role="tab" aria-selected={sekme === k} onClick={() => setSekme(k)}
            className={`shrink-0 px-3 py-2.5 text-[13px] font-semibold border-b-2 -mb-px ${sekme === k ? 'border-kiremit text-lacivert dark:text-[#ECECEA]' : 'border-transparent text-gri dark:text-bej/85 hover:text-lacivert dark:hover:text-[#ECECEA]'}`}>
            {ad_}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {sekme === 'kunye' && (
       <div className="space-y-5">
      <label className="block">
        <span className="block text-[11px] text-gri dark:text-bej/85 mb-0.5">Ad</span>
        <input value={ad} onChange={e => setAd(e.target.value)} placeholder={item.title} className={`${girdi} font-semibold`} />
      </label>

      {sema.length > 0 && (
        <div>
          <div className="postmark-label text-gri dark:text-bej/85 mb-2">Künye</div>
          <div className="grid gap-2 sm:grid-cols-2">
            {gorunenSema.map(f => f.id === 'cinsiyet' ? (
              <div key={f.id} className="block" role="radiogroup" aria-label={f.label}>
                <span className="block text-[11px] text-gri dark:text-bej/85 mb-0.5">{f.label}</span>
                <div className="flex gap-1.5">
                  {CINSIYETLER.map(c => {
                    const secili = cinsiyet === c;
                    return (
                      <button key={c} type="button" role="radio" aria-checked={secili}
                        // Seçiliye yeniden basınca seçim kalkar (boş = seçilmemiş)
                        onClick={() => setAlanlar(a => ({ ...a, [f.fieldPath]: secili ? '' : c }))}
                        className={`flex-1 text-[13px] px-2.5 py-1.5 rounded border ${secili ? 'bg-[#0E1C4F] dark:bg-[#525252] text-krem border-[#0E1C4F] dark:border-[#3A3A3A] font-semibold' : 'bg-white dark:bg-[#2E2E2E] border-bej/70 dark:border-[#3A3A3A] hover:border-kiremit'}`}>
                        {c}
                      </button>
                    );
                  })}
                </div>
                {!cinsiyet && <span className="block mt-0.5 text-[10px] text-gri dark:text-bej/85">seçilmedi</span>}
              </div>
            ) : (
              <label key={f.id} className="block">
                <span className="block text-[11px] text-gri dark:text-bej/85 mb-0.5">{f.label}</span>
                {f.bag?.length ? (
                  <>
                    <input list={`bag-${f.id}`} value={alanlar[f.fieldPath] || ''} onChange={e => setAlanlar(a => ({ ...a, [f.fieldPath]: e.target.value }))} placeholder={ipucu(f.id, f.coklu ? `${f.question} (virgülle birden çok)` : f.question)} className={girdi} />
                    <datalist id={`bag-${f.id}`}>{bagAdaylari(allItems, f.bag, item.id).map(a => <option key={a.id} value={a.title} />)}</datalist>
                    <span className="block mt-0.5 text-[10px] text-gri dark:text-bej/85">bağ alanı · {f.bag.map(g => BAG_GRUPLARI[g].ad).join(', ')}</span>
                  </>
                ) : f.id === 'region' ? (
                  <>
                    <input list="mahalle-listesi" value={alanlar[f.fieldPath] || ''} onChange={e => setAlanlar(a => ({ ...a, [f.fieldPath]: e.target.value }))} placeholder={ipucu(f.id, f.question)} className={girdi} />
                    <datalist id="mahalle-listesi">{mahalleSecenekleri.map(m => <option key={m} value={m} />)}</datalist>
                  </>
                ) : (
                  <input value={alanlar[f.fieldPath] || ''} onChange={e => setAlanlar(a => ({ ...a, [f.fieldPath]: e.target.value }))} placeholder={ipucu(f.id, f.question)} className={girdi} />
                )}
              </label>
            ))}
          </div>
          <p className="mt-1.5 text-[11px] text-gri dark:text-bej/85">Boş bırakılan alan, metindeki künye satırında yazıyorsa oradan okunur.</p>
          {onSablonYaz && sablonAnahtari && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input value={alanAdi} onChange={e => setAlanAdi(e.target.value)} placeholder="Bu türe yeni alan (ör. Lakabı)" className={`${girdi} flex-1 min-w-[160px]`} />
              <select value={alanBagi} onChange={e => setAlanBagi(e.target.value as BagGrubu | '')} className={secim} aria-label="Bağ alanı mı">
                <option value="">düz yazı</option>
                {BAG_GRUP_SIRASI.map(g => <option key={g} value={g}>bağ · {BAG_GRUPLARI[g].ad}</option>)}
              </select>
              <button type="button" disabled={!alanAdi.trim()} onClick={() => {
                const mevcut = [...(etkinSablon()[sablonAnahtari] || []), ...yeniAlanlar];
                setYeniAlanlar(y => [...y, { id: ozelAlanKimligi(alanAdi.trim(), mevcut), label: alanAdi.trim(), ozel: true, ...(alanBagi ? { bag: [alanBagi] } : {}) }]);
                setAlanAdi(''); setAlanBagi('');
              }} className="inline-flex items-center gap-1 text-[12px] font-mono px-2.5 py-1.5 rounded border border-bej/70 hover:border-kiremit disabled:opacity-40">
                <Plus size={13} /> Bu türe alan ekle
              </button>
              {yeniAlanlar.length > 0 && <span className="w-full text-[11px] text-[#C23B40] dark:text-kiremit">Yeni alan "Kaydet"e basınca bu türün bütün maddelerine gelir.</span>}
            </div>
          )}
        </div>
      )}

      <div>
        <div className="postmark-label text-gri dark:text-bej/85 mb-1">Diğer bilgiler</div>
        <p className="mb-2 text-[11px] text-gri dark:text-bej/85">Künyeye girmeyen eski satırlar. Vikide sayfanın "Bilgiler" bölümünde görünür.</p>
        {ekler.length === 0 && <p className="text-[12px] text-gri dark:text-bej/85 mb-2">Henüz yok.</p>}
        <ul className="space-y-1.5 mb-2">
          {ekler.map((e, n) => (
            <li key={n} className="flex items-center gap-1.5">
              <input value={e.label} onChange={ev => setEkler(es => es.map((x, k) => (k === n ? { ...x, label: ev.target.value } : x)))} placeholder="Adı" aria-label="Bilginin adı"
                className={`${girdi} !w-40 shrink-0 ${e.value.trim() && !ekAdiGecerli(e.label) ? 'border-kiremit' : ''}`} />
              <input value={e.value} onChange={ev => setEkler(es => es.map((x, k) => (k === n ? { ...x, value: ev.target.value } : x)))} placeholder="Değeri" aria-label="Bilginin değeri" className={`${girdi} flex-1 min-w-0`} />
              <button type="button" aria-label="Satırı sil" onClick={() => setEkler(es => es.filter((_, k) => k !== n))} className="p-2 text-gri dark:text-bej/85 hover:text-kiremit"><Trash2 size={14} /></button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setEkler(es => [...es, { label: '', value: '' }])}
          className="inline-flex items-center gap-1 text-[12px] font-mono px-2.5 py-1.5 rounded border border-bej/70 hover:border-kiremit">
          <Plus size={13} /> Satır ekle
        </button>
      </div>
        </div>
        )}
        {sekme === 'metin' && (
       <div className="space-y-5">
      <div>
        <span className="block text-[11px] text-gri dark:text-bej/85 mb-0.5">Giriş metni</span>
        <textarea value={giris} onChange={e => setGiris(e.target.value)} rows={6} placeholder="Maddenin giriş metni — sen yazıyorsun." className={`${girdi} leading-relaxed`} />
        <div className="mt-3 space-y-3">
          {bolumler.map((b, n) => (
            <div key={b.id} className="rounded border border-bej/60 dark:border-[#3A3A3A] p-2.5 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <input value={b.title} onChange={e => bolumYaz(n, { title: e.target.value })} placeholder="Bölüm başlığı (ör. Tarihçe)" className={`${girdi} font-semibold`} />
                {b.status === 'öneri' && <span className="shrink-0 text-[11px] px-1.5 py-0.5 rounded bg-kiremit/15 text-[#C23B40] dark:text-kiremit">öneri</span>}
                <button type="button" aria-label="Yukarı" onClick={() => bolumTasi(n, -1)} disabled={n === 0} className="p-2 text-gri dark:text-bej/85 hover:text-kiremit disabled:opacity-30"><ArrowUp size={14} /></button>
                <button type="button" aria-label="Aşağı" onClick={() => bolumTasi(n, 1)} disabled={n === bolumler.length - 1} className="p-2 text-gri dark:text-bej/85 hover:text-kiremit disabled:opacity-30"><ArrowDown size={14} /></button>
                <button type="button" aria-label="Bölümü sil" onClick={() => setBolumler(bs => bs.filter((_, k) => k !== n))} className="p-2 text-gri dark:text-bej/85 hover:text-kiremit"><Trash2 size={14} /></button>
              </div>
              <textarea value={b.content} onChange={e => bolumYaz(n, { content: e.target.value })} rows={4} placeholder="Bölümün metni…" className={`${girdi} leading-relaxed`} />
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setBolumler(bs => [...bs, { id: `b${Date.now()}`, title: '', content: '', status: 'resmi' }])}
          className="mt-2 inline-flex items-center gap-1 text-[12px] font-mono px-2.5 py-1.5 rounded border border-bej/70 hover:border-kiremit">
          <Plus size={13} /> Bölüm ekle
        </button>
      </div>
        </div>
        )}
        {sekme === 'baglar' && (
       <div className="space-y-5">
      <div>
        <div className="postmark-label text-gri dark:text-bej/85 mb-2">Bağlar</div>
        {baglar.length === 0 && <p className="text-[12px] text-gri dark:text-bej/85 mb-2">Henüz bağ yok.</p>}
        <ul className="space-y-1.5 mb-2">
          {baglar.map((b, n) => {
            const h = allItems.find(i => i.id === b.targetId);
            return (
              <li key={`${b.targetId}-${n}`} className="flex flex-wrap items-center gap-2 text-[13px]">
                <select value={b.type} onChange={e => setBaglar(bs => bs.map((x, k) => (k === n ? { ...x, type: e.target.value as BagTuru } : x)))} className={secim}>
                  {/* Yalnız uyan türler; var olan uymayan tür seçili kalır, "uymuyor" yazar */}
                  {BAG_TURLERI.filter(t => t.id === b.type || !h || uygunTurler(item.type, h.type).includes(t.id)).map(t => <option key={t.id} value={t.id}>{t.ad}</option>)}
                </select>
                <span className="flex-1 min-w-0 truncate" title={[b.reason, araYazisi(b.ara)].filter(Boolean).join(' · ') || undefined}>{h?.title || 'silinmiş madde'}{b.isProposal ? ' · öneri' : ''}{b.ara?.length ? ` · ${araYazisi(b.ara)}` : ''}
                  {h && !bagUygun(b.type, item.type, h.type) && <span className="ml-1.5 text-[11px] text-[#C23B40] dark:text-kiremit" title="Bu bağ türü bu iki madde arasında olmaz; türü değiştir ya da bağı kaldır">· uymuyor</span>}
                </span>
                <input value={b.yil ?? bagYili(b)} onChange={e => setBaglar(bs => bs.map((x, k) => (k === n ? { ...x, yil: e.target.value } : x)))}
                  placeholder="yıllar" aria-label="Bağın yılları" title="İsteğe bağlı: 1950–1975 ya da 1950– (sürüyor)"
                  className={`${secim} w-28 ${b.yil && b.yil.trim() && yilOku(b.yil).bas === undefined ? 'border-kiremit' : ''}`} />
                {/* Öneriyi onayla (15 Aralık): öneri işareti kalkar, neden kalır; Kaydet'le yazılır */}
                {b.isProposal && (
                  <button type="button" title="Öneri işaretini kaldır (Kaydet'e basınca yazılır)"
                    onClick={() => setBaglar(bs => bs.map((x, k) => { if (k !== n) return x; const { isProposal: _o, ...kalan } = x; return kalan; }))}
                    className="px-2 py-0.5 rounded border border-dashed border-kiremit/60 text-[11px] text-[#C23B40] dark:text-kiremit hover:bg-kiremit/10">Öneriyi onayla</button>
                )}
                <button type="button" aria-label="Bağı kaldır" onClick={() => setBaglar(bs => bs.filter((_, k) => k !== n))} className="p-1 text-gri dark:text-bej/85 hover:text-kiremit"><Trash2 size={14} /></button>
              </li>
            );
          })}
        </ul>
        {gelenBaglar.length > 0 && (
          <div className="mb-2 rounded border border-dashed border-bej/70 dark:border-[#525252] px-3 py-2">
            <p className="text-[11px] font-mono text-gri dark:text-bej/85 mb-1">Öbür maddelerin kaydından gelen bağlar (burada değişmez; orada değişir)</p>
            <ul className="space-y-0.5 text-[13px]">
              {gelenBaglar.map(r => (
                <li key={r.id}>
                  <span className="text-gri dark:text-bej/85">{getRelationLabels(r.type, r.sourceType, r.targetType).inverse}: </span>
                  {r.sourceTitle}
                  <span className="text-[11px] text-gri dark:text-bej/85"> · {r.sourceTitle} kaydında yazılı</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <select value={yeniTur} onChange={e => { setYeniTur(e.target.value as BagTuru); setYeniHedef(''); }} className={secim}>
            {BAG_TURLERI.filter(t => izinliTurler.includes(t.id)).map(t => <option key={t.id} value={t.id}>{t.ad}</option>)}
          </select>
          <select value={yeniHedef} onChange={e => setYeniHedef(e.target.value)} className={`${secim} flex-1 min-w-[160px]`}>
            <option value="">Madde seç…</option>
            {hedefler.filter(h => bagUygun(yeniTur, item.type, h.type)).map(h => <option key={h.id} value={h.id}>{h.title} · {TYPE_LABELS[h.type] || h.type}</option>)}
          </select>
          <button type="button" disabled={!yeniHedef} onClick={() => { setBaglar(bs => [...bs, { targetId: yeniHedef, type: yeniTur }]); setYeniHedef(''); }}
            className="inline-flex items-center gap-1 text-[12px] font-mono px-2.5 py-1.5 rounded border border-bej/70 hover:border-kiremit disabled:opacity-40">
            <Plus size={13} /> Bağ ekle
          </button>
        </div>
      </div>
        </div>
        )}
        {sekme === 'ayar' && (
       <div className="space-y-5">
      <label className="block">
        <span className="block text-[11px] text-gri dark:text-bej/85 mb-0.5">Üst madde · bu madde neyin altında?</span>
        <select value={ust} onChange={e => setUst(e.target.value)} className={`${secim} w-full`}>
          <option value="">— yok (en üstte)</option>
          {ustAdaylari.map(h => <option key={h.id} value={h.id}>{h.title} · {TYPE_LABELS[h.type] || h.type}</option>)}
        </select>
      </label>

      <label className="block">
        <span className="block text-[11px] text-gri dark:text-bej/85 mb-0.5">Takma adlar · virgülle</span>
        <input value={takma} onChange={e => setTakma(e.target.value)} placeholder="Başka adları (ör. Düzada Köyü). Vikide geçince bağlantı olur." className={girdi} />
      </label>

      <div>
        <div className="postmark-label text-gri dark:text-bej/85 mb-1">Esin notu · yalnız sen görürsün</div>
        <textarea value={esin} onChange={e => setEsin(e.target.value)} rows={3} placeholder="Bu madde neyden esinlendi? Sitede ve okuma yüzünde görünmez." className={girdi} />
      </div>

      <div>
        <label className="flex items-start gap-3 min-h-11 cursor-pointer">
          <input type="checkbox" checked={wikipedia} onChange={e => setWikipedia(e.target.checked)} className="mt-1 w-5 h-5 accent-[#0E1C4F] dark:accent-[#F26B6F] shrink-0" />
          <span>
            <span className="block text-[14px] font-semibold">Gerçek yer</span>
            <span className="block text-[12px] text-gri dark:text-bej/85">Tiklersen maddenin başında ve viki listesinde "Gerçek yer" işareti görünür; tıklanınca kaynak açılır. Gerçek dünyadan gelen bilgi kurgudan ayırt edilir, Mahalle alanı boş kalsa da eksik sayılmaz. Madde yerinde kalır.</span>
          </span>
        </label>
        {wikipedia && (
          <div className="mt-1 pl-8">
            <span className="block text-[11px] text-gri dark:text-bej/85 mb-0.5">Vikipedi'de aranacak ad</span>
            <div className="flex gap-1.5">
              <input value={vikiAd} onChange={e => setVikiAd(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void vikiGetir(); } }} className={`${girdi} min-w-0`} />
              <button type="button" onClick={() => void vikiGetir()} disabled={!vikiAd.trim() || vikiDurum === 'araniyor'}
                className="shrink-0 min-h-11 px-3 rounded text-[12.5px] font-semibold bg-[#0E1C4F] text-white dark:bg-[#F26B6F] disabled:opacity-50">
                {vikiDurum === 'araniyor' ? 'Aranıyor…' : "Vikipedi'den getir"}
              </button>
            </div>
            {vikiDurum === 'hata' && <span className="block mt-1 text-[12px] text-[#C23B40] dark:text-kiremit">Vikipedi'ye ulaşılamadı; biraz sonra yeniden dene. Hiçbir şey yazılmadı.</span>}
            {vikiSonuc && (
              <div className="mt-2 rounded-lg border border-dashed border-[#0E1C4F]/40 dark:border-[#ECECEA]/40 p-2.5">
                {vikiSonuc.durum === 'yok' && (
                  <>
                    <span className="block text-[13px] font-semibold text-[#C23B40] dark:text-kiremit">Bu adla Vikipedi sayfası yok.</span>
                    <span className="block mt-1 text-[12px]">Adı kısaltıp yeniden dene (ör. yalnız yerin adı). Hiçbir şey yazılmadı.</span>
                  </>
                )}
                {vikiSonuc.durum === 'cokAnlamli' && (
                  <>
                    <span className="block text-[13px] font-semibold text-[#C23B40] dark:text-kiremit">Bu adın Vikipedi'de birden çok anlamı var.</span>
                    <span className="block mt-1 text-[12px]">Adı netleştirip yeniden dene. <a href={vikiSonuc.adres} target="_blank" rel="noopener noreferrer" className="underline">Anlamlara bak</a></span>
                  </>
                )}
                {vikiSonuc.durum === 'bulundu' && (
                  <>
                    <span className="postmark-label block mb-1">Vikipedi'deki özet · aday</span>
                    <p className="text-[13px] leading-snug">{vikiSonuc.ozet}</p>
                    <a href={vikiSonuc.adres} target="_blank" rel="noopener noreferrer" className="block mt-1 text-[11.5px] underline break-all">Kaynak: {decodeURI(vikiSonuc.adres).replace(/^https?:\/\//, '')}</a>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <button type="button" disabled={vikiEklendi} onClick={() => { const o = vikiSonuc.ozet; setGiris(g => (g.trim() ? `${g.trim()}\n\n${o}` : o)); setKaynakUrl(vikiSonuc.adres); setVikiEklendi(true); }}
                        className="min-h-11 px-3 rounded text-[12.5px] font-semibold bg-[#0E1C4F] text-white dark:bg-[#F26B6F] disabled:opacity-50">{vikiEklendi ? 'Metne eklendi' : 'Metne ekle'}</button>
                      <button type="button" onClick={() => setKaynakUrl(vikiSonuc.adres)}
                        className="min-h-11 px-3 rounded text-[12.5px] font-semibold border border-[#0E1C4F] dark:border-[#ECECEA]">Yalnız bağlantıyı al</button>
                      <button type="button" onClick={() => { setVikiSonuc(null); setVikiEklendi(false); }}
                        className="min-h-11 px-3 rounded text-[12.5px] font-semibold border border-[#0E1C4F] dark:border-[#ECECEA]">Vazgeç</button>
                    </div>
                    <span className="block mt-2 text-[11px] text-gri dark:text-bej/85">{vikiEklendi ? 'Özet Metin sekmesine kondu, bağlantı aşağıya yazıldı. "Kaydet"e basmadan vikiye girmez.' : 'Hiçbir şey kendiliğinden yazılmaz. "Metne ekle" özeti Metin sekmesine koyar; sen "Kaydet"e basmadan vikiye girmez.'}</span>
                  </>
                )}
              </div>
            )}
          <label className="block mt-2">
            <span className="block text-[11px] text-gri dark:text-bej/85 mb-0.5">Kaynağın adı</span>
            <input value={kaynakAdi} onChange={e => setKaynakAdi(e.target.value)} placeholder="Vikipedi: Küçükkuyu, Ayvacık" className={girdi} />
          </label>
          <label className="block mt-2">
            <span className="block text-[11px] text-gri dark:text-bej/85 mb-0.5">Kaynak bağlantısı</span>
            <input value={kaynakUrl} onChange={e => setKaynakUrl(e.target.value)} placeholder="https://tr.wikipedia.org/wiki/…" inputMode="url" className={girdi} />
            {kaynakUrl.trim() && !/^https?:\/\//i.test(kaynakUrl.trim()) && <span className="block mt-0.5 text-[11px] text-[#C23B40] dark:text-kiremit">Bağlantı https:// ile başlamalı; yoksa işaret bağlantısız görünür.</span>}
          </label>
          </div>
        )}
      </div>

      {kurumTikiVar && (
        <label className="flex items-start gap-3 min-h-11 cursor-pointer">
          <input type="checkbox" checked={kurum} onChange={e => setKurum(e.target.checked)} className="mt-1 w-5 h-5 accent-[#0E1C4F] dark:accent-[#F26B6F] shrink-0" />
          <span>
            <span className="block text-[14px] font-semibold">Markalar'da kurum olarak göster</span>
            <span className="block text-[12px] text-gri dark:text-bej/85">Tiklersen bu madde Markalar sayfasında kurgu içi kurumlar arasına gelir; madde vikide olduğu gibi kalır. Tiki kaldırınca oradan çıkar.</span>
          </span>
        </label>
      )}
        </div>
        )}
      </div>
      <div className="border-t border-bej/70 dark:border-[#3A3A3A] px-4 py-3 bg-[#FAF8F5] dark:bg-[#262626]">
        {ekHatali && <p className="mb-2 text-[11px] text-[#C23B40] dark:text-kiremit">Diğer bilgilerde adı eksik ya da ':' içeren satır var.</p>}
        {silOnay ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex-1 min-w-[200px] text-[12px] text-[#C23B40] dark:text-kiremit">Silinsin mi? Geri alınamaz; öbür maddelerdeki bağları da kalkar.</span>
            <button type="button" disabled={siliniyor} onClick={() => void sil()} className="text-[12px] font-mono px-3 py-1.5 rounded bg-kiremit text-white disabled:opacity-40">{siliniyor ? 'Siliniyor…' : 'Evet, sil'}</button>
            <button type="button" disabled={siliniyor} onClick={() => setSilOnay(false)} className="text-[12px] font-mono px-3 py-1.5 rounded border border-bej/70">Vazgeç</button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <div>
              {onSil && (
                <button type="button" onClick={() => setSilOnay(true)} className="inline-flex items-center gap-1 text-[12px] font-mono px-2 py-1.5 text-gri dark:text-bej/85 hover:text-kiremit">
                  <Trash2 size={13} /> Maddeyi sil
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={onKapat} className="text-[12px] font-mono px-3 py-1.5 rounded border border-bej/70">Vazgeç</button>
              <button type="button" disabled={yaziliyor || ekHatali} onClick={() => void kaydet()} className="inline-flex items-center gap-1 text-[12px] font-mono px-3 py-1.5 rounded bg-lacivert text-krem dark:bg-[#525252] disabled:opacity-40">
                <Save size={13} /> {yaziliyor ? 'Kaydediliyor…' : 'Kaydet'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MaddeDuzenleyici;
