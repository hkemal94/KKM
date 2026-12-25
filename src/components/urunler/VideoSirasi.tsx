import React, { useEffect, useState } from 'react';
import { ExternalLink, Pause, Play, Trash2 } from 'lucide-react';
import {
  asamaDegistir, icerikDegistir, icerikOku, PLATFORM_ADI, TUR_ADI, videoListeleri,
  type Asama, type Icerik, type IcerikDosyasi
} from '../../lib/icerikProfilleri';
import { gorunenKanallar } from '../../lib/nereyeGidecek';
import { ajanAdi } from '../../lib/geceTuru';
import { DUGME_BOS, DUGME_LAC, ETIKET, IKINCIL, KART, YAZI } from '../anasayfa/stil';

/**
 * İçerik → Video → Sırada / Beklemede (2 Aralık, KKM gezisi not 21, 1. adım).
 * Video ve short fikirleri (ajansın `kkm/icerik.json`'u): "Sırada" fikir
 * aşamasındakiler, "Beklemede" bekletilenler. Bekleyen fikir kapanmaz,
 * kaybolmaz. Dosyaya yalnız Kemal düğmeye basınca yazılır; KKM kayıtlarına
 * hiçbir şey yazılmaz.
 */

export interface VideoSirasiGorunumProps {
  veri: IcerikDosyasi;
  mesgul: string | null;
  onAsama: (i: Icerik, asama: Asama) => void;
  onSil: (i: Icerik) => void;
}

/** Yalnız çizer; yazma işini dışarı bırakır */
export const VideoSirasiGorunum: React.FC<VideoSirasiGorunumProps> = ({ veri, mesgul, onAsama, onSil }) => {
  const [silinecek, setSilinecek] = useState<string | null>(null);
  const { sirada, beklemede } = videoListeleri<Icerik>(veri.icerikler);
  const profilAdi = (id: string) => veri.profiller.find(p => p.id === id)?.ad || id;

  const satir = (i: Icerik) => (
    <li key={i.id} className="flex flex-wrap items-center gap-x-2 gap-y-1.5 py-2 border-t first:border-t-0 border-[#CFC5B4]/60 dark:border-[#3A3A3A]">
      <div className="flex-1 min-w-[12rem]">
        <div className={`text-[13px] font-semibold leading-snug ${YAZI}`}>{i.baslik}</div>
        <div className={`text-[11px] ${IKINCIL}`}>
          {profilAdi(i.profil)} · {TUR_ADI[i.tur]} · {gorunenKanallar(i, veri.profiller).map(k => PLATFORM_ADI[k]).join(', ')}
          {i.kaynak ? ` · ${i.kaynak === 'kemal' ? 'senin' : ajanAdi(i.kaynak)}` : ''}
        </div>
        {i.baglanti && <a href={i.baglanti} target="_blank" rel="noreferrer" className={`inline-flex items-center gap-1 text-[11px] font-semibold ${YAZI} underline`}>Bağlantı <ExternalLink className="w-3 h-3" /></a>}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {i.asama === 'fikir'
          ? <button type="button" disabled={!!mesgul} onClick={() => onAsama(i, 'beklemede')} className={DUGME_BOS}>{mesgul === i.id ? '…' : <><Pause className="w-3 h-3" /> Beklemeye al</>}</button>
          : <button type="button" disabled={!!mesgul} onClick={() => onAsama(i, 'fikir')} className={DUGME_LAC}>{mesgul === i.id ? '…' : <><Play className="w-3 h-3" /> Sıraya al</>}</button>}
        {silinecek === i.id ? (
          <>
            <button type="button" disabled={!!mesgul} onClick={() => { setSilinecek(null); onSil(i); }} className={`${DUGME_BOS} text-[#D6484C]`}>Sil</button>
            <button type="button" onClick={() => setSilinecek(null)} className={DUGME_BOS}>Vazgeç</button>
          </>
        ) : <button type="button" onClick={() => setSilinecek(i.id)} className={DUGME_BOS} aria-label="Sil"><Trash2 className="w-3 h-3" /></button>}
      </div>
    </li>
  );

  const liste = (ad: string, l: Icerik[], bos: string) => (
    <div className="min-w-0">
      <div className={`flex items-center gap-2 pb-1 ${ETIKET}`}><span className="flex-1">{ad}</span><span className="tabular-nums">{l.length}</span></div>
      {l.length ? <ul>{l.map(satir)}</ul> : <p className={`py-1.5 text-[12px] ${IKINCIL}`}>{bos}</p>}
    </div>
  );

  return (
    <section className={`${KART} p-4 space-y-3`}>
      <p className={`text-[13px] font-semibold ${YAZI}`}>Video fikirleri</p>
      <div className="grid gap-3 lg:grid-cols-2">
        {liste('Sırada', sirada, 'Sırada video fikri yok.')}
        {liste('Beklemede', beklemede, 'Bekletilen video fikri yok.')}
      </div>
    </section>
  );
};

/** Video sekmesindeki hâli: ajansın dosyasını okur, Kemal basınca yazar */
export const VideoSirasi: React.FC<{ anahtar: string }> = ({ anahtar }) => {
  const [veri, setVeri] = useState<IcerikDosyasi | null>(null);
  const [okumaHatasi, setOkumaHatasi] = useState<string | null>(null);
  const [mesgul, setMesgul] = useState<string | null>(null);
  const [mesaj, setMesaj] = useState<string | null>(null);

  useEffect(() => {
    let iptal = false;
    icerikOku(anahtar).then(d => { if (!iptal) setVeri(d); })
      .catch(e => { if (!iptal) setOkumaHatasi(e instanceof Error ? e.message : String(e)); });
    return () => { iptal = true; };
  }, [anahtar]);

  const calistir = async (id: string, f: () => Promise<IcerikDosyasi>) => {
    setMesgul(id); setMesaj(null);
    try { setVeri(await f()); } catch (e) { setMesaj(`Yazılamadı: ${e instanceof Error ? e.message : String(e)}`); } finally { setMesgul(null); }
  };

  if (okumaHatasi) return <p className={`text-[12px] ${IKINCIL} px-1`}>Video fikirleri okunamadı ({okumaHatasi}). Bir şey yazılmadı.</p>;
  if (!veri) return null;
  return (
    <>
      {mesaj && <p className={`px-3 py-2 rounded-lg bg-[#F3EFE8] dark:bg-[#2F2F2F] text-[12px] ${YAZI}`}>{mesaj}</p>}
      <VideoSirasiGorunum
        veri={veri}
        mesgul={mesgul}
        onAsama={(i, asama) => void calistir(i.id, () => asamaDegistir(anahtar, i, asama, veri.profiller.find(p => p.id === i.profil)?.ad || i.profil))}
        onSil={i => void calistir(i.id, () => icerikDegistir(anahtar, `KKM içerik: "${i.baslik}" silindi`, d => ({ ...d, icerikler: d.icerikler.filter(x => x.id !== i.id) })))}
      />
    </>
  );
};

export default VideoSirasi;
