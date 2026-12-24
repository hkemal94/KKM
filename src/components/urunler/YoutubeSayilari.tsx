import React, { useEffect, useState } from 'react';
import type { YoutubeCevabi, YoutubeKanali } from '../../lib/youtubeSayilari';
import { SAHIP_AYARI_YAZISI, SAHIP_AYARI_YOK, SunucuHatasi, sahipliIstek } from '../../lib/sahipliIstek';
import { ETIKET, IKINCIL, YAZI } from '../anasayfa/stil';

/**
 * İçerik → Profiller → profil kartında YouTube'un bugünkü sayıları (22 Aralık, Kemal). Sayfa açılınca sunucudan okunur
 * (`/api/youtube`); hiçbir yere yazılmaz. Gelmeyen sayı "veri yok".
 */
export type YoutubeDurumu = YoutubeCevabi | 'hata' | 'sahip-yok' | undefined;

export function useYoutube(): YoutubeDurumu {
  const [d, setD] = useState<YoutubeDurumu>(undefined);
  useEffect(() => {
    let iptal = false;
    sahipliIstek<Partial<YoutubeCevabi>>('/api/youtube')
      .then(c => { if (!iptal) setD({ bagli: c?.bagli === true, kanallar: Array.isArray(c?.kanallar) ? c.kanallar : [], ...(typeof c?.okundu === 'string' ? { okundu: c.okundu } : {}) }); })
      .catch(h => { if (!iptal) setD(h instanceof SunucuHatasi && h.kod === SAHIP_AYARI_YOK ? 'sahip-yok' : 'hata'); });
    return () => { iptal = true; };
  }, []);
  return d;
}

const Olcu: React.FC<{ ad: string; deger?: string }> = ({ ad, deger }) => (
  <span className="min-w-0">
    <span className={`block text-[11px] ${IKINCIL}`}>{ad}</span>
    <span className={`block text-[14px] tabular-nums ${deger ? `font-semibold ${YAZI}` : IKINCIL}`}>{deger ?? 'veri yok'}</span>
  </span>
);
const yaz = (n?: number) => (n === undefined ? undefined : n.toLocaleString('tr-TR'));

export const YoutubeSayilari: React.FC<{ d: YoutubeDurumu; profil: string }> = ({ d, profil }) => {
  const k: YoutubeKanali | undefined = typeof d === 'object' ? d.kanallar.find(x => x.profil === profil) : undefined;
  const okundu = typeof d === 'object' && d.okundu ? new Date(d.okundu).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : '';
  const yazi = d === undefined ? 'Okunuyor…' : d === 'hata' ? 'YouTube okunamadı (sunucuya ulaşılamadı)' : d === 'sahip-yok' ? SAHIP_AYARI_YAZISI : !d.bagli ? 'YouTube bağlı değil'
    : !k ? 'Bu kanal henüz eklenmedi' : k.hata ? `YouTube okunamadı: ${k.hata}` : null;
  return (
    <div className="border-t border-[#CFC5B4]/60 dark:border-[#3A3A3A] pt-2 space-y-1">
      <div className="flex items-baseline gap-2">
        <span className={`flex-1 ${ETIKET}`}>YouTube · bugün</span>
        {k && !k.hata && okundu && <span className={`text-[11px] ${IKINCIL}`}>okundu {okundu}</span>}
      </div>
      {yazi ? <p className={`text-[12px] ${IKINCIL}`}>{yazi}</p> : k && (<>
        <div className="grid grid-cols-3 gap-2">
          <Olcu ad="Abone" deger={k.aboneGizli ? 'gizli' : yaz(k.abone)} />
          <Olcu ad="İzlenme" deger={yaz(k.izlenme)} />
          <Olcu ad="Video" deger={yaz(k.video)} />
        </div>
        {k.abone !== undefined && k.abone >= 1000 && <p className={`text-[11px] ${IKINCIL}`}>Abone sayısını YouTube yuvarlayarak verir.</p>}
      </>)}
    </div>
  );
};
