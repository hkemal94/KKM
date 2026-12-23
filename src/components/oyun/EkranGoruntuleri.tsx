import React, { useEffect, useMemo, useState } from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { depoSayfasi } from '../../lib/depoBelgesi';
import { grupla, type Asset } from '../../lib/oyunAssetleri';
import { EKRAN_KLASORU, ekranGoruntuleriniOku, taslaklariOku, tarihYazisi, type Cihaz, type EkranGoruntusu } from '../../lib/ekranGoruntuleri';
import { DepodaYok, DepoGorsel } from '../DepoGorsel';
import { DUGME_BOS, DUGME_LAC, IKINCIL, KART, YAZI } from '../anasayfa/stil';
import { CIZGI, Katla } from './OyunParcalari';
import { BuyukGorsel, type BuyukOge } from './PlanGalerisi';

/**
 * Oyunun ekran görüntüleri (3 Kasım, `lib/ekranGoruntuleri.ts`). Oyunun
 * deposundan her açılışta okunur; yalnız gösterir, hiçbir yere yazmaz.
 * Altta eski taslak görseller "İlham / taslak" diye ayrı durur.
 * 22 Aralık (Oyunlar planı 4. adım): en yeni altısı görünür, "Hepsini göster" gerisini açar; büyütme KKM'nin ortak penceresi.
 */

type Suzgec = 'hepsi' | Cihaz;
const SUZGECLER: Array<{ id: Suzgec; ad: string }> = [
  { id: 'hepsi', ad: 'Hepsi' }, { id: 'telefon', ad: 'Telefon' }, { id: 'masaustu', ad: 'Masaüstü' },
];

/** Kapalıyken görünen kare sayısı */
const ILK_KARE = 6;

