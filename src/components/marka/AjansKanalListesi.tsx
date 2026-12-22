import React, { useEffect, useState } from 'react';
import { ExternalLink, Facebook, Globe, Instagram, MessageCircle, Twitter, Youtube } from 'lucide-react';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { icerikOku, PLATFORM_ADI, type Kanal, type Platform, type Profil } from '../../lib/icerikProfilleri';
import { markaninProfili } from '../../lib/markaProfili';
import { ETIKET, IKINCIL, YAZI } from '../anasayfa/stil';

/**
 * Markalar → Kems Company → Kanallar'ın üstünde ajansın kanal listesi
 * (21 Aralık, Kemal: "Kanallar da İçerik → Profiller'deki listeyi göstersin").
 * İçerik → Profiller'in okuduğu `kkm/icerik.json`'u aynı yolla (`icerikOku`)
 * okur; salt okunur, kayda yazmaz. Kemal'in kendi kanal kayıtları altta durur.
 * 21 Aralık (Kemal): Facebook ve WhatsApp kanal türü; Düzada Games kendi marka
 * sayfasında (profil adı markanın adıyla eşlenir, `markaninProfili`). Kems
 * Company dışındaki markada liste `tekBasina` gelir: eşleşen profil yoksa hiç görünmez.
 */

/** lucide'da simgesi olmayan platform (TikTok, Threads, Pinterest) genel simgeyle; WhatsApp konuşma balonuyla */
const SIMGE: Partial<Record<Platform, React.FC<{ className?: string }>>> = { instagram: Instagram, youtube: Youtube, x: Twitter, facebook: Facebook, whatsapp: MessageCircle };

const Satir: React.FC<{ k: Kanal }> = ({ k }) => {
  const Simge = SIMGE[k.platform] || Globe;
  return (
    <li className={`flex items-center gap-2 min-h-9 px-2.5 py-1.5 rounded-lg border ${k.acik ? 'border-[#CFC5B4] dark:border-[#3A3A3A] bg-[#FAF8F5] dark:bg-[#262626]' : 'border-dashed border-[#CFC5B4] dark:border-[#3A3A3A] opacity-70'}`}>
      <Simge className={`w-4 h-4 shrink-0 ${k.acik ? 'text-[#F26B6F]' : IKINCIL}`} />
      <span className={`text-xs font-semibold shrink-0 ${YAZI}`}>{PLATFORM_ADI[k.platform] || k.platform}</span>
      <span className={`text-xs truncate ${IKINCIL}`}>{k.hesap}</span>
      <span className="ml-auto flex items-center gap-1.5 shrink-0">
        {!k.acik && <span className={`text-[10px] px-1.5 py-0.5 rounded-full border border-[#CFC5B4] dark:border-[#3A3A3A] ${IKINCIL}`}>açılmadı</span>}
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

export const AjansKanalListesi: React.FC<{
  markaId: string;
  /** markanın adı; kimlikle eşleşen profil yoksa adla eşlenir */
  markaAdi?: string;
  /** Kems Company dışındaki marka: kendi "Kanallar" başlığıyla gelir, eşleşen profil yoksa hiç görünmez */
  tekBasina?: boolean;
  /** deneme sayfası için hazır veri */
  profiller?: Profil[];
}> = ({ markaId, markaAdi, tekBasina, profiller: hazir }) => {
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

  const profil = profiller ? markaninProfili(profiller, markaId, markaAdi) : null;
  if (tekBasina && !(profil && profil.kanallar.length)) return null;

  let govde: React.ReactNode;
  if (!hazir && !anahtar) govde = <p className={`text-xs ${IKINCIL}`}>Liste ajansın deposundan okunur; bu tarayıcıda Ajans bağlantısı yok.</p>;
  else if (hata) govde = <p className={`text-xs ${IKINCIL}`}>Liste okunamadı ({hata}). Aşağıdaki kendi kanalların etkilenmez.</p>;
  else if (!profiller) govde = <p className={`text-xs ${IKINCIL}`}>Okunuyor…</p>;
  else {
    govde = profil && profil.kanallar.length
      ? <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">{profil.kanallar.map((k, i) => <Satir key={`${k.platform}-${i}`} k={k} />)}</ul>
      : <p className={`text-xs ${IKINCIL}`}>İçerik → Profiller'de bu markaya bağlı kanal yok.</p>;
  }

  const liste = (
    <div className="rounded-xl border border-[#CFC5B4] dark:border-[#3A3A3A] bg-white/50 dark:bg-[#1C1C1C]/40 p-3 space-y-2">
      <div className={ETIKET}>Ajansın kanal listesi (İçerik → Profiller)</div>
      {govde}
    </div>
  );
  if (!tekBasina) return liste;
  return (
    <div className="border-2 border-dashed border-[#CFC5B4] dark:border-[#3A3A3A] bg-[#FAF8F5]/80 dark:bg-[#262626]/30 rounded-xl p-4 sm:p-6 space-y-3 paper-grain archive-shadow">
      <h4 className="text-xs font-mono uppercase tracking-widest text-[#0E1C4F] dark:text-[#ECECEA] font-bold">Kanallar</h4>
      {liste}
    </div>
  );
};

export default AjansKanalListesi;
