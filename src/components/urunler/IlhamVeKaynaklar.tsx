import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRightLeft, BookOpen, Bot, ExternalLink, Send, Image as ImageIcon, Link2, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import type { Item } from '../../types';
import { SayfaBasi } from '../kabuk/SayfaBasi';
import { KisaListe } from '../kabuk/KisaListe';
import { GorselImg } from '../GorselImg';
import { PinterestPanoOnizleme } from './PinterestPanoOnizleme';
import { gorselSil, gorselYaz } from '../../lib/gorselDeposu';
import { basvurulari } from '../../lib/gorselBasvuru';
import { compressImageBase64, compressPngKeepAlpha, dosyayiOku } from '../../lib/imageCompressor';
import { ayrilmayaIzinVar, useKaydedilmemis } from '../../lib/kaydedilmemis';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { istekEkle } from '../../lib/kemalIstekleri';
import { ilhamDosyasi, ilhamiGonder } from '../../lib/ilhamAjansa';
import {
  BAG_GRUBU_ADI, ILHAM_TURU_ADI, alanAdi, bagGrubu, bagHedefleri, baglantiDuzelt, etiketleriAyir,
  ilhamBasligi, ilhamBilgisi, ilhamlar as ilhamlariAl, pinterestMi, tamamlatmaIstegi,
  type BagGrubu, type IlhamTuru
} from '../../lib/ilhamlar';
import {
  BOLUMLER, BOLUM_ADI, BOLUMSUZ, bolumeTasi, bolumlereAyir, ilhamBolumu,
  type BolumAnahtari, type IlhamBolumu
} from '../../lib/ilhamBolumleri';
import { DUGME_BOS, DUGME_LAC, ETIKET, IKINCIL, KART, YAZI } from '../anasayfa/stil';

/**
 * Ürünler → İlham ve kaynaklar (3 Kasım, Kemal: "kaynaklarımı ve
 * ilhamlarımı madde madde, marka, ürün gibi köprüleyebileceğim ekran").
 * Bağlantı yapıştır, görsel yükle ya da not yaz; türü (ilham / kaynak),
 * yönelimi (etiket) seç; viki maddesine, markaya, drop ve ürüne bağla.
 * Bağlama Galeri'deki "Bir kayda bağla" kalıbıyla (kayıt seç listesi) yapılır,
 * ama görsel hedefe kopyalanmaz: bağ yalnız ilham kaydında durur.
 *
 * Kayıt yalnız "Kaydet"e basınca yazılır. Görsel de o an görsel deposuna
 * (`users/{uid}/gorseller`) girer; kayıtta `gorsel:<id>` kalır.
 * "Ajana ilham tamamlat" Merch Konseptçisi'ne istek gönderir (ajansın
 * deposuna); kayda hiçbir şey yazmaz, sonuç Onay bekleyenler'e düşer.
 *
 * İlham ansiklopedisi (2 Aralık, Kemal; KKM gezisi 23. not): kayıtlar altı
 * bölümde (`lib/ilhamBolumleri.ts`); üstte içindekiler sekmeleri. Bölüm
 * etiketten okunur; kartta "Bölüme taşı" yalnız Kemal "Taşı"ya basınca kayda
 * tek alan (`metadata.ilhamBolumu`) yazar. Görseller yalnız referanstır:
 * her görselde "Referans · kopyalanmaz" rozeti.
 */

// Galeri ile aynı sınır: görsel başına en çok 350 KB
const AZAMI_BAYT = 350_000;
const kabaBoyut = (d: string) => { const i = d.indexOf(','); return i < 0 ? d.length : Math.floor((d.length - i - 1) * 0.75); };

const GIRDI = `w-full text-[13px] bg-[#FAF8F5] dark:bg-[#262626] ${YAZI} border border-[#CFC5B4] dark:border-[#3A3A3A] rounded-lg px-2.5 py-2 focus:outline-hidden focus:border-[#F26B6F]`;
const CIP = (secili: boolean) => `min-h-9 lg:min-h-0 px-2.5 py-1 text-[11px] rounded-full border cursor-pointer transition-colors ${secili
  ? 'border-[#F26B6F] text-[#F26B6F]'
  : 'border-[#CFC5B4] dark:border-[#3A3A3A] text-[#6A5E4C] dark:text-[#B8B6B2] hover:border-[#F26B6F]'}`;

