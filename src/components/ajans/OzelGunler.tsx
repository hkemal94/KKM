import React, { useEffect, useMemo, useState } from 'react';
import { ayAyGrupla, gecmisSayisi, kisaTarih, ozelGunleriAyikla, tarihAraligi, TUR_ADLARI, yerelGun, type OzelGun, type OzelGunTuru } from '../../lib/ozelGunler';
import { DUGME_BOS, ETIKET, IKINCIL, KART, YAZI } from '../anasayfa/stil';

/**
 * İşler ve takvim → Özel günler (8 Aralık 2026, Kemal). Ortak listeyi
 * (`public/ozel-gunler.json`, `gen/ozel_gunler.py` üretir) KKM'nin kendi
 * dosyası olarak okur; ajans deposuna gerek yok. Bugünden ileriye ay ay
 * gruplu; geçmiş günler gizli, "Geçmişi göster" ile soluk görünür (bu açılışa
 * özel, kayıt değil). Kayda hiçbir şey yazılmaz.
 */
const ROZET: Record<OzelGunTuru, string> = {
  resmi: 'bg-[#F26B6F]/15 text-[#B5363A] dark:text-[#F7A3A5]',
  dini: 'bg-[#2F7D6B]/15 text-[#22604F] dark:text-[#8FD3C2]',
  ozel: 'bg-[#0E1C4F]/10 text-[#0E1C4F] dark:bg-[#525252] dark:text-[#ECECEA]',
  ada: 'bg-[#C8A165]/25 text-[#6A4E1F] dark:text-[#E6C98F]',
};

export const OzelGunler: React.FC = () => {
  const [gunler, setGunler] = useState<OzelGun[] | null>(null);
  const [guncellendi, setGuncellendi] = useState('');
  const [hata, setHata] = useState(false);
  const [gecmisAcik, setGecmisAcik] = useState(false);
  const bugun = yerelGun(new Date());

  useEffect(() => {
    let iptal = false;
    fetch('/ozel-gunler.json', { cache: 'no-cache' })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(d => { if (!iptal) { setGunler(ozelGunleriAyikla(d)); setGuncellendi(typeof d?.guncellendi === 'string' ? d.guncellendi : ''); } })
      .catch(() => { if (!iptal) setHata(true); });
    return () => { iptal = true; };
  }, []);

  const gruplar = useMemo(() => (gunler ? ayAyGrupla(gunler, bugun, gecmisAcik) : []), [gunler, bugun, gecmisAcik]);
  const gecmis = gunler ? gecmisSayisi(gunler, bugun) : 0;

  if (hata) return <section className={`${KART} p-4 text-[13px] ${IKINCIL}`}>Özel günler listesi açılamadı.</section>;
  if (!gunler) return <section className={`${KART} p-4 text-[13px] ${IKINCIL}`}>Yükleniyor…</section>;

  return (
    <section className="space-y-4">
      <div className={`${KART} p-4 space-y-2`}>
        <p className={`text-[13px] leading-snug ${YAZI}`}>
          Resmi ve dini bayramlar, özel günler ve Düzada'nın günleri. Ortak liste: oyunlar da buradan okuyabilir.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {(Object.keys(TUR_ADLARI) as OzelGunTuru[]).map(t => (
            <span key={t} className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${ROZET[t]}`}>{TUR_ADLARI[t]}</span>
          ))}
          <span className={`ml-auto text-[11px] ${IKINCIL}`}>{guncellendi && `Liste: ${kisaTarih(guncellendi)} ${guncellendi.slice(0, 4)}`}</span>
        </div>
        {gecmis > 0 && (
          <button type="button" onClick={() => setGecmisAcik(a => !a)} className={DUGME_BOS}>
            {gecmisAcik ? 'Geçmişi gizle' : `Geçmişi göster (${gecmis})`}
          </button>
        )}
      </div>

      {gruplar.length === 0 && <p className={`text-[13px] ${IKINCIL}`}>Listede bugünden sonra özel gün yok.</p>}

      {gruplar.map(grup => (
        <div key={grup.anahtar} className="space-y-1.5">
          <div className={`${ETIKET} px-1`}>{grup.baslik}</div>
          <ul className={`${KART} divide-y divide-[#CFC5B4]/60 dark:divide-[#3A3A3A]`}>
            {grup.gunler.map(g => (
              <li key={g.id} className={`px-4 py-2.5 flex gap-3 ${g.gecmis ? 'opacity-45' : ''}`}>
                <div className={`w-24 shrink-0 text-[12px] font-semibold leading-snug ${YAZI}`}>{tarihAraligi(g.baslangic, g.bitis)}</div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`text-[13px] font-semibold ${YAZI}`}>{g.ad}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${ROZET[g.tur]}`}>{TUR_ADLARI[g.tur]}</span>
                    {g.suruyor && <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F26B6F] text-[#0E1C4F] dark:text-[#1C1C1C]">Bugün</span>}
                  </div>
                  {g.arife && <div className={`text-[11px] ${IKINCIL}`}>Arife: {kisaTarih(g.arife)}</div>}
                  {g.not && <div className={`text-[11px] leading-snug ${IKINCIL}`}>{g.not}</div>}
                  {g.kaynak && <div className={`text-[11px] ${IKINCIL}`}>Kaynak: {g.kaynak}</div>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
};

export default OzelGunler;
