import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, ImagePlus, Save, X } from 'lucide-react';
import { useKaydedilmemis } from '../../lib/kaydedilmemis';
import type { Item } from '../../types';
import { compressImageBase64 } from '../../lib/imageCompressor';
import { depoAdi } from '../../lib/depoBelgesi';
import { DepoGorsel } from '../DepoGorsel';
import { yasayanGorseller } from '../../lib/silinenGorseller';
import { oyunKimliginiOku } from '../../lib/oyunKimligi';
import { IKINCIL, KART, YAZI } from '../anasayfa/stil';

/**
 * Oyunun tanıtım künyesi (Paket 5). Kemal (yapısal 1. set): oyun "bir künye
 * gibi kalsın — durum, ekran görüntüleri, açıklama ve özet". Özet, açıklama ve
 * görseller Kemal'in. Boş alan boş görünür.
 * Oyunun deposu (14 Ekim, Kemal: "canlı okusun"): yazılırsa Dosyalar'da
 * depodaki belge açılır (`lib/depoBelgesi.ts`); depoya hiçbir şey yazılmaz.
 *
 * 15 Aralık (Kemal: oyun sayfası 5 sekme, kopyalar kalkar): yazılar Dosyalar →
 * Künye ve tanıtım'da (`OyunVitrini`), görseller Görseller sekmesinde (`OyunGorselVitrini`).
 * Durum ve tasarım belgesi rozetleri kalktı (künyede ve Tasarım'da var); depodaki
 * kapak burada tekrar edilmez, Ekran görüntüleri'nde durur.
 */

const EN_FAZLA_GORSEL = 4;

type YeniKayit = Omit<Item, 'id' | 'createdAt' | 'updatedAt' | 'userId'> & { id?: string };

/** Oyunun tanıtım kaydına yazar; kayıt yoksa açar. Yalnız Kemal'in düğmesiyle çağrılır. */
export async function vitrinKaydinaYaz(
  kayit: Item | undefined, oyunId: string, degisen: Partial<Item> & { metadata?: Record<string, unknown> },
  onAddItem: (item: YeniKayit) => Promise<void>, onUpdateItem: (item: Item) => Promise<void>
) {
  if (kayit) {
    await onUpdateItem({ ...kayit, ...degisen, metadata: { ...kayit.metadata, ...(degisen.metadata || {}) }, updatedAt: Date.now() });
  } else {
    await onAddItem({
      id: oyunId,
      title: 'Oyun tanıtımı',
      area: 'oyun',
      type: 'oyun_tanitim',
      status: 'Fikir',
      priority: 'orta',
      tags: ['oyun', 'tanitim'],
      links: [],
      notes: '',
      images: [],
      isProposal: false,
      archived: false,
      ...degisen,
      metadata: { ...(degisen.metadata || {}) }
    });
  }
}


interface Props {
  items: Item[];
  /** Hangi oyunun tanıtımı (her oyun bir oyun_tanitim kaydı) */
  oyunId: string;
  onAddItem: (item: YeniKayit) => Promise<void>;
  onUpdateItem: (item: Item) => Promise<void>;
}

const kutu = 'w-full text-[13px] bg-white dark:bg-[#2F2F2F] text-[#0E1C4F] dark:text-[#ECECEA] border border-[#CFC5B4] dark:border-[#3A3A3A] rounded-lg p-2.5 focus:outline-hidden focus:border-[#F26B6F]';
const etiket = 'text-[10px] font-mono uppercase tracking-wider text-[#A6B0C9] dark:text-[#B8B6B2] mb-1';