const PinterestRozeti: React.FC = () => (
  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-semibold bg-[#F26B6F] text-white">Pinterest</span>
);

/** Her referans görselin üstünde: başkasının işi, kopyalanmaz */
const ReferansRozeti: React.FC = () => (
  <span className="absolute bottom-1.5 left-1.5 inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-semibold whitespace-nowrap bg-[#0E1C4F]/85 dark:bg-[#1C1C1C]/85 text-[#F3EFE8] pointer-events-none">
    Referans · kopyalanmaz
  </span>
);

interface Taslak {
  baglanti: string;
  not: string;
  tur: IlhamTuru;
  etiketler: string;
  /** Kayıttaki görsel (başvuru) ya da yeni seçilen (data:) */
  gorsel: string;
  baglar: string[];
}

/** "Pinterest'e bak" isteğinin metni (Kemal, 4 Kasım) */
const PINTEREST_ISTEGI = "Pinterest'e bak: 6 panoya bak; yeni pinler, hangi pin hangi bölüme uyar, ortak çizgi — kısa not.";

const BOS: Taslak = { baglanti: '', not: '', tur: 'ilham', etiketler: '', gorsel: '', baglar: [] };

function taslakYap(i: Item): Taslak {
  const b = ilhamBilgisi(i);
  return { baglanti: b.baglanti, not: i.notes || '', tur: b.tur, etiketler: (i.tags || []).join(', '), gorsel: i.images?.[0] || '', baglar: b.baglar };
}

const ayni = (a: Taslak, b: Taslak) => a.baglanti === b.baglanti && a.not === b.not && a.tur === b.tur
  && a.etiketler === b.etiketler && a.gorsel === b.gorsel && a.baglar.join('|') === b.baglar.join('|');

/** Ekle ve ayrıntı ekranının ortak formu */
const IlhamFormu: React.FC<{
  ilk: Taslak;
  items: Item[];
  hedefler: Item[];
  kaydediliyor: boolean;
  onKaydet: (t: Taslak) => void;
  onVazgec: () => void;
  onMaddeAc?: (id: string) => void;
  ekDugmeler?: React.ReactNode;
}> = ({ ilk, items, hedefler, kaydediliyor, onKaydet, onVazgec, onMaddeAc, ekDugmeler }) => {
  const [t, setT] = useState<Taslak>(ilk);
  const [gorselNotu, setGorselNotu] = useState<string | null>(null);
  const [okunuyor, setOkunuyor] = useState(false);
  const girdi = useRef<HTMLInputElement | null>(null);
  const degisti = !ayni(t, ilk);
  useKaydedilmemis(degisti);

  const gruplu = useMemo(() => {
    const g: Record<BagGrubu, Item[]> = { marka: [], urun: [], madde: [] };
    for (const h of hedefler) { const k = bagGrubu(h.type); if (k && !t.baglar.includes(h.id)) g[k].push(h); }
    return g;
  }, [hedefler, t.baglar]);

  const gorselSec = async (dosya: File | undefined) => {
    if (!dosya) return;
    setGorselNotu(null);
    if (!dosya.type.startsWith('image/')) { setGorselNotu(`${dosya.name}: görsel değil`); return; }
    setOkunuyor(true);
    try {
      const ham = await dosyayiOku(dosya);
      let kucuk = dosya.type === 'image/png' ? await compressPngKeepAlpha(ham) : await compressImageBase64(ham);
      if (kabaBoyut(kucuk) > AZAMI_BAYT) kucuk = await compressImageBase64(ham, 900, 900, 0.7);
      if (kabaBoyut(kucuk) > AZAMI_BAYT) { setGorselNotu(`${dosya.name}: çok büyük, alınmadı`); return; }
      setT(s => ({ ...s, gorsel: kucuk }));
    } catch (e) {
      setGorselNotu(`Görsel okunamadı: ${e instanceof Error ? e.message : 'bilinmeyen'}`);
    } finally {
      setOkunuyor(false);
      if (girdi.current) girdi.current.value = '';
    }
  };

  const adres = baglantiDuzelt(t.baglanti);
  const bos = !t.not.trim() && !adres && !t.gorsel;

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
        {/* Görsel */}
        <div className="space-y-1.5">
          <div className="relative w-full aspect-square rounded-xl overflow-hidden border border-[#CFC5B4] dark:border-[#3A3A3A] bg-[#F3EFE8] flex items-center justify-center">
            {t.gorsel
              ? <GorselImg src={t.gorsel} alt="" className="w-full h-full object-contain" />
              : <ImageIcon className="w-6 h-6 text-[#CFC5B4]" />}
            {t.gorsel && <ReferansRozeti />}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => girdi.current?.click()} disabled={okunuyor} className={DUGME_BOS}>
              <Upload className="w-3.5 h-3.5" /> {okunuyor ? 'Okunuyor…' : t.gorsel ? 'Değiştir' : 'Görsel yükle'}
            </button>
            {t.gorsel && (
              <button type="button" onClick={() => setT(s => ({ ...s, gorsel: '' }))} className={DUGME_BOS} aria-label="Görseli kaldır">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <input ref={girdi} type="file" accept="image/*" className="hidden" onChange={e => void gorselSec(e.target.files?.[0])} />
          {gorselNotu && <p className="text-[11px] text-[#F26B6F]">{gorselNotu}</p>}
        </div>

        <div className="space-y-2.5">
          <label className="block">
            <span className={ETIKET}>Bağlantı</span>
            <input value={t.baglanti} onChange={e => setT(s => ({ ...s, baglanti: e.target.value }))}
              placeholder="Bağlantıyı yapıştır (isteğe bağlı)" inputMode="url" className={`${GIRDI} mt-1`} />
            {adres && (
              <span className={`mt-1 flex items-center gap-1.5 text-[11px] ${IKINCIL}`}>
                {pinterestMi(adres) && <PinterestRozeti />}
                <a href={adres} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-[#F26B6F]">
                  {alanAdi(adres)} <ExternalLink className="w-3 h-3" />
                </a>
              </span>
            )}
          </label>
          <label className="block">
            <span className={ETIKET}>Kısa not</span>
            <textarea rows={3} value={t.not} onChange={e => setT(s => ({ ...s, not: e.target.value }))}
              placeholder="Neyi sevdin, nerede kullanırsın? İlk satır kartın başlığı olur." className={`${GIRDI} mt-1`} />
          </label>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={ETIKET}>Tür</span>
            {(Object.keys(ILHAM_TURU_ADI) as IlhamTuru[]).map(k => (
              <button key={k} type="button" onClick={() => setT(s => ({ ...s, tur: k }))} className={CIP(t.tur === k)}>{ILHAM_TURU_ADI[k]}</button>
            ))}
          </div>
          <label className="block">
            <span className={ETIKET}>Etiket / yönelim</span>
            <input value={t.etiketler} onChange={e => setT(s => ({ ...s, etiketler: e.target.value }))}
              placeholder="Virgülle ayır: Basics, Varsity & Preppy, Lokal" className={`${GIRDI} mt-1`} />
          </label>
        </div>
      </div>

      {/* Pinterest panosuysa panodaki pinler (yalnız okuma) */}
      {adres && pinterestMi(adres) && <PinterestPanoOnizleme adres={adres} />}

      {/* Bağlar: Galeri'deki "Bir kayda bağla" kalıbı */}
      <div className="space-y-1.5">
        <span className={ETIKET}>Bağlar · viki maddesi, marka, drop ve ürün</span>
        {t.baglar.length > 0 && (
          <KisaListe className="flex flex-wrap gap-1.5" dugmeClassName="mt-1">
            {t.baglar.map(id => {
              const k = items.find(i => i.id === id);
              return (
                <li key={id} className="inline-flex items-center gap-1 pl-2.5 pr-1 py-0.5 rounded-full border border-[#CFC5B4] dark:border-[#3A3A3A] text-[12px]">
                  {k && onMaddeAc
                    ? <button type="button" onClick={() => onMaddeAc(id)} className={`${YAZI} hover:text-[#F26B6F] cursor-pointer`}>{k.title}</button>
                    : <span className={k ? YAZI : IKINCIL}>{k ? k.title : 'silinmiş kayıt'}</span>}
                  {k && <span className={`text-[9px] ${IKINCIL}`}>{BAG_GRUBU_ADI[bagGrubu(k.type) || 'madde']}</span>}
                  <button type="button" onClick={() => setT(s => ({ ...s, baglar: s.baglar.filter(x => x !== id) }))}
                    aria-label="Bağı kaldır" className={`p-1 rounded-full ${IKINCIL} hover:text-[#F26B6F] cursor-pointer`}>
                    <X className="w-3 h-3" />
                  </button>
                </li>
              );
            })}
          </KisaListe>
        )}
        <select value="" onChange={e => { const v = e.target.value; if (v) setT(s => ({ ...s, baglar: [...s.baglar, v] })); }}
          aria-label="Bir kayda bağla" className={`${GIRDI} sm:max-w-sm`}>
          <option value="">Bağla: kayıt seç…</option>
          {(Object.keys(BAG_GRUBU_ADI) as BagGrubu[]).map(g => gruplu[g].length > 0 && (
            <optgroup key={g} label={BAG_GRUBU_ADI[g]}>
              {gruplu[g].map(h => <option key={h.id} value={h.id}>{h.title}{h.archived ? ' (arşiv)' : ''}</option>)}
            </optgroup>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        {ekDugmeler}
        <button type="button" onClick={onVazgec} className={`${DUGME_BOS} ml-auto`}>Vazgeç</button>
        <button type="button" disabled={kaydediliyor || okunuyor || bos || !degisti} onClick={() => onKaydet({ ...t, baglanti: adres })} className={DUGME_LAC}>
          <Save className="w-3.5 h-3.5" /> {kaydediliyor ? 'Kaydediliyor…' : 'Kaydet'}
        </button>
      </div>
      {bos && <p className={`text-[11px] ${IKINCIL}`}>Kaydetmek için bağlantı, görsel ya da not gerekir.</p>}
    </div>
  );
};

/** Ansiklopedideki kompakt kart: görsel, kaynak, kısa not, etiketler, "Bölüme taşı" */
const IlhamKarti: React.FC<{
  k: Item;
  items: Item[];
  kilitli: boolean;
  onAc: () => void;
  onTasi: (bolum: IlhamBolumu) => void;
}> = ({ k, items, kilitli, onAc, onTasi }) => {
  const b = ilhamBilgisi(k);
  const simdiki = ilhamBolumu(k);
  const [hedef, setHedef] = useState<IlhamBolumu | ''>('');
  const bagSayisi = b.baglar.filter(id => items.some(i => i.id === id)).length;
  // Başlık notun ilk satırı; kartta notun geri kalanı kısa not olarak görünür
  const not = (k.notes || '').trim().split('\n').slice(1).join(' ').trim();
  const etiketler = k.tags || [];
  return (
    <div className={`${KART} overflow-hidden flex sm:flex-col hover:border-[#F26B6F] transition-colors`}>
      <button type="button" onClick={onAc} aria-label={`${k.title}: aç`}
        className="relative w-32 sm:w-full shrink-0 self-stretch sm:h-[110px] min-h-[96px] bg-[#F3EFE8] flex items-center justify-center cursor-pointer">
        {k.images?.[0]
          ? <GorselImg src={k.images[0]} alt={k.title} loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
          : <span className="px-2 text-center text-[11px] text-[#6A5E4C]">{b.baglanti ? alanAdi(b.baglanti) : 'Not'}</span>}
        {b.baglanti && pinterestMi(b.baglanti) && <span className="absolute top-1.5 left-1.5"><PinterestRozeti /></span>}
        {k.images?.[0] && <ReferansRozeti />}
      </button>
      <div className="flex-1 min-w-0 px-3 py-2 sm:border-t border-l sm:border-l-0 border-[#CFC5B4]/60 dark:border-[#3A3A3A] space-y-1">
        <button type="button" onClick={onAc} className={`block w-full text-left text-[12px] font-semibold truncate cursor-pointer hover:text-[#F26B6F] ${YAZI}`}>{k.title}</button>
        <p className={`text-[10px] truncate ${IKINCIL}`}>
          {ILHAM_TURU_ADI[b.tur]}
          {b.baglanti && <>{' · '}<a href={b.baglanti} target="_blank" rel="noopener noreferrer" className="hover:text-[#F26B6F]">{alanAdi(b.baglanti)} <ExternalLink className="inline w-2.5 h-2.5" /></a></>}
          {bagSayisi ? ` · ${bagSayisi} bağ` : ''}
        </p>
        {not && <p className={`text-[11px] leading-snug line-clamp-2 ${YAZI}`}>{not}</p>}
        {etiketler.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {etiketler.slice(0, 4).map(e => (
              <span key={e} className={`px-1.5 py-px rounded-full border border-[#CFC5B4] dark:border-[#3A3A3A] text-[9px] ${IKINCIL}`}>{e}</span>
            ))}
            {etiketler.length > 4 && <span className={`text-[9px] ${IKINCIL}`}>+{etiketler.length - 4}</span>}
          </div>
        )}
        <div className="flex items-center gap-1 pt-0.5">
          <select value={hedef} onChange={e => setHedef(e.target.value as IlhamBolumu | '')} aria-label={`${k.title}: bölüme taşı`}
            className={`flex-1 min-w-0 min-h-9 lg:min-h-0 px-1.5 py-0.5 rounded-md text-[10px] bg-[#FAF8F5] dark:bg-[#262626] ${IKINCIL} border border-[#CFC5B4] dark:border-[#3A3A3A]`}>
            <option value="">Bölüme taşı…</option>
            {BOLUMLER.filter(x => x.anahtar !== simdiki).map(x => <option key={x.anahtar} value={x.anahtar}>{x.ad}</option>)}
          </select>
          <button type="button" disabled={!hedef || kilitli} onClick={() => { if (hedef) { onTasi(hedef); setHedef(''); } }}
            title="Seçili bölüme taşı (kayda yalnız bölüm yazılır)"
            className={`min-h-9 lg:min-h-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border border-[#CFC5B4] dark:border-[#3A3A3A] ${YAZI} hover:border-[#F26B6F] disabled:opacity-40 cursor-pointer`}>
            <ArrowRightLeft className="w-3 h-3" /> Taşı
          </button>
        </div>
      </div>
    </div>
  );
};

export interface IlhamVeKaynaklarProps {
  items: Item[];
  onAddItem: (item: Omit<Item, 'id' | 'createdAt' | 'updatedAt' | 'userId'>) => Promise<void>;
  onUpdateItem: (item: Item) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
  /** Bağlı kaydı açar (marka, madde, drop, ürün) */
  onMaddeAc?: (id: string) => void;
  /** Aramadan seçilen ilham */
  acilacak?: string | null;
  onAcildi?: () => void;
}

export default function IlhamVeKaynaklar({ items, onAddItem, onUpdateItem, onDeleteItem, onMaddeAc, acilacak, onAcildi }: IlhamVeKaynaklarProps) {
  const [ekleAcik, setEkleAcik] = useState(false);
  const [seciliId, setSeciliId] = useState<string | null>(null);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [rapor, setRapor] = useState<string | null>(null);
  const [turSuzgeci, setTurSuzgeci] = useState<IlhamTuru | 'hepsi'>('hepsi');
  const [etiketSuzgeci, setEtiketSuzgeci] = useState<string | null>(null);
  const [markaSuzgeci, setMarkaSuzgeci] = useState('');
  const [bolumSekmesi, setBolumSekmesi] = useState<BolumAnahtari | 'hepsi'>('hepsi');
  // Hangi istek gidiyor; ikisi aynı dosyaya yazdığı için biri sürerken ikisi de kilitli
  const [istekGidiyor, setIstekGidiyor] = useState<'' | 'tamamlat' | 'pinterest' | 'ilham'>('');
  const istekKilidi = useRef(false);
  const [istekMesaji, setIstekMesaji] = useState<string | null>(null);

  const hepsi = useMemo(() => ilhamlariAl(items), [items]);
  const hedefler = useMemo(() => bagHedefleri(items), [items]);
  const secili = seciliId ? hepsi.find(i => i.id === seciliId) ?? null : null;
  useEffect(() => {
    if (!acilacak || !hepsi.some(i => i.id === acilacak)) return;
    setSeciliId(acilacak);
    onAcildi?.();
  }, [acilacak]); // eslint-disable-line react-hooks/exhaustive-deps

  const etiketler = useMemo(() => {
    const say = new Map<string, number>();
    for (const i of hepsi) for (const e of i.tags || []) say.set(e, (say.get(e) || 0) + 1);
    return [...say.entries()].sort((a, b) => a[0].localeCompare(b[0], 'tr'));
  }, [hepsi]);

  /** Süzgeçte yalnız ilhamı olan markalar */
  const bagliMarkalar = useMemo(() => {
    const idler = new Set(hepsi.flatMap(i => ilhamBilgisi(i).baglar));
    return items.filter(i => idler.has(i.id) && bagGrubu(i.type) === 'marka').sort((a, b) => a.title.localeCompare(b.title, 'tr'));
  }, [hepsi, items]);

  const suzulmus = useMemo(() => hepsi.filter(i => {
    const b = ilhamBilgisi(i);
    if (turSuzgeci !== 'hepsi' && b.tur !== turSuzgeci) return false;
    if (etiketSuzgeci && !(i.tags || []).includes(etiketSuzgeci)) return false;
    if (markaSuzgeci && !b.baglar.includes(markaSuzgeci)) return false;
    return true;
  }), [hepsi, turSuzgeci, etiketSuzgeci, markaSuzgeci]);

  const bolumlu = useMemo(() => bolumlereAyir(suzulmus), [suzulmus]);
  const gorunenBolumler: BolumAnahtari[] = bolumSekmesi === 'hepsi'
    ? [...BOLUMLER.map(b => b.anahtar), ...(bolumlu.bolumsuz.length ? [BOLUMSUZ] : [])]
    : [bolumSekmesi];

  /** "Bölüme taşı" (Kemal "Taşı"ya basınca): kayda yalnız `metadata.ilhamBolumu` yazılır */
  const bolumeTasiKaydet = async (k: Item, bolum: IlhamBolumu) => {
    const yeni = bolumeTasi(k, bolum);
    if (!yeni) return;
    setKaydediliyor(true);
    setRapor(null);
    try {
      await onUpdateItem(yeni);
      setRapor(`"${k.title}" → ${BOLUM_ADI[bolum]}.`);
    } catch (e) {
      setRapor(`Taşınamadı: ${e instanceof Error ? e.message : 'bilinmeyen'}`);
    } finally { setKaydediliyor(false); }
  };

  /** Yeni seçilen görsel (data:) depoya yazılır; olmazsa Galeri gibi kaydın içine konur */
  const gorseliYaz = async (gorsel: string): Promise<{ deger: string; yeniRef: string | null }> => {
    if (!gorsel.startsWith('data:')) return { deger: gorsel, yeniRef: null };
    try {
      const ref = await gorselYaz(gorsel);
      return { deger: ref, yeniRef: ref };
    } catch (e) {
      console.warn('Görsel belgesi yazılamadı, görsel kaydın içine konuyor:', e);
      return { deger: gorsel, yeniRef: null };
    }
  };

  /** Artık hiçbir kaydın kullanmadığı eski görsel belgesi silinir */
  const eskiGorseliSil = async (eski: string | undefined, haric: string) => {
    if (!eski) return;
    const baskalari = new Set(items.filter(i => i.id !== haric).flatMap(i => basvurulari(i.images)));
    const sil = basvurulari([eski]).filter(r => !baskalari.has(r));
    if (sil.length) { try { await gorselSil(sil); } catch (e) { console.warn('Eski görsel belgesi silinemedi:', e); } }
  };

  const kayitAlanlari = (t: Taslak, gorsel: string) => {
    const etiket = etiketleriAyir(t.etiketler);
    return {
      title: ilhamBasligi(t.not, t.baglanti, gorsel ? 'Görsel' : 'İlham'),
      notes: t.not.trim(),
      tags: etiket,
      images: gorsel ? [gorsel] : [],
      metadata: { ilhamTuru: t.tur, baglar: t.baglar, ...(t.baglanti ? { baglanti: t.baglanti } : {}) }
    };
  };

  const yeniKaydet = async (t: Taslak) => {
    setKaydediliyor(true);
    setRapor(null);
    let yeniRef: string | null = null;
    try {
      const g = await gorseliYaz(t.gorsel);
      yeniRef = g.yeniRef;
      await onAddItem({
        area: 'ilham', type: 'ilham_madde', status: 'Fikir', priority: 'orta', links: [],
        isProposal: false, archived: false, ...kayitAlanlari(t, g.deger)
      });
      setEkleAcik(false);
      setRapor('Kaydedildi.');
    } catch (e) {
      if (yeniRef) void gorselSil([yeniRef]).catch(() => {});
      setRapor(`Kaydedilemedi: ${e instanceof Error ? e.message : 'bilinmeyen'}`);
    } finally { setKaydediliyor(false); }
  };

  const duzenleKaydet = async (k: Item, t: Taslak) => {
    setKaydediliyor(true);
    setRapor(null);
    let yeniRef: string | null = null;
    try {
      const g = await gorseliYaz(t.gorsel);
      yeniRef = g.yeniRef;
      const eski = k.images?.[0];
      // metadata baştan yazılır: boşaltılan bağlantı alanı kayıttan çıksın
      const { baglanti: _b, ilhamTuru: _t, baglar: _g, ...kalan } = (k.metadata || {}) as Record<string, unknown>;
      const alanlar = kayitAlanlari(t, g.deger);
      await onUpdateItem({ ...k, ...alanlar, metadata: { ...kalan, ...alanlar.metadata }, updatedAt: Date.now() });
      if (eski && eski !== g.deger) await eskiGorseliSil(eski, k.id);
      setSeciliId(null);
      setRapor('Kaydedildi.');
    } catch (e) {
      if (yeniRef) void gorselSil([yeniRef]).catch(() => {});
      setRapor(`Kaydedilemedi: ${e instanceof Error ? e.message : 'bilinmeyen'}`);
    } finally { setKaydediliyor(false); }
  };

  const sil = async (k: Item) => {
    if (!window.confirm(`"${k.title}" silinsin mi? Görseli de silinir.`)) return;
    setKaydediliyor(true);
    try {
      // Görsel belgesini App siler (Galeri kaydındaki gibi)
      await onDeleteItem(k.id);
      setSeciliId(null);
      setRapor('Silindi.');
    } catch (e) {
      setRapor(`Silinemedi: ${e instanceof Error ? e.message : 'bilinmeyen'}`);
    } finally { setKaydediliyor(false); }
  };

  /** Kaydedilmemiş değişiklik varsa sorup kapatır */
  const ayrintiyiKapat = () => { if (ayrilmayaIzinVar()) setSeciliId(null); };
  const ekleyiKapat = () => { if (ayrilmayaIzinVar()) setEkleAcik(false); };

  const anahtar = anahtariOku();
  const tamamlat = async () => {
    if (!anahtar || istekKilidi.current) return;
    istekKilidi.current = true;
    setIstekGidiyor('tamamlat');
    setIstekMesaji(null);
    try {
      const metin = tamamlatmaIstegi(etiketSuzgeci ? [etiketSuzgeci] : [], suzulmus);
      await istekEkle(anahtar, { tur: 'istek', metin, ekran: 'ilham', ajan: 'merch-konseptcisi' });
      setIstekMesaji(`Gönderildi${etiketSuzgeci ? ` (${etiketSuzgeci})` : ''}. Merch Konseptçisi bağlantılı adaylar hazırlar; sonuç Onay bekleyenler'e düşer, buraya sen eklersin.`);
    } catch (e) {
      setIstekMesaji(`Gönderilemedi: ${e instanceof Error ? e.message : String(e)}. Tekrar dene.`);
    } finally { istekKilidi.current = false; setIstekGidiyor(''); }
  };

  /** "Pinterest'e bak" (4 Kasım, Kemal): Kems'e istek; ajan seçilmez, Kems dağıtır. Kayda yazmaz. */
  const pinterestBak = async () => {
    if (!anahtar || istekKilidi.current) return;
    istekKilidi.current = true;
    setIstekGidiyor('pinterest');
    setIstekMesaji(null);
    try {
      await istekEkle(anahtar, { tur: 'istek', metin: PINTEREST_ISTEGI, ekran: 'ilham' });
      setIstekMesaji("Ajansa gitti. Kems panolara baktırır; kısa not Onay bekleyenler'e düşer.");
    } catch (e) {
      setIstekMesaji(`Gönderilemedi: ${e instanceof Error ? e.message : String(e)}. Tekrar dene.`);
    } finally { istekKilidi.current = false; setIstekGidiyor(''); }
  };

  /** "İlhamı ajansa gönder" (4 Kasım, Kemal): liste `kkm/ilham.json`'a; görsel gitmez, kayda yazmaz */
  const ilhamiYolla = async () => {
    if (!anahtar || istekKilidi.current) return;
    istekKilidi.current = true;
    setIstekGidiyor('ilham');
    setIstekMesaji(null);
    try {
      const dosya = ilhamDosyasi(items);
      await ilhamiGonder(anahtar, dosya);
      setIstekMesaji(`Ajansa gitti: ${dosya.sayilar.kayit} kayıt (görseller gitmez, yalnız bağlantı ve not).`);
    } catch (e) {
      setIstekMesaji(`Gönderilemedi: ${e instanceof Error ? e.message : String(e)}. Tekrar dene.`);
    } finally { istekKilidi.current = false; setIstekGidiyor(''); }
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <SayfaBasi baslik="İlham ve kaynaklar">
        <button type="button" onClick={() => void ilhamiYolla()} disabled={!anahtar || !!istekGidiyor || !hepsi.length} className={DUGME_BOS}
          title={anahtar ? 'İlham ve kaynak listesini ajansa gönder (bağlantı, etiket, not; görsel gitmez)' : "GitHub anahtarı yok: Ajanlar ve otomasyonlar → Ajans bağlantısı'nda girilir"}>
          <Send className="w-3.5 h-3.5" /> {istekGidiyor === 'ilham' ? 'Gönderiliyor…' : 'İlhamı ajansa gönder'}
        </button>
        <button type="button" onClick={() => void pinterestBak()} disabled={!anahtar || !!istekGidiyor} className={DUGME_BOS}
          title={anahtar ? "Kems'e iste: panolardaki yeni pinlere baksın, kısa not getirsin" : "GitHub anahtarı yok: Ajanlar ve otomasyonlar → Ajans bağlantısı'nda girilir"}>
          <Bot className="w-3.5 h-3.5" /> {istekGidiyor === 'pinterest' ? 'Gönderiliyor…' : "Pinterest'e bak"}
        </button>
        <button type="button" onClick={() => void tamamlat()} disabled={!anahtar || !!istekGidiyor} className={DUGME_BOS}
          title={anahtar ? 'Seçili yönelim için eksik ilhamları ajana tamamlat' : "GitHub anahtarı yok: Ajanlar ve otomasyonlar → Ajans bağlantısı'nda girilir"}>
          <Bot className="w-3.5 h-3.5" /> {istekGidiyor === 'tamamlat' ? 'Gönderiliyor…' : 'Ajana ilham tamamlat'}
        </button>
        {!ekleAcik && (
          <button type="button" onClick={() => { setEkleAcik(true); setRapor(null); }} className={DUGME_LAC}>
            <Plus className="w-3.5 h-3.5" /> Ekle
          </button>
        )}
      </SayfaBasi>

      {/* İlham ansiklopedisi: kural satırı ve ajanlar için kutu (2 Aralık, Kemal) */}
      <div className="space-y-2">
        <p className={`flex items-start gap-2 text-[12px] ${YAZI}`}>
          <BookOpen className="w-4 h-4 mt-px shrink-0 text-[#F26B6F]" />
          Buradaki görseller yalnız ilham içindir; kopyalanmaz, başka depoya ya da yayına girmez.
        </p>
        <details className={`${KART} px-3 py-2 group`}>
          <summary className={`cursor-pointer text-[12px] font-semibold ${YAZI}`}>Ajanlar için</summary>
          <ul className={`mt-1.5 space-y-1 text-[12px] list-disc pl-4 ${IKINCIL}`}>
            <li>Ajanlar ilhamla ilgili bir işe başlamadan önce bu sayfayı, işin bölümünden başlayarak okur.</li>
            <li>Buradaki işler başkalarınındır: kopyalanmaz; marka adı, logo ve yazı alınmaz. Yalnız yön ve his alınır, kaynağı yazılır.</li>
            <li>Liste ajansa "İlhamı ajansa gönder" ile gider; görseller gitmez.</li>
          </ul>
        </details>
      </div>

      {istekMesaji && <p className={`px-3 py-2 rounded-lg bg-[#F3EFE8] dark:bg-[#2F2F2F] text-[12px] ${YAZI}`}>{istekMesaji}</p>}
      {!anahtar && <p className={`text-[11px] ${IKINCIL}`}>"İlhamı ajansa gönder", "Pinterest'e bak" ve "Ajana ilham tamamlat" için bu tarayıcıda GitHub anahtarı gerekir (Ajanlar ve otomasyonlar → Ajans bağlantısı).</p>}

      {ekleAcik && (
        <section className={`${KART} p-4 space-y-2`}>
          <p className={`text-[13px] font-semibold ${YAZI}`}>Yeni ilham ya da kaynak</p>
          <p className={`text-[11px] ${IKINCIL}`}>Bağlantı yapıştır, görsel yükle ya da yalnız not yaz. Pinterest panosu gerekmez.</p>
          <IlhamFormu ilk={BOS} items={items} hedefler={hedefler} kaydediliyor={kaydediliyor}
            onKaydet={t => void yeniKaydet(t)} onVazgec={ekleyiKapat} />
        </section>
      )}

      {rapor && <p className={`px-3 py-2 rounded-lg bg-[#F3EFE8] dark:bg-[#2F2F2F] text-[12px] ${YAZI}`}>{rapor}</p>}

      {/* Süzgeç */}
      {hepsi.length > 0 && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button type="button" onClick={() => setTurSuzgeci('hepsi')} className={CIP(turSuzgeci === 'hepsi')}>Hepsi ({hepsi.length})</button>
            {(Object.keys(ILHAM_TURU_ADI) as IlhamTuru[]).map(k => {
              const n = hepsi.filter(i => ilhamBilgisi(i).tur === k).length;
              return n ? <button key={k} type="button" onClick={() => setTurSuzgeci(k)} className={CIP(turSuzgeci === k)}>{ILHAM_TURU_ADI[k]} ({n})</button> : null;
            })}
            {bagliMarkalar.length > 0 && (
              <select value={markaSuzgeci} onChange={e => setMarkaSuzgeci(e.target.value)} aria-label="Bağlı marka"
                className={`min-h-9 lg:min-h-0 ml-auto px-2 py-1 rounded-lg text-[12px] bg-[#FAF8F5] dark:bg-[#262626] ${YAZI} border border-[#CFC5B4] dark:border-[#3A3A3A]`}>
                <option value="">Bütün markalar</option>
                {bagliMarkalar.map(m => <option key={m.id} value={m.id}>{m.title}</option>)}
              </select>
            )}
          </div>
          {etiketler.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={ETIKET}>Yönelim</span>
              <KisaListe as="div" className="contents" sinir={12}>
                {etiketler.map(([e, n]) => (
                  <button key={e} type="button" onClick={() => setEtiketSuzgeci(s => (s === e ? null : e))} className={CIP(etiketSuzgeci === e)}>{e} ({n})</button>
                ))}
              </KisaListe>
            </div>
          )}
        </div>
      )}

      {/* İçindekiler: bölüm sekmeleri */}
      {hepsi.length > 0 && (
        <nav aria-label="İçindekiler" className="flex flex-wrap items-center gap-1.5">
          <span className={ETIKET}>İçindekiler</span>
          <button type="button" onClick={() => setBolumSekmesi('hepsi')} className={CIP(bolumSekmesi === 'hepsi')}>Hepsi ({suzulmus.length})</button>
          {BOLUMLER.map(b => (
            <button key={b.anahtar} type="button" onClick={() => setBolumSekmesi(b.anahtar)} className={CIP(bolumSekmesi === b.anahtar)}>
              {b.ad} ({bolumlu[b.anahtar].length})
            </button>
          ))}
          {bolumlu.bolumsuz.length > 0 && (
            <button type="button" onClick={() => setBolumSekmesi(BOLUMSUZ)} className={CIP(bolumSekmesi === BOLUMSUZ)}>
              {BOLUM_ADI.bolumsuz} ({bolumlu.bolumsuz.length})
            </button>
          )}
        </nav>
      )}

      {/* Bölümler */}
      {suzulmus.length === 0 ? (
        <div className={`${KART} flex items-center gap-2.5 px-4 py-6`}>
          <Link2 className="w-4 h-4 text-[#CFC5B4] shrink-0" />
          <p className={`text-[13px] ${IKINCIL}`}>
            {hepsi.length ? 'Bu süzgece uyan kayıt yok.' : 'Henüz ilham ya da kaynak yok. "Ekle" ile bağlantı, görsel ya da not kaydedebilirsin.'}
          </p>
        </div>
      ) : (
        <div className={bolumSekmesi === 'hepsi' ? 'grid gap-x-5 gap-y-4 lg:grid-cols-2 items-start' : 'space-y-4'}>
          {gorunenBolumler.map(bolum => {
            const liste = bolumlu[bolum];
            return (
              <section key={bolum} aria-label={BOLUM_ADI[bolum]} className="space-y-2">
                <h2 className={`flex items-baseline gap-2 text-[14px] font-semibold ${YAZI}`}>
                  {BOLUM_ADI[bolum]}
                  <span className={`text-[11px] font-normal ${IKINCIL}`}>{liste.length} kayıt</span>
                </h2>
                {liste.length === 0 ? (
                  <p className={`px-3 py-2 rounded-lg border border-dashed border-[#CFC5B4] dark:border-[#3A3A3A] text-[11px] ${IKINCIL}`}>Bu bölümde henüz kayıt yok.</p>
                ) : (
                  <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 ${bolumSekmesi === 'hepsi' ? 'xl:grid-cols-3' : 'lg:grid-cols-3 xl:grid-cols-5'}`}>
                    {liste.map(k => (
                      <IlhamKarti key={k.id} k={k} items={items} kilitli={kaydediliyor}
                        onAc={() => { setSeciliId(k.id); setRapor(null); }}
                        onTasi={bolum => void bolumeTasiKaydet(k, bolum)} />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Ayrıntı */}
      {secili && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-3 sm:p-4 bg-black/50 overflow-y-auto" onClick={ayrintiyiKapat}>
          <div className={`${KART} max-w-2xl w-full p-4 my-4 space-y-3`} onClick={e => e.stopPropagation()}>
            <div className="flex items-start gap-2">
              <div className="flex-1 min-w-0">
                <p className={`text-[14px] font-semibold truncate ${YAZI}`}>{secili.title}</p>
                <p className={`text-[11px] ${IKINCIL}`}>{ILHAM_TURU_ADI[ilhamBilgisi(secili).tur]} · Değiştir, bağla, sonra Kaydet</p>
              </div>
              <button type="button" onClick={ayrintiyiKapat} aria-label="Kapat" className={`p-1.5 rounded-lg cursor-pointer ${IKINCIL} hover:text-[#F26B6F]`}><X className="w-4 h-4" /></button>
            </div>
            <IlhamFormu key={secili.id} ilk={taslakYap(secili)} items={items} hedefler={hedefler} kaydediliyor={kaydediliyor}
              onKaydet={t => void duzenleKaydet(secili, t)} onVazgec={ayrintiyiKapat}
              onMaddeAc={onMaddeAc ? id => { if (!ayrilmayaIzinVar()) return; setSeciliId(null); onMaddeAc(id); } : undefined}
              ekDugmeler={
                <button type="button" onClick={() => void sil(secili)} disabled={kaydediliyor} className={DUGME_BOS}>
                  <Trash2 className="w-3.5 h-3.5" /> Sil
                </button>
              } />
          </div>
        </div>
      )}
    </div>
  );
}
