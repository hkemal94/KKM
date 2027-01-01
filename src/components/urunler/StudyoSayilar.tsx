import React, { useEffect, useState } from 'react';
import { PLATFORM_ADI, type Platform, type Profil } from '../../lib/icerikProfilleri';
import type { Olcum, SayiDosyasi } from '../../lib/profilSayilari';
import { olcumKaydet, profilSayilariOku } from '../../lib/profilSayilariDeposu';
import { KUTU, KUTU_BASLIK } from '../anasayfa/stil';
import { ProfilSayilariKutusu, type SayiDurumu } from './ProfilSayilariKutusu';
import { SosyalKilavuzBaglantisi } from './SosyalKilavuzBaglantisi';
import { useYoutube } from './youtubeSayisi';

/** Stüdyo → Sayılar: hesap başına takipçi ve görüntülenme. Yazma yalnız "Kaydet"e basınca (`ProfilSayilariKutusu.tsx`). */
export const StudyoSayilar: React.FC<{ anahtar: string; profiller: Profil[] }> = ({ anahtar, profiller }) => {
  const [sayilar, setSayilar] = useState<SayiDosyasi | null>(null);
  const [durum, setDurum] = useState<SayiDurumu>('okunuyor');
  const youtube = useYoutube();
  useEffect(() => {
    let iptal = false;
    // Okunamazsa yalnız kutu uyarır, yazma kapanır
    profilSayilariOku(anahtar).then(d => { if (!iptal) { setSayilar(d); setDurum('hazir'); } }).catch(() => { if (!iptal) setDurum('hata'); });
    return () => { iptal = true; };
  }, [anahtar]);
  /** Hata yazısı döner, başarıda null */
  const kaydet = async (p: Profil, k: Platform, o: Olcum): Promise<string | null> => {
    try { setSayilar(await olcumKaydet(anahtar, p.id, k, o, `KKM profil sayıları: ${p.ad} · ${PLATFORM_ADI[k]} (${o.tarih})`)); return null; }
    catch (e) { return e instanceof Error ? e.message : String(e); }
  };
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 items-start">
        {profiller.map(p => (
          <section key={p.id} aria-label={p.ad} className={`${KUTU} space-y-3`}>
            <h2 className={KUTU_BASLIK}>{p.ad}</h2>
            <ProfilSayilariKutusu profil={p} olcumler={sayilar?.profiller[p.id]} durum={durum} youtube={youtube} onKaydet={(k, o) => kaydet(p, k, o)} />
          </section>
        ))}
      </div>
      <SosyalKilavuzBaglantisi />
    </div>
  );
};
