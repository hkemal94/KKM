import React, { useMemo } from 'react';
import type { Item } from '../../types';
import { maddeGorseli } from '../../lib/maddeGorseli';
import { kurumMu, type MarkaYapisi } from '../../lib/markaYapisi';
import { kartGorseli, kitBosMu, markaKartiGruplari, tekilRenkler, type KitMarkasi, type MarkaKartiSatiri } from '../../lib/markaKiti';
import { LogoKutusu } from '../LogoKutusu';
import { DUGME_BOS, IKINCIL, KART, YAZI } from '../anasayfa/stil';
import { koyuZeminMi, type KitDurumu } from './MarkaKitiKutusu';
import { useAjansGorseli } from './BrandBoard';

/**
 * Markalar'ın ilk ekranı (22 Aralık, Kemal: "kitteki markaların hepsi, gruplu"; "Markalar ağaç gibi"):
 * kökte Kems Company, altında dallar. Kaynak ajansın marka kiti; kitte karşılığı olmayan KKM kaydı da
 * kartını korur. Yalnız gösterir: kaydı olmayan marka için kayıt açılmaz.
 */
export type MarkaSecimi = { klasor: string | null; kayitId: string | null };

const Renkler: React.FC<{ renkler: Array<{ hex: string; ad?: string }> }> = ({ renkler }) => (
  <span className="flex h-2.5" aria-label="Renkler">
    {renkler.slice(0, 8).map(r => <span key={r.hex} title={r.ad ? `${r.ad} ${r.hex}` : r.hex} className="flex-1" style={{ backgroundColor: r.hex }} />)}
  </span>
);

const Kart: React.FC<{ satir: MarkaKartiSatiri; kayit?: Item; items: Item[]; anahtar: string; onAc: () => void }> = ({ satir, kayit, items, anahtar, onAc }) => {
  const m = satir.kit;
  const g = m ? kartGorseli(m) : null;
  const { src, hata } = useAjansGorseli(anahtar, g ? g.onizleme || g.yol : null);
  const kayitLogosu = !g && kayit ? maddeGorseli(kayit, items) : '';
  const renkler = m ? tekilRenkler(m.renkler)
    : ((kayit?.metadata?.brandKit?.colorPalette || []) as string[]).map(r => r.trim().split(' ')[0]).filter((r, n, l) => /^#[0-9A-Fa-f]{6}$/.test(r) && l.indexOf(r) === n).map(hex => ({ hex }));
  const board = !!m && (!!m.brandBoard || m.boardSayfalari.length > 0);
  const bosYazi = m?.logolar.length ? 'Logo seçilmedi' : 'Logo dosyası yok';
  return (
    <button type="button" onClick={onAc} className={`${KART} overflow-hidden flex flex-col text-left cursor-pointer hover:border-[#F26B6F] dark:hover:border-[#F26B6F]`}>
      <span className={`h-24 lg:h-28 w-full p-3 flex items-center justify-center ${g && koyuZeminMi(g) ? 'bg-[#0E1C4F]' : 'bg-[#F3EFE8]'}`}>
        {g ? src ? <img src={src} alt="" className="max-w-full max-h-full object-contain" /> : <span className="text-[12px] text-[#6A5E4C]">{hata ? 'Logo okunamadı' : '…'}</span>
          : kayitLogosu ? <LogoKutusu src={kayitLogosu} alt="" zemin="" className="w-full h-full rounded flex items-center justify-center" />
          : <span className="text-[12px] text-[#6A5E4C]">{bosYazi}</span>}
      </span>
      <Renkler renkler={renkler} />
      <span className="flex-1 w-full p-2.5 flex flex-col gap-2">
        <b className={`text-[13.5px] leading-tight ${YAZI}`}>{satir.ad}</b>
        <span className={`${DUGME_BOS} mt-auto w-full lg:min-h-9 !text-[12px]`}>{board ? 'Brand board · Aç' : 'Aç'}</span>
      </span>
    </button>
  );
};

export const MarkaDuvari: React.FC<{ kit: KitDurumu; yapi: MarkaYapisi; items: Item[]; onAc: (s: MarkaSecimi) => void }> = ({ kit: d, yapi, items, onAc }) => {
  const kit = d.durum === 'hazir' ? d.kit : null;
  const gruplar = useMemo(() => markaKartiGruplari(kit, yapi.hepsi.map(k => ({
    id: k.id, baslik: k.title, tur: k.id === yapi.anaMarka?.id ? 'ana' as const : kurumMu(k) ? 'kurum' as const : 'diger' as const,
  }))), [kit, yapi]);
  const bos = (kit?.markalar || []).filter((m: KitMarkasi) => kitBosMu(m));
  const uyari = d.durum === 'anahtarYok' ? 'Marka kiti okunamıyor: bu tarayıcıda GitHub anahtarı yok. Anahtar Ajanlar ve otomasyonlar → Ajans bağlantısı\'nda bir kez girilir. Şimdilik yalnız KKM\'deki kayıtlar görünüyor.'
    : d.durum === 'yok' ? 'Ajansın deposunda marka kiti henüz yok; yalnız KKM\'deki kayıtlar görünüyor.'
    : d.durum === 'hata' ? `Marka kiti okunamadı (${d.hata}); yalnız KKM'deki kayıtlar görünüyor.` : null;
  if (d.durum === 'yukleniyor') return <p className={`text-[13px] ${IKINCIL}`}>Marka kiti okunuyor…</p>;

  const bolum = (g: (typeof gruplar)[number], dal: boolean) => (
    <section key={g.id} className={`space-y-2 ${dal ? 'relative before:absolute before:-left-3 lg:before:-left-5 before:top-3 before:w-2 lg:before:w-4 before:h-px before:bg-[#CFC5B4] dark:before:bg-[#525252]' : ''}`}>
      <h2 className={`text-[15px] font-bold ${YAZI}`}>{g.ad} <span className={`text-[12px] font-medium ${IKINCIL}`}>{g.kartlar.length}</span></h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 lg:grid-cols-4 gap-2.5">
        {g.kartlar.map(k => (
          <Kart key={k.kit?.klasor || k.kayitId} satir={k} kayit={items.find(i => i.id === k.kayitId)} items={items} anahtar={d.durum === 'hazir' ? d.anahtar : ''}
            onAc={() => onAc({ klasor: k.kit?.klasor ?? null, kayitId: k.kayitId })} />
        ))}
      </div>
    </section>
  );
  const kok = gruplar.filter(g => g.id === 'kems'), dallar = gruplar.filter(g => g.id !== 'kems');
  return (
    <div className="space-y-4">
      {uyari && <p className={`${KART} px-3 py-2 text-[12px] ${IKINCIL}`}>{uyari}</p>}
      {kok.map(g => bolum(g, false))}
      {dallar.length > 0 && (
        <div className="ml-1 pl-3 lg:pl-5 border-l border-[#CFC5B4] dark:border-[#525252] space-y-5">{dallar.map(g => bolum(g, true))}</div>
      )}
      {!gruplar.length && <p className={`text-[13px] ${IKINCIL}`}>Henüz marka yok.</p>}
      {bos.length > 0 && <p className={`text-[12px] ${IKINCIL}`}>Kitte klasörü boş: {bos.map(m => m.ad || m.klasor).join(' · ')}</p>}
    </div>
  );
};
