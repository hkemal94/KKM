import React, { useEffect, useState } from 'react';
import { ExternalLink, Globe, Instagram, Twitter, Youtube } from 'lucide-react';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { icerikOku, PLATFORM_ADI, type Kanal, type Platform, type Profil } from '../../lib/icerikProfilleri';
import { ANA_MARKA_KIMLIKLERI } from '../../lib/markaYapisi';
import { ETIKET, IKINCIL, YAZI } from '../anasayfa/stil';

/**
 * Markalar → Kems Company → Kanallar'ın üstünde ajansın kanal listesi
 * (21 Aralık, Kemal: "Kanallar da İçerik → Profiller'deki listeyi göstersin").
 * İçerik → Profiller'in okuduğu `kkm/icerik.json`'u aynı yolla (`icerikOku`)
 * okur; salt okunur, kayda yazmaz. Kemal'in kendi kanal kayıtları altta durur.
 */

/** lucide'da simgesi olmayan platform (TikTok, Threads, Pinterest) genel simgeyle */
const SIMGE: Partial<Record<Platform, React.FC<{ className?: string }>>> = { instagram: Instagram, youtube: Youtube, x: Twitter };

/** Markaya düşen profil: aynı kimlik; Kems Company'nin iki kimliği (kems_company, marka_kems) birbirine sayılır */
export function markaninProfili(profiller: Profil[], markaId: string): Profil | null {
  const ana = ANA_MARKA_KIMLIKLERI.includes(markaId);
  return profiller.find(p => p.marka && (p.marka === markaId || (ana && ANA_MARKA_KIMLIKLERI.includes(p.marka)))) || null;
}

const Satir: React.FC<{ k: Kanal }> = ({ k }) => {
  const Simge = SIMGE[k.platform] || Globe;
  return (
    <li className={`flex items-center gap-2 min-h-9 px-2.5 py-1.5 rounded-lg border ${k.acik ? 'border-[#CFC5B4] dark:border-[#2C3C72] bg-[#FAF8F5] dark:bg-[#13204A]' : 'border-dashed border-[#CFC5B4] dark:border-[#2C3C72] opacity-70'}`}>
      <Simge className={`w-4 h-4 shrink-0 ${k.acik ? 'text-[#F26B6F]' : IKINCIL}`} />
      <span className={`text-xs font-semibold shrink-0 ${YAZI}`}>{PLATFORM_ADI[k.platform] || k.platform}</span>
      <span className={`text-xs truncate ${IKINCIL}`}>{k.hesap}</span>
      <span className="ml-auto flex items-center gap-1.5 shrink-0">
        {!k.acik && <span className={`text-[10px] px-1.5 py-0.5 rounded-full border border-[#CFC5B4] dark:border-[#2C3C72] ${IKINCIL}`}>açılmadı</span>}
        {k.adres && (
          <a href={k.adres} target="_blank" rel="noopener noreferrer" title={k.adres} aria-label={`${PLATFORM_ADI[k.platform] || k.platform} bağlantısını aç`}
            className={`inline-flex items-center gap-1 text-[11px] font-semibold underline underline-offset-2 hover:text-[#F26B6F] ${YAZI}`}>
            Aç <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </span>
    </li>
  );
};

export const AjansKanalListesi: React.FC<{ markaId: string; /** deneme sayfası için hazır veri */ profiller?: Profil[] }> = ({ markaId, profiller: hazir }) => {
  const anahtar = anahtariOku();
  const [profiller, setProfiller] = useState<Profil[] | null>(hazir || null);
  const [hata, setHata] = useState<string | null>(null);

  useEffect(() => {
    if (hazir || !anahtar) return;
    let iptal = false;
    icerikOku(anahtar)
      .then(d => { if (!iptal) setProfiller(d.profiller); })
      .catch(e => { if (!iptal) setHata(e instanceof Error ? e.message : String(e)); });
    return () => { iptal = true; };
  }, [anahtar, hazir]);

  let govde: React.ReactNode;
  if (!hazir && !anahtar) govde = <p className={`text-xs ${IKINCIL}`}>Liste ajansın deposundan okunur; bu tarayıcıda Ajans bağlantısı yok.</p>;
  else if (hata) govde = <p className={`text-xs ${IKINCIL}`}>Liste okunamadı ({hata}). Aşağıdaki kendi kanalların etkilenmez.</p>;
  else if (!profiller) govde = <p className={`text-xs ${IKINCIL}`}>Okunuyor…</p>;
  else {
    const profil = markaninProfili(profiller, markaId);
    govde = profil && profil.kanallar.length
      ? <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">{profil.kanallar.map((k, i) => <Satir key={`${k.platform}-${i}`} k={k} />)}</ul>
      : <p className={`text-xs ${IKINCIL}`}>İçerik → Profiller'de bu markaya bağlı kanal yok.</p>;
  }

  return (
    <div className="rounded-xl border border-[#CFC5B4] dark:border-[#2C3C72] bg-white/50 dark:bg-[#0E1C4F]/40 p-3 space-y-2">
      <div className={ETIKET}>Ajansın kanal listesi (İçerik → Profiller)</div>
      {govde}
    </div>
  );
};

export default AjansKanalListesi;
