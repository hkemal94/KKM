import React, { useEffect, useMemo, useState } from 'react';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { durumOzetiniOku, type DurumOzeti } from '../../lib/oyunKimligi';
import { kaydiBul, projeKarti, type ProjeKaydi } from '../../lib/projeDurumu';
import type { ProjeOyunu } from '../../lib/projeOyunlari';
import { projeDurumunuOku } from '../../lib/yapilacaklarDeposu';
import { useYapilacakSatirlari } from '../ajans/yapilacaklar/useSatirlar';
import { oyunIkonuBul } from '../oyun/OyunIkonlari';
import { OyunLogosu } from '../oyun/OyunKapagi';
import { IKINCIL, YAZI } from './stil';

/** Ajansın proje kayıtları; açılışta ve sekmeye her dönüşte okunur (değişmediyse inmez). undefined: okunuyor, null: okunamadı */
function useProjeKayitlari(anahtar: string | null): ProjeKaydi[] | null | undefined {
  const [kayitlar, setKayitlar] = useState<ProjeKaydi[] | null | undefined>(undefined);
  useEffect(() => {
    if (!anahtar) { setKayitlar(null); return; }
    let iptal = false;
    let etag: string | undefined;
    const oku = () => {
      if (document.visibilityState === 'hidden') return;
      projeDurumunuOku(anahtar, etag)
        .then(y => { if (!iptal && y) { etag = y.etag; setKayitlar(y.kayitlar); } })
        .catch(() => { if (!iptal) setKayitlar(o => o ?? null); }); // yenileme tutmazsa son okunan kalır
    };
    oku();
    document.addEventListener('visibilitychange', oku);
    return () => { iptal = true; document.removeEventListener('visibilitychange', oku); };
  }, [anahtar]);
  return kayitlar;
}

const Satir: React.FC<{ ad: string; children: React.ReactNode }> = ({ ad, children }) => (
  <span className={`block text-[13px] leading-snug break-words ${YAZI}`}><span className={IKINCIL}>{ad}: </span>{children}</span>
);

/**
 * Ana sayfa → Projeler (23 Aralık, Kemal: eski ve yarıda kesilen yazı kalmasın). Her oyunda üç bilgi: şu an,
 * sırada, son güncelleme; yazı hiçbir boyda kesilmez. Eskiyen kart "güncellenecek" der (`lib/projeDurumu.ts`). Yalnız okur.
 */
export const ProjeKartlari: React.FC<{ oyunlar: ProjeOyunu[]; onGit: () => void }> = ({ oyunlar, onGit }) => {
  const kayitlar = useProjeKayitlari(anahtariOku());
  const { satirlar } = useYapilacakSatirlari();
  // Yol haritası yalnız dosyada kaydı olmayan oyun için okunur
  const yedekler = useMemo(() => (kayitlar ? oyunlar.filter(o => !kaydiBul(kayitlar, o.depo)) : []), [kayitlar, oyunlar]);
  const [ozetler, setOzetler] = useState<Record<string, DurumOzeti | null>>({});
  useEffect(() => {
    let iptal = false;
    for (const o of yedekler) void durumOzetiniOku(o.depo).then(d => { if (!iptal) setOzetler(x => ({ ...x, [o.depo]: d })); });
    return () => { iptal = true; };
  }, [yedekler]);

  return (
    <div className="grid gap-x-3 gap-y-4 sm:grid-cols-2">
      {oyunlar.map(o => {
        const kayit = kayitlar ? kaydiBul(kayitlar, o.depo) : undefined;
        const k = kayitlar ? projeKarti(kayit, satirlar, ozetler[o.depo], new Date()) : null;
        const okunuyor = kayitlar === undefined || (!!kayitlar && !kayit && !(o.depo in ozetler));
        return (
          <button key={o.depo} type="button" onClick={onGit} className="flex items-start gap-2.5 text-left min-w-0 cursor-pointer group sm:last:odd:col-span-2">
            <OyunLogosu depo={o.depo} className="w-12 h-12 rounded-lg shrink-0" />
            <span className="flex-1 min-w-0 space-y-0.5">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className={`text-[13px] font-semibold ${YAZI} group-hover:text-[#F26B6F]`}>{oyunIkonuBul(o.depo)?.ad || o.ad}</span>
                {k?.eski && <span className={`px-1.5 rounded-full border border-[#F26B6F] text-[11px] font-semibold ${YAZI}`}>güncellenecek</span>}
              </span>
              {k ? (
                <>
                  {k.simdi && <Satir ad={k.eski ? 'Son bilinen' : 'Şu an'}>{k.simdi}</Satir>}
                  {k.siradaki && <Satir ad="Sırada">{k.siradaki}</Satir>}
                  <span className={`block text-[11px] leading-snug ${IKINCIL}`}>
                    {[k.tarih && `Son güncelleme: ${k.tarih}`, k.eski, k.yedek && 'oyunun yol haritasından'].filter(Boolean).join(' · ')}
                  </span>
                </>
              ) : (
                <span className={`block text-[13px] leading-snug ${IKINCIL}`}>{okunuyor ? 'Okunuyor…' : kayitlar === null ? 'Durum okunamadı' : 'Durum henüz yazılmadı'}</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
};