/** Dosyalar → Künye ve tanıtım: ad, tek cümle özet, açıklama, depo; yalnız "Kaydet" yazar */
export const OyunVitrini: React.FC<Props> = ({ items, oyunId, onAddItem, onUpdateItem }) => {
  const kayit = items.find(i => i.id === oyunId && !i.archived);
  const meta = (kayit?.metadata || {}) as { ozet?: string; aciklama?: string; ad?: string; depo?: string };
  const [ad, setAd] = useState(meta.ad || '');
  const [ozet, setOzet] = useState(meta.ozet || '');
  const [aciklama, setAciklama] = useState(meta.aciklama || '');
  const [depo, setDepo] = useState(meta.depo || '');
  const depoTemiz = depo.trim() ? depoAdi(depo) : '';
  const yaz = (degisen: Partial<Item> & { metadata?: Record<string, unknown> }) => vitrinKaydinaYaz(kayit, oyunId, degisen, onAddItem, onUpdateItem);

  /*
   * Yazılar yalnız Kaydet'e basınca kaydolur (1 Ekim, Kemal: "kaydetme
   * butonu yok"). Değişiklik varsa düğme yanar; kaydetmeden çıkarken sorulur.
   */
  const [mesaj, setMesaj] = useState<string | null>(null);
  const [yaziliyor, setYaziliyor] = useState(false);
  const degisti = ad.trim() !== (meta.ad || '') || ozet.trim() !== (meta.ozet || '') || aciklama.trim() !== (meta.aciklama || '')
    || (depoTemiz ?? depo.trim()) !== (meta.depo || '');
  useKaydedilmemis(degisti);
  const kaydet = async () => {
    if (!degisti || yaziliyor) return;
    if (depoTemiz === null) { setMesaj('Depo adı "sahip/depo" biçiminde olmalı (ör. hkemal94/DondumaciKizlar) ya da GitHub adresi.'); return; }
    setYaziliyor(true);
    try {
      // Ad kaydın başlığı da olur (aramada ve listede görünsün)
      await yaz({ title: ad.trim() || 'Oyun tanıtımı', metadata: { ...meta, ad: ad.trim(), ozet: ozet.trim(), aciklama: aciklama.trim(), depo: depoTemiz || '' } });
      if (depoTemiz) setDepo(depoTemiz);
      setMesaj('Kaydedildi.');
    } catch {
      setMesaj('Kaydedilemedi; bağlantıyı kontrol edip yeniden dene.');
    } finally {
      setYaziliyor(false);
    }
  };

  return (
    <section id="oy-vitrin" className="scroll-mt-24 rounded-2xl bg-[#0E1C4F] dark:bg-[#262626] dark:border dark:border-[#3A3A3A] text-[#F3EFE8] p-4 lg:p-5 space-y-3">
      <div className="text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-[#A6B0C9] dark:text-[#B8B6B2]">Oyun · tanıtım</div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <div className={etiket}>Oyunun adı</div>
          <input value={ad} onChange={e => { setAd(e.target.value); setMesaj(null); }} placeholder="Adı sen koyarsın…" className={`${kutu} font-semibold`} />
        </div>
        <div>
          <div className={etiket}>Oyunun deposu · GitHub</div>
          <input value={depo} onChange={e => { setDepo(e.target.value); setMesaj(null); }} placeholder="ör. hkemal94/DondumaciKizlar" className={kutu} spellCheck={false} autoCapitalize="off" />
        </div>
      </div>
      <div>
        <div className={etiket}>Özet · tek cümle</div>
        <input value={ozet} onChange={e => { setOzet(e.target.value); setMesaj(null); }} placeholder="Oyunu tek cümleyle anlat…" className={kutu} />
      </div>
      <div>
        <div className={etiket}>Açıklama</div>
        <textarea value={aciklama} onChange={e => { setAciklama(e.target.value); setMesaj(null); }} rows={3} placeholder="Tanıtım metni — sen yazıyorsun…" className={kutu} />
      </div>
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => void kaydet()} disabled={!degisti || yaziliyor}
          className="inline-flex items-center gap-1.5 min-h-11 px-4 rounded-lg bg-[#F26B6F] text-white text-[13px] font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-default">
          <Save className="w-4 h-4" /> {yaziliyor ? 'Kaydediliyor…' : 'Kaydet'}
        </button>
        <span className="text-[13px] text-[#C9D0E3] dark:text-[#D0CEC9]">{mesaj ?? (degisti ? 'Kaydedilmemiş değişiklik var' : '')}</span>
      </div>
    </section>
  );
};

/**
 * Görseller sekmesi: depodaki logo ve Kemal'in ilham / taslak görselleri (en çok 4).
 * Görsel yalnız "Görsel ekle" ya da kaldır düğmesiyle kayda yazılır. Logo depodan
 * okunur; depoda logo varsa ilham açılır kutuda durur (11 Kasım, Kemal: "ilham
 * direkt görünen yerde olmasın").
 */
