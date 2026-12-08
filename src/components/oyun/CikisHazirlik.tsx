import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, ExternalLink, RefreshCw } from 'lucide-react';
import { BolumBasligi } from '../kabuk/Parcalar';
import { DUGME_BOS, IKINCIL, KART, YAZI } from '../anasayfa/stil';
import { depoSayfasi } from '../../lib/depoBelgesi';
import { CIKIS_YOLU, cikisiOkuOnbellekli, cikisSayimi, type CikisDenetimi, type CikisDurumu, type CikisMaddesi } from '../../lib/cikisHazirlik';

/**
 * Çıkışa hazırlık (8 Aralık, Kemal): oyunun deposundaki `docs/cikis-hazirlik.json`
 * (`lib/cikisHazirlik.ts`). Üstte var / yarım / yok sayacı ve çubuk, altta grup grup
 * maddeler, en altta oyunun topladığı veri. Yalnız gösterir; kayda yazmaz.
 */

/** Rozet renkleri: var çam yeşili, yarım bal, yok gri */
const DURUM: Record<CikisDurumu, { yazi: string; renk: string; zemin: string }> = {
  var: { yazi: 'var', renk: '#336659', zemin: 'bg-[#336659]/15 text-[#336659] dark:text-[#7FBFAE]' },
  yarim: { yazi: 'yarım', renk: '#C98A1B', zemin: 'bg-[#E0A63A]/20 text-[#8F6210] dark:text-[#E8BE6A]' },
  yok: { yazi: 'yok', renk: '#A39C92', zemin: 'bg-[#A39C92]/20 text-[#6B655C] dark:text-[#C9C2B8]' }
};

const DurumRozeti: React.FC<{ durum: CikisDurumu }> = ({ durum }) => (
  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${DURUM[durum].zemin}`}>{DURUM[durum].yazi}</span>
);

/** Üç renkli ilerleme çubuğu: var, yarım, yok */
export const CikisCubugu: React.FC<{ s: { var: number; yarim: number; yok: number; toplam: number } }> = ({ s }) => (
  <div className="flex h-2 rounded-full overflow-hidden bg-[#E4DCCD] dark:bg-[#2C3C72]" role="img" aria-label={`${s.var} var, ${s.yarim} yarım, ${s.yok} yok`}>
    {(['var', 'yarim'] as const).map(d => s[d] > 0 &&
      <span key={d} className="block h-full" style={{ width: `${(s[d] / Math.max(1, s.toplam)) * 100}%`, background: DURUM[d].renk }} />)}
  </div>
);

const UZUN_NOT = 90;
const MaddeSatiri: React.FC<{ m: CikisMaddesi }> = ({ m }) => {
  const [acik, setAcik] = useState(false);
  const uzun = m.not.length > UZUN_NOT;
  return (
    <li className="py-2 flex items-start gap-2 border-t first:border-t-0 border-[#E4DCCD] dark:border-[#2C3C72]">
      <DurumRozeti durum={m.durum} />
      <div className="flex-1 min-w-0">
        <div className={`text-[14px] font-semibold leading-snug ${YAZI}`}>{m.ad}</div>
        {m.not && (uzun ? (
          <button type="button" onClick={() => setAcik(a => !a)} aria-expanded={acik}
            className={`text-left text-[12px] leading-snug break-words [overflow-wrap:anywhere] ${IKINCIL} cursor-pointer hover:text-[#F26B6F]`}>
            {acik ? m.not : `${m.not.slice(0, UZUN_NOT).trimEnd()}…`} <span className="font-semibold">{acik ? 'kısalt' : 'devamı'}</span>
          </button>
        ) : <div className={`text-[12px] leading-snug break-words [overflow-wrap:anywhere] ${IKINCIL}`}>{m.not}</div>)}
      </div>
    </li>
  );
};