export const EkranGoruntuleri: React.FC<{ depo: string }> = ({ depo }) => {
  const [liste, setListe] = useState<EkranGoruntusu[] | null>(null);
  const [taslaklar, setTaslaklar] = useState<Asset[] | null>(null);
  const [hepsi, setHepsi] = useState(false);
  const [suzgec, setSuzgec] = useState<Suzgec>('hepsi');
  const [buyuk, setBuyuk] = useState<{ ogeler: BuyukOge[]; ilk: number } | null>(null);
  const [tur, setTur] = useState(0);

  useEffect(() => {
    let iptal = false;
    setListe(null);
    setTaslaklar(null);
    void ekranGoruntuleriniOku(depo).then(l => { if (!iptal) setListe(l); });
    void taslaklariOku(depo).then(l => { if (!iptal) setTaslaklar(l); });
    return () => { iptal = true; };
  }, [depo, tur]);

  /** En yenisi önde; aynı günde listedeki sıra */
  const suzulen = useMemo(() => (liste || []).filter(g => suzgec === 'hepsi' || g.tur === suzgec).sort((a, b) => b.tarih.localeCompare(a.tarih)), [liste, suzgec]);
  const gorunen = hepsi ? suzulen : suzulen.slice(0, ILK_KARE);
  const sayilar = useMemo(() => ({
    hepsi: liste?.length || 0,
    telefon: liste?.filter(g => g.tur === 'telefon').length || 0,
    masaustu: liste?.filter(g => g.tur === 'masaustu').length || 0,
    diger: 0,
  }), [liste]);
  const taslakGruplari = useMemo(() => grupla(taslaklar || []), [taslaklar]);

  const bilgi = (g: EkranGoruntusu) => [tarihYazisi(g.tarih), g.cihaz].filter(Boolean).join(' · ');
  return (
    <div className="space-y-3">
      <section className={`${KART} overflow-hidden`}>
        <div className="p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className={`w-full lg:w-auto lg:flex-1 text-[15px] font-bold whitespace-nowrap ${YAZI}`}>Ekran görüntüleri</h2>
            {liste && liste.length > 0 && SUZGECLER.filter(s => s.id === 'hepsi' || sayilar[s.id] > 0).map(s => (
              <button key={s.id} type="button" aria-pressed={suzgec === s.id} onClick={() => setSuzgec(s.id)} className={suzgec === s.id ? DUGME_LAC : DUGME_BOS}>
                {s.ad} · {sayilar[s.id]}
              </button>
            ))}
          </div>
          {liste === null && <p className={`text-[14px] ${IKINCIL}`}>Okunuyor…</p>}
          {liste && liste.length === 0 && <p className={`text-[14px] ${IKINCIL}`}><DepodaYok depo={depo}>Henüz ekran görüntüsü yok.</DepodaYok></p>}
          {gorunen.length > 0 && (
            <div className="grid grid-cols-3 lg:grid-cols-6 gap-2 lg:gap-3">
              {gorunen.map((g, i) => (
                <button key={g.dosya} type="button" title={g.dosya}
                  onClick={() => setBuyuk({ ogeler: suzulen.map(x => ({ adres: x.adres, baslik: x.baslik || x.dosya, satirlar: [bilgi(x)] })), ilk: i })}
                  className="min-w-0 flex flex-col gap-1 text-left cursor-zoom-in hover:opacity-90">
                  <span className={`aspect-[3/4] w-full flex items-center justify-center overflow-hidden rounded-lg border bg-[#F3EFE8] dark:bg-[#1C1C1C] ${CIZGI}`}>
                    <DepoGorsel src={g.adres} alt={g.baslik} className="w-full h-full object-contain" />
                  </span>
                  <span className={`text-[12px] font-semibold leading-snug line-clamp-2 break-words ${YAZI}`}>{g.baslik || g.dosya}</span>
                  <span className={`text-[11px] leading-snug ${IKINCIL}`}>{tarihYazisi(g.tarih)}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className={`px-4 py-1.5 flex flex-wrap items-center gap-2 border-t ${CIZGI}`}>
          {suzulen.length > ILK_KARE
            ? <button type="button" onClick={() => setHepsi(h => !h)} aria-expanded={hepsi} className={`flex-1 min-h-11 text-left text-[13px] font-semibold ${IKINCIL} hover:text-[#F26B6F] cursor-pointer`}>{hepsi ? 'Yalnız son altısı' : 'Hepsini göster'}</button>
            : <span className="flex-1" />}
          <button type="button" onClick={() => setTur(t => t + 1)} className={DUGME_BOS}><RefreshCw className="w-3.5 h-3.5" /> Yenile</button>
          <a href={depoSayfasi(depo)} target="_blank" rel="noreferrer" className={DUGME_BOS}><ExternalLink className="w-3.5 h-3.5" /> Depoda aç</a>
        </div>
      </section>

      {taslaklar && taslaklar.length > 0 && (
        <Katla baslik="İlham / taslak" alt="Eski taslak ve deneme görselleri; gerçek ekran görüntüsü değil" sag={taslaklar.length}>
          <div className="space-y-2">
            {taslakGruplari.map(g => (
              <Katla key={g.grup} baslik={g.grup} sag={g.assetler.length} ilkAcik={taslakGruplari.length === 1}>
                <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
                  {g.assetler.map((a, i) => (
                    <button key={a.yol} type="button" title={a.yol}
                      onClick={() => setBuyuk({ ogeler: g.assetler.map(x => ({ adres: x.adres, baslik: x.ad, satirlar: [`İlham / taslak · ${x.yol}`] })), ilk: i })}
                      className="min-w-0 flex flex-col gap-1 text-left cursor-zoom-in hover:opacity-90">
                      <span className={`aspect-square w-full flex items-center justify-center overflow-hidden rounded-lg border bg-[#F3EFE8] dark:bg-[#1C1C1C] ${CIZGI}`}>
                        <DepoGorsel src={a.adres} alt={a.ad} className="w-full h-full object-contain" />
                      </span>
                      <span className={`text-[11px] truncate ${IKINCIL}`}>{a.ad}</span>
                    </button>
                  ))}
                </div>
              </Katla>
            ))}
          </div>
        </Katla>
      )}

      {buyuk && <BuyukGorsel ogeler={buyuk.ogeler} ilk={buyuk.ilk} onKapat={() => setBuyuk(null)} />}
    </div>
  );
};

export default EkranGoruntuleri;