export const OyunGorselVitrini: React.FC<Props> = ({ items, oyunId, onAddItem, onUpdateItem }) => {
  const kayit = items.find(i => i.id === oyunId && !i.archived);
  const depo = String((kayit?.metadata as { depo?: string } | undefined)?.depo || '').trim();
  // Depodan silinen görseller (galeri/oyun, 4 Kasım) gösterilmez
  const gorseller = yasayanGorseller(kayit?.images);
  const [buyuk, setBuyuk] = useState<string | null>(null);
  const [logo, setLogo] = useState<string | undefined>(undefined);
  const [ilhamAcik, setIlhamAcik] = useState(false);
  useEffect(() => {
    let iptal = false;
    setLogo(undefined);
    if (depo) void oyunKimliginiOku(depo).then(k => { if (!iptal) setLogo(k.logo); });
    return () => { iptal = true; };
  }, [depo]);
  const dosya = useRef<HTMLInputElement | null>(null);
  const yaz = (degisen: Partial<Item>) => vitrinKaydinaYaz(kayit, oyunId, degisen, onAddItem, onUpdateItem);

  const gorselEkle = async (liste: FileList | null) => {
    if (!liste) return;
    const yeni: string[] = [];
    for (const f of Array.from(liste).slice(0, EN_FAZLA_GORSEL - gorseller.length)) {
      const ham = await new Promise<string>(coz => { const r = new FileReader(); r.onload = () => coz(String(r.result)); r.readAsDataURL(f); });
      yeni.push(await compressImageBase64(ham, 1100, 700, 0.72));
    }
    if (yeni.length) await yaz({ images: [...gorseller, ...yeni] });
  };
  const gorselKaldir = (idx: number) => void yaz({ images: gorseller.filter((_, i) => i !== idx) });
  const ilhamGorunur = ilhamAcik || !logo;

  return (
    <section className={`${KART} p-4 space-y-3`}>
      {logo && (
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setBuyuk(logo)} className="w-28 aspect-video rounded-lg bg-[#5B2A86] p-2 shrink-0 cursor-zoom-in">
            <DepoGorsel src={logo} alt="Oyunun logosu" className="w-full h-full object-contain" />
          </button>
          <div className="min-w-0">
            <div className={`text-[12px] font-bold uppercase tracking-[0.14em] ${IKINCIL}`}>Logo · depodan</div>
            <div className={`text-[13px] ${IKINCIL}`}>Kapak ekran görüntüleri arasında.</div>
          </div>
        </div>
      )}
      {logo && (
        <button type="button" onClick={() => setIlhamAcik(a => !a)} aria-expanded={ilhamAcik}
          className={`w-full min-h-11 flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.14em] ${IKINCIL} hover:text-[#F26B6F] cursor-pointer`}>
          {ilhamAcik ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />} İlham / taslak · {gorseller.length}
        </button>
      )}
      {ilhamGorunur && <>
        {!logo && <div className={`text-[12px] font-bold uppercase tracking-[0.14em] ${IKINCIL}`}>İlham / taslak · en fazla {EN_FAZLA_GORSEL}</div>}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {gorseller.map((g, idx) => (
            <div key={`${idx}-${g.slice(-40)}`} className="relative group rounded-lg overflow-hidden bg-[#F3EFE8] dark:bg-[#1C1C1C] aspect-video">
              <button type="button" onClick={() => setBuyuk(g)} className="block w-full h-full cursor-zoom-in"><img src={g} alt="" className="w-full h-full object-cover" /></button>
              <button type="button" onClick={() => gorselKaldir(idx)} title="Kaldır" aria-label="Görseli kaldır" className="absolute top-1 right-1 p-1 rounded-full bg-black/50 text-white lg:opacity-0 lg:group-hover:opacity-100 cursor-pointer"><X className="w-3 h-3" /></button>
            </div>
          ))}
          {gorseller.length < EN_FAZLA_GORSEL && (
            <button type="button" onClick={() => dosya.current?.click()} className={`aspect-video rounded-lg border border-dashed border-[#CFC5B4] dark:border-[#3A3A3A] flex flex-col items-center justify-center gap-1 text-[11px] ${YAZI} hover:border-[#F26B6F] cursor-pointer`}>
              <ImagePlus className="w-5 h-5" /> Görsel ekle
            </button>
          )}
        </div>
      </>}
      <input ref={dosya} type="file" accept="image/*" multiple className="hidden" onChange={e => { void gorselEkle(e.target.files); e.target.value = ''; }} />
      {buyuk && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={() => setBuyuk(null)}>
          <DepoGorsel src={buyuk} alt="" className="max-w-full max-h-[90vh] rounded-xl" kutuSinifi="w-64 aspect-video" />
        </div>
      )}
    </section>
  );
};

export default OyunVitrini;
