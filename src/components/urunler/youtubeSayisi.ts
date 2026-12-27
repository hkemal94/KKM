import { useEffect, useState } from 'react';
import type { YoutubeCevabi, YoutubeKanali } from '../../lib/youtubeSayilari';
import { kapiYazisi, sahipliIstek } from '../../lib/sahipliIstek';
import type { CanliSayi } from '../../lib/kanalSatiri';

/**
 * İçerik → Profiller → profil kartında YouTube'un bugünkü sayıları (22 Aralık, Kemal). Sayfa açılınca sunucudan okunur
 * (`/api/youtube`); hiçbir yere yazılmaz. Gelmeyen sayı "veri yok".
 */
/** undefined: okunuyor · yazı: okunamadı, sebebi */
export type YoutubeDurumu = YoutubeCevabi | string | undefined;

export function useYoutube(): YoutubeDurumu {
  const [d, setD] = useState<YoutubeDurumu>(undefined);
  useEffect(() => {
    let iptal = false;
    sahipliIstek<Partial<YoutubeCevabi>>('/api/youtube')
      .then(c => { if (!iptal) setD({ bagli: c?.bagli === true, kanallar: Array.isArray(c?.kanallar) ? c.kanallar : [], ...(typeof c?.okundu === 'string' ? { okundu: c.okundu } : {}) }); })
      .catch(h => { if (!iptal) setD(kapiYazisi(h) ?? 'YouTube okunamadı (sunucuya ulaşılamadı)'); });
    return () => { iptal = true; };
  }, []);
  return d;
}

/** Kartın sayı tablosuna giden abone ve toplam görüntülenme */
export function youtubeSatiri(d: YoutubeDurumu, profil: string): CanliSayi {
  const k: YoutubeKanali | undefined = typeof d === 'object' ? d.kanallar.find(x => x.profil === profil) : undefined;
  const not = d === undefined ? 'Okunuyor…' : typeof d === 'string' ? d : !d.bagli ? 'YouTube bağlı değil'
    : !k ? 'Bu kanal henüz eklenmedi' : k.hata ? `YouTube okunamadı: ${k.hata}` : undefined;
  return not ? { not } : { takipci: k!.abone, takipciGizli: k!.aboneGizli, goruntulenme: k!.izlenme };
}
