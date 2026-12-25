import React, { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import {
  anahtarUyarisi, bitisYazisi, kisaTarih, SOSYAL_ADI, SOSYAL_ADI_DAN, profilPlatformlari, sayiYaz, VARSAYILAN_SOSYAL_PROFIL, yanlisHesapUyarisi,
  type SosyalCevap, type SosyalGonderi, type SosyalPlatform, type SosyalProfil
} from '../../lib/sosyalIstatistik';
import { kapiYazisi, sahipliIstek } from '../../lib/sahipliIstek';
import { ETIKET, IKINCIL, YAZI } from '../anasayfa/stil';

/**
 * Instagram ve Threads istatistiği, yalnız okuma (6 Aralık, Kemal).
 * Sayfa açılınca sunucudan canlı okunur (`/api/sosyal/…`); hiçbir kayda
 * yazılmaz. Uç yalnız sahibe açık (24 Aralık). Gelmeyen sayı "veri yok".
 *
 *   SosyalIstatistikKutusu — İçerik → Profiller'de hesabı okunan her profilin kendi kartında (25 Aralık)
 *   SosyalOzeti            — Ana sayfadaki küçük kutunun içi (Kems Company)
 */

/** undefined: okunuyor · yazı: okunamadı, sebebi (giriş yok, sahip ayarı yok, sunucuya ulaşılamadı) */
export type SosyalDurum = SosyalCevap | string | undefined;

function cevapCoz(ham: unknown): SosyalCevap {
  const c = (ham && typeof ham === 'object' ? ham : {}) as Partial<SosyalCevap>;
  return {
    bagli: c.bagli === true,
    hesap: c.hesap && typeof c.hesap === 'object' ? c.hesap : undefined,
    gonderiler: Array.isArray(c.gonderiler) ? c.gonderiler : [],
    anahtar: c.anahtar && typeof c.anahtar === 'object' ? c.anahtar : {},
    ...(typeof c.hata === 'string' ? { hata: c.hata } : {}),
    ...(c.yanlisHesap && typeof c.yanlisHesap === 'object' ? { yanlisHesap: c.yanlisHesap } : {}),
  };
}

/** Profilin hesaplarını sayfa açılınca bir kez okur */
export function useSosyalIstatistik(profil: SosyalProfil): Record<SosyalPlatform, SosyalDurum> {
  const [durum, setDurum] = useState<Record<SosyalPlatform, SosyalDurum>>({ instagram: undefined, threads: undefined });
  useEffect(() => {
    let iptal = false;
    for (const p of profilPlatformlari(profil)) {
      sahipliIstek<unknown>(`/api/sosyal/${p}?profil=${profil}`)
        .then(c => { if (!iptal) setDurum(d => ({ ...d, [p]: cevapCoz(c) })); })
        .catch(h => { if (!iptal) setDurum(d => ({ ...d, [p]: kapiYazisi(h) ?? `${SOSYAL_ADI_DAN[p]} okunamadı (sunucuya ulaşılamadı)` })); });
    }
    return () => { iptal = true; };
  }, [profil]);
  return durum;
}

/** Durumun tek satırlık yazısı (bağlı değil, okunuyor, hata); veri varsa null */
function durumYazisi(p: SosyalPlatform, d: SosyalDurum): string | null {
  if (d === undefined) return 'Okunuyor…';
  if (typeof d === 'string') return d;
  if (!d.bagli) return `${SOSYAL_ADI[p]} bağlı değil`;
  return null;
}

const UYARI_KUTUSU = 'rounded-md bg-[#F26B6F]/15 px-2 py-1 text-[11px] leading-snug break-words text-[#0E1C4F] dark:text-[#ECECEA]';

const Uyari: React.FC<{ p: SosyalPlatform; d: SosyalCevap }> = ({ p, d }) => {
  const u = anahtarUyarisi(p, d);
  if (!u) return null;
  const bitis = bitisYazisi(d.anahtar.bitis);
  return (
    <p className={UYARI_KUTUSU}>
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
  const yanlis = c ? yanlisHesapUyarisi(p, c) : null;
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
          {yanlis && <p role="alert" className={UYARI_KUTUSU}>{yanlis}</p>}
          <Uyari p={p} d={c} />
          {!yanlis && (
          <div className="grid grid-cols-2 gap-x-2">
            <Olcu ad="Takipçi" n={c.hesap?.takipci} />
            {p === 'instagram' && <Olcu ad="Gönderi" n={c.hesap?.gonderiSayisi} />}
          </div>
          )}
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
          ) : !c.hata && !yanlis && <p className={`text-[11.5px] ${IKINCIL}`}>Gönderi yok.</p>}
        </>
      )}
    </div>
  );
};

/** İçerik → Profiller'de profilin kendi kartında; iki hesabı varsa yan yana */
export const SosyalIstatistikKutusu: React.FC<{ profil: SosyalProfil }> = ({ profil }) => {
  const durum = useSosyalIstatistik(profil);
  const platformlar = profilPlatformlari(profil);
  return (
    <div className="border-t border-[#CFC5B4]/60 dark:border-[#3A3A3A] pt-2 space-y-1.5">
      <span className={`block ${ETIKET}`}>Hesaptan canlı · yalnız okuma</span>
      <div className={`grid gap-1.5 items-start ${platformlar.length > 1 ? 'grid-cols-2' : ''}`}>
        {platformlar.map(p => <HesapSutunu key={p} p={p} d={durum[p]} />)}
      </div>
    </div>
  );
};

/** Ana sayfa kutusu: Kems Company'nin iki hesabının takipçisi ve son gönderisi */
export const SosyalOzeti: React.FC = () => {
  const durum = useSosyalIstatistik(VARSAYILAN_SOSYAL_PROFIL);
  return (
    <ul className="space-y-2">
      {profilPlatformlari(VARSAYILAN_SOSYAL_PROFIL).map(p => {
        const d = durum[p];
        const yazi = durumYazisi(p, d);
        const c = typeof d === 'object' ? d : null;
        const son = c?.gonderiler[0];
        const uyari = c ? yanlisHesapUyarisi(p, c) ?? anahtarUyarisi(p, c) : null;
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