export const CikisHazirlik: React.FC<{ depo: string }> = ({ depo }) => {
  const [veri, setVeri] = useState<CikisDenetimi | null | undefined>(undefined);
  const [tur, setTur] = useState(0);
  const [veriAcik, setVeriAcik] = useState(true);

  useEffect(() => {
    let iptal = false;
    setVeri(undefined);
    void cikisiOkuOnbellekli(depo, tur > 0).then(d => { if (!iptal) setVeri(d); });
    return () => { iptal = true; };
  }, [depo, tur]);

  const s = veri ? cikisSayimi(veri.gruplar) : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`text-[13px] ${IKINCIL} min-w-0 break-all`}>
          Depodan okunuyor: <span className={`font-semibold ${YAZI}`}>{depo}</span> · {CIKIS_YOLU}{veri?.denetim ? ` · denetim ${veri.denetim}` : ''}
        </span>
        <span className="flex-1" />
        <button type="button" onClick={() => setTur(t => t + 1)} className={DUGME_BOS}><RefreshCw className="w-3.5 h-3.5" /> Yenile</button>
        <a href={depoSayfasi(depo, CIKIS_YOLU)} target="_blank" rel="noreferrer" className={DUGME_BOS}><ExternalLink className="w-3.5 h-3.5" /> Depoda aç</a>
      </div>

      {veri === undefined && <p className={`text-[14px] ${IKINCIL}`}>Okunuyor…</p>}
      {veri === null && <p className={`${KART} px-4 py-3 text-[14px] ${IKINCIL}`}>Bu oyunda çıkış denetimi henüz yok ({CIKIS_YOLU}). Oyun ajanının PR'ı birleşince burada görünür.</p>}

      {veri && s && (
        <>
          <div className={`${KART} p-4 space-y-2.5`}>
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className={`text-[22px] font-bold tabular-nums ${YAZI}`}>{s.var}<span className={`text-[14px] font-semibold ${IKINCIL}`}>/{s.toplam} hazır</span></span>
              <span className="flex flex-wrap gap-1.5">
                {(['var', 'yarim', 'yok'] as const).map(d => (
                  <span key={d} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[12px] font-bold tabular-nums ${DURUM[d].zemin}`}>{s[d]} {DURUM[d].yazi}</span>
                ))}
              </span>
            </div>
            <CikisCubugu s={s} />
          </div>

          <div className="grid gap-3 grid-cols-1 lg:grid-cols-2 items-start">
            {veri.gruplar.map(g => {
              const gs = cikisSayimi([g]);
              return (
                <section key={g.id} className={`${KART} px-4 pt-3 pb-1`}>
                  <BolumBasligi baslik={g.ad} sayi={`${gs.var}/${gs.toplam}`} renk={gs.var === gs.toplam ? 'bitti' : gs.var + gs.yarim ? 'dikkat' : 'bekliyor'} />
                  <ul className="mt-1">{g.maddeler.map(m => <MaddeSatiri key={m.id} m={m} />)}</ul>
                </section>
              );
            })}
          </div>

          <section className={`${KART} px-4 py-3`}>
            <button type="button" onClick={() => setVeriAcik(a => !a)} aria-expanded={veriAcik} className="w-full flex items-center gap-1.5 cursor-pointer">
              {veriAcik ? <ChevronDown className={`w-4 h-4 ${IKINCIL}`} /> : <ChevronRight className={`w-4 h-4 ${IKINCIL}`} />}
              <BolumBasligi baslik="Oyunun topladığı veri" sayi={veri.veriler.length} renk="lacivert" className="flex-1" />
            </button>
            {veriAcik && (veri.veriler.length
              ? <ul className="mt-2 space-y-1.5 list-disc pl-5">{veri.veriler.map((v, i) => <li key={i} className={`text-[12px] leading-snug break-words [overflow-wrap:anywhere] ${IKINCIL}`}>{v}</li>)}</ul>
              : <p className={`mt-2 text-[12px] ${IKINCIL}`}>Liste boş.</p>)}
          </section>
        </>
      )}
    </div>
  );
};

export default CikisHazirlik;

/** Oyunlar listesindeki küçük rozet: "Çıkış: x/31" (dosya yoksa görünmez) */
export const CikisRozeti: React.FC<{ depo: string }> = ({ depo }) => {
  const [veri, setVeri] = useState<CikisDenetimi | null>(null);
  useEffect(() => {
    let iptal = false;
    void cikisiOkuOnbellekli(depo).then(d => { if (!iptal) setVeri(d); });
    return () => { iptal = true; };
  }, [depo]);
  if (!veri) return null;
  const s = cikisSayimi(veri.gruplar);
  if (!s.toplam) return null;
  return (
    <span title={`Çıkışa hazırlık: ${s.var} var, ${s.yarim} yarım, ${s.yok} yok`}
      className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums bg-[#0E1C4F]/10 text-[#0E1C4F] dark:bg-[#2C3C72] dark:text-[#F3EFE8]">
      Çıkış: {s.var}/{s.toplam}
    </span>
  );
};
