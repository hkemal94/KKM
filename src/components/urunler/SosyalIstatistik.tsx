import React, { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import {
  anahtarUyarisi, bitisYazisi, kisaTarih, SOSYAL_ADI, SOSYAL_ADI_DAN, SOSYAL_PLATFORMLAR, sayiYaz,
  type SosyalCevap, type SosyalGonderi, type SosyalPlatform
} from '../../lib/sosyalIstatistik';
import { SAHIP_AYARI_YAZISI, SAHIP_AYARI_YOK, SunucuHatasi, sahipliIstek } from '../../lib/sahipliIstek';
import { ETIKET, IKINCIL, YAZI } from '../anasayfa/stil';

/**
 * Instagram ve Threads istatistiği, yalnız okuma (6 Aralık, Kemal).
 * Sayfa açılınca sunucudan canlı okunur (`/api/sosyal/…`); hiçbir kayda
 * yazılmaz. Uç yalnız sahibe açık (24 Aralık). Gelmeyen sayı "veri yok".
 *
 *   SosyalIstatistikKutusu — İçerik → Profiller → Kems Company kartında, iki hesap yan yana
 *   SosyalOzeti            — Ana sayfadaki küçük kutunun içi
 */

/** undefined: okunuyor · 'hata': sunucuya ulaşılamadı · 'sahip-yok': KKM_SAHIP_UID girilmedi */
export type SosyalDurum = SosyalCevap | 'hata' | 'sahip-yok' | undefined;

function cevapCoz(ham: unknown): SosyalCevap {
  const c = (ham && typeof ham === 'object' ? ham : {}) as Partial<SosyalCevap>;
  return {
    bagli: c.bagli === true,
    hesap: c.hesap && typeof c.hesap === 'object' ? c.hesap : undefined,
    gonderiler: Array.isArray(c.gonderiler) ? c.gonderiler : [],
    anahtar: c.anahtar && typeof c.anahtar === 'object' ? c.anahtar : {},
    ...(typeof c.hata === 'string' ? { hata: c.hata } : {}),
  };
}

/** İki hesabı sayfa açılınca bir kez okur */
export function useSosyalIstatistik(): Record<SosyalPlatform, SosyalDurum> {
  const [durum, setDurum] = useState<Record<SosyalPlatform, SosyalDurum>>({ instagram: undefined, threads: undefined });
  useEffect(() => {
    let iptal = false;
    for (const p of SOSYAL_PLATFORMLAR) {
      sahipliIstek<unknown>(`/api/sosyal/${p}`)
        .then(c => { if (!iptal) setDurum(d => ({ ...d, [p]: cevapCoz(c) })); })
        .catch(h => { if (!iptal) setDurum(d => ({ ...d, [p]: h instanceof SunucuHatasi && h.kod === SAHIP_AYARI_YOK ? 'sahip-yok' : 'hata' })); });
    }
    return () => { iptal = true; };
  }, []);
  return durum;
}

/** Durumun tek satırlık yazısı (bağlı değil, okunuyor, hata); veri varsa null */
function durumYazisi(p: SosyalPlatform, d: SosyalDurum): string | null {
  if (d === undefined) return 'Okunuyor…';
  if (d === 'hata') return `${SOSYAL_ADI_DAN[p]} okunamadı (sunucuya ulaşılamadı)`;
  if (d === 'sahip-yok') return SAHIP_AYARI_YAZISI;
  if (!d.bagli) return `${SOSYAL_ADI[p]} bağlı değil`;
  return null;
}

const Uyari: React.FC<{ p: SosyalPlatform; d: SosyalCevap }> = ({ p, d }) => {
  const u = anahtarUyarisi(p, d);
  if (!u) return null;
  const bitis = bitisYazisi(d.anahtar.bitis);
  return (
    <p className="rounded-md bg-[#F26B6F]/15 px-2 py-1 text-[11px] leading-snug text-[#0E1C4F] dark:text-[#ECECEA]">
      {u}{bitis && d.anahtar.kalanGun !== undefined && d.anahtar.kalanGun > 0 ? ` (${bitis})` : ''}
    </p>
  );
};

const Olcu: React.FC<{ ad: string; n?: number }> = ({ ad, n }) => (
  <span className="min-w-0">
    <span className={`block text-[10px] leading-tight ${IKINCIL}`}>{ad}</span>
    <span className={`block text-[11.5px] tabular-nums truncate ${n === undefined ? `font-normal ${IKINCIL}` : `font-semibold ${YAZI}`}`}>{sayiYaz(n)}</span>
  </span>
);

const GonderiSatiri: React.FC<{ p: SosyalPlatform; g: SosyalGonderi }> = ({ p, g }) => {
  const ust = [kisaTarih(g.tarih), p === 'instagram' ? (g.tur || 'tür yok') : null].filter(Boolean).join(' · ');
  return (
    <li className="py-1.5 space-y-1 min-w-0">
      <div className="flex items-start gap-1.5 min-w-0">
        <span className="flex-1 min-w-0">
          <span className={`block text-[10.5px] ${IKINCIL}`}>{ust}</span>
          <span className={`block text-[12px] leading-snug line-clamp-2 break-words ${g.metinBasi ? YAZI : IKINCIL}`}>{g.metinBasi || 'yazı yok'}</span>
        </span>
        {g.baglanti && (
          <a href={g.baglanti} target="_blank" rel="noreferrer" aria-label="Gönderiyi aç" title="Gönderiyi aç"
            className={`shrink-0 w-7 h-7 -mr-1 inline-flex items-center justify-center rounded-md ${YAZI} hover:text-[#F26B6F]`}>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-0.5">
        {p === 'instagram' ? (
          <>
            <Olcu ad="Erişim" n={g.erisim} /><Olcu ad="Beğeni" n={g.begeni} />
            <Olcu ad="Yorum" n={g.yorum} /><Olcu ad="Kaydetme" n={g.kaydetme} />
          </>
        ) : (
          <>
            <Olcu ad="Görüntülenme" n={g.goruntulenme} /><Olcu ad="Beğeni" n={g.begeni} />
            <Olcu ad="Yanıt" n={g.yanit} /><Olcu ad="Yeniden paylaşım" n={g.yenidenPaylasim} />
          </>
        )}
      </div>
    </li>
  );
};

/** Tek hesabın sütunu */
const HesapSutunu: React.FC<{ p: SosyalPlatform; d: SosyalDurum }> = ({ p, d }) => {
  const [hepsi, setHepsi] = useState(false);
  const yazi = durumYazisi(p, d);
  const c = typeof d === 'object' ? d : null;
  const gonderiler = c?.gonderiler || [];
  const gorunen = hepsi ? gonderiler : gonderiler.slice(0, 3);
  return (
    <div className="min-w-0 rounded-xl bg-[#F3EFE8] dark:bg-[#1C1C1C] p-2 space-y-1.5">
      <div className="min-w-0">
        <span className={`block text-[12px] font-bold ${YAZI}`}>{SOSYAL_ADI[p]}</span>
        {c?.hesap?.kullaniciAdi && <span className={`block text-[10.5px] truncate ${IKINCIL}`}>@{c.hesap.kullaniciAdi}</span>}
      </div>
      {yazi ? <p className={`text-[11.5px] leading-snug ${IKINCIL}`}>{yazi}</p> : c && (
        <>
          <Uyari p={p} d={c} />
          <div className="grid grid-cols-2 gap-x-2">
            <Olcu ad="Takipçi" n={c.hesap?.takipci} />
            {p === 'instagram' && <Olcu ad="Gönderi" n={c.hesap?.gonderiSayisi} />}
          </div>
          {c.hata && <p className={`text-[11px] leading-snug ${IKINCIL}`}>{c.hata}</p>}
          {gonderiler.length > 0 ? (
            <>
              <span className={`block pt-0.5 ${ETIKET}`}>Son {gonderiler.length} gönderi</span>
              <ul className="divide-y divide-[#CFC5B4]/60 dark:divide-[#3A3A3A]">
                {gorunen.map(g => <GonderiSatiri key={g.id} p={p} g={g} />)}
              </ul>
              {gonderiler.length > 3 && (
                <button type="button" onClick={() => setHepsi(!hepsi)} className={`min-h-9 text-[11px] font-semibold underline cursor-pointer ${YAZI}`}>
                  {hepsi ? 'Daha az göster' : `Hepsini göster (${gonderiler.length})`}
                </button>
              )}
            </>
          ) : !c.hata && <p className={`text-[11.5px] ${IKINCIL}`}>Gönderi yok.</p>}
        </>
      )}
    </div>
  );
};

/** İçerik → Profiller → Kems Company kartında; iki hesap yan yana */
export const SosyalIstatistikKutusu: React.FC = () => {
  const durum = useSosyalIstatistik();
  return (
    <div className="border-t border-[#CFC5B4]/60 dark:border-[#3A3A3A] pt-2 space-y-1.5">
      <span className={`block ${ETIKET}`}>Hesaptan canlı · yalnız okuma</span>
      <div className="grid grid-cols-2 gap-1.5 items-start">
        {SOSYAL_PLATFORMLAR.map(p => <HesapSutunu key={p} p={p} d={durum[p]} />)}
      </div>
    </div>
  );
};

/** Ana sayfa kutusu: iki hesabın takipçisi ve son gönderisi */
export const SosyalOzeti: React.FC = () => {
  const durum = useSosyalIstatistik();
  return (
    <ul className="space-y-2">
      {SOSYAL_PLATFORMLAR.map(p => {
        const d = durum[p];
        const yazi = durumYazisi(p, d);
        const c = typeof d === 'object' ? d : null;
        const son = c?.gonderiler[0];
        const uyari = c ? anahtarUyarisi(p, c) : null;
        return (
          <li key={p} className="min-w-0 text-[12.5px] leading-snug">
            <div className="flex items-baseline gap-2 min-w-0">
              <b className={`shrink-0 ${YAZI}`}>{SOSYAL_ADI[p]}</b>
              {yazi ? <span className={`min-w-0 truncate ${IKINCIL}`}>{yazi}</span> : (
                <span className={`min-w-0 truncate ${c?.hesap?.takipci === undefined ? IKINCIL : YAZI}`}>
                  <span className="tabular-nums">{sayiYaz(c?.hesap?.takipci)}</span>{c?.hesap?.takipci !== undefined ? ' takipçi' : ' (takipçi)'}
                </span>
              )}
            </div>
            {uyari && <span className="block text-[11px] text-[#D6484C] dark:text-[#F26B6F]">{uyari}</span>}
            {c?.bagli && c.hata && <span className={`block text-[11px] ${IKINCIL} line-clamp-1`}>{c.hata}</span>}
            {son && (
              <span className={`block text-[11px] ${IKINCIL} line-clamp-2`}>
                Son: {kisaTarih(son.tarih)} · <span className={YAZI}>{son.metinBasi || 'yazı yok'}</span>
                {' · '}{sayiYaz(son.begeni)}{son.begeni !== undefined ? ' beğeni' : ' (beğeni)'}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
};
