import React, { useEffect, useMemo, useState } from 'react';
import { ExternalLink, FileText, Palette } from 'lucide-react';
import type { Item } from '../../types';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { gorselAdresi } from '../../lib/geceTuru';
import {
  duzYazi, farkVarMi, githubAdresi, gorselGruplari, type GorselGrubu, kkmMarkaGirdisi, markaIcinKit, markaKitiFarklari, markaKitiniOku,
  type KitGorseli, type KitMarkasi, type MarkaKiti,
} from '../../lib/markaKiti';
import { KisaListe } from '../kabuk/KisaListe';

/**
 * Marka kiti kutusu ve "Marka kiti farkları" kartı (15 Aralık 2026, Kemal: marka kitinin tek
 * kaynağı ajanstaki `marka-kiti/`). Kit ajansın deposundan bu tarayıcıdaki GitHub anahtarıyla
 * okunur (`lib/markaKiti.ts`); ikisi de salt okunur, KKM kayıtlarına hiçbir şey yazmaz.
 */

const KART = 'rounded-xl border border-[#CFC5B4] dark:border-[#3A3A3A] bg-[#FAF8F5] dark:bg-[#262626]';
const ETIKET = 'text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-[#6A5E4C] dark:text-[#B8B6B2]';
const YAZI = 'text-[#0E1C4F] dark:text-[#ECECEA]';
const IKINCIL = 'text-[#6A5E4C] dark:text-[#B8B6B2]';

type KitDurumu =
  | { durum: 'anahtarYok' }
  | { durum: 'yukleniyor' }
  | { durum: 'yok' }
  | { durum: 'hata'; hata: string }
  | { durum: 'hazir'; kit: MarkaKiti; anahtar: string };

/** Kiti bir kez okur (ajans okuması zaten paylaşılan, kısa önbellekli) */
export function useMarkaKiti(): KitDurumu {
  const anahtar = anahtariOku();
  const [d, setD] = useState<KitDurumu>(anahtar ? { durum: 'yukleniyor' } : { durum: 'anahtarYok' });
  useEffect(() => {
    if (!anahtar) { setD({ durum: 'anahtarYok' }); return; }
    let iptal = false;
    setD({ durum: 'yukleniyor' });
    markaKitiniOku(anahtar)
      .then(kit => { if (!iptal) setD(kit ? { durum: 'hazir', kit, anahtar } : { durum: 'yok' }); })
      .catch(e => { if (!iptal) setD({ durum: 'hata', hata: e instanceof Error ? e.message : String(e) }); });
    return () => { iptal = true; };
  }, [anahtar]);
  return d;
}

/** Açık renkli (krem, beyaz, ters) çizim koyu zeminde görünür */
const koyuZeminMi = (g: KitGorseli) => /(^|-)(ters|krem|beyaz)(-|$)/.test(g.varyant || '');

const varyantAdi = (v: string | null) => (v ? v.replace(/seffaf/g, 'şeffaf').replace(/murekkep/g, 'mürekkep').replace(/yesil/g, 'yeşil').replace(/-/g, ' ') : '');

/** Tek logo / ikon: önizleme, ad, varyant, öneri rozeti; basınca asıl dosya GitHub'da açılır */
const GorselKutusu: React.FC<{ grup: GorselGrubu; adresAl: (yol: string) => Promise<string> }> = ({ grup, adresAl }) => {
  const g = grup.ana;
  const [src, setSrc] = useState<string | null>(null);
  const [hata, setHata] = useState(false);
  useEffect(() => {
    let iptal = false;
    setSrc(null); setHata(false);
    adresAl(g.onizleme || g.yol).then(a => { if (!iptal) setSrc(a); }).catch(() => { if (!iptal) setHata(true); });
    return () => { iptal = true; };
  }, [g.yol, g.onizleme, adresAl]);
  const olcu = g.genislik && g.yukseklik ? ` · ${g.genislik}×${g.yukseklik} px` : '';
  return (
    <div className="min-w-0">
      <a href={githubAdresi(g.yol)} target="_blank" rel="noopener noreferrer" title={`${g.yol}${olcu}`}
        className={`group relative aspect-square rounded-lg border border-[#E6DFD3] dark:border-[#3A3A3A] flex items-center justify-center overflow-hidden hover:border-[#F26B6F] cursor-pointer ${koyuZeminMi(g) ? 'bg-[#0E1C4F]' : 'bg-[#F3EFE8]'}`}>
        {src
          ? <img src={src} alt={`${g.ad} ${varyantAdi(g.varyant)}`} className="max-w-[86%] max-h-[86%] object-contain" />
          : <span className="text-[9px] text-[#6A5E4C]">{hata ? 'açılamadı' : '…'}</span>}
        {g.durum === 'oneri' && (
          <span className="absolute top-1 left-1 px-1 rounded bg-[#F26B6F] text-[#0E1C4F] dark:text-[#1C1C1C] text-[8px] font-bold uppercase tracking-wide">Öneri</span>
        )}
      </a>
      <p className={`mt-0.5 text-[10px] leading-tight break-words line-clamp-2 ${YAZI}`}>{g.ad}</p>
      <p className={`text-[9px] leading-tight ${IKINCIL}`}>
        {varyantAdi(g.varyant)}{g.varyant ? ' · ' : ''}
        {grup.dosyalar.map((d, n) => (
          <React.Fragment key={d.yol}>
            {n > 0 && ' '}
            <a href={githubAdresi(d.yol)} target="_blank" rel="noopener noreferrer" className="underline decoration-[#6A5E4C]/30 underline-offset-2 hover:text-[#F26B6F]">{d.bicim.toUpperCase()}</a>
          </React.Fragment>
        ))}
      </p>
    </div>
  );
};

const GorselIzgarasi: React.FC<{ baslik: string; liste: KitGorseli[]; adresAl: (yol: string) => Promise<string> }> = ({ baslik, liste, adresAl }) => {
  const gruplar = useMemo(() => gorselGruplari(liste), [liste]);
  return (
    <div>
      <p className={`${ETIKET} mb-1`}>{baslik} · {gruplar.length}</p>
      {gruplar.length
        ? <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-2">{gruplar.map(gr => <GorselKutusu key={gr.anahtar} grup={gr} adresAl={adresAl} />)}</div>
        : <p className={`text-[12px] ${IKINCIL}`}>Kitte yok.</p>}
    </div>
  );
};

/** Kitteki bir markanın görünümü (yalnız gösterir) */
export const MarkaKitiGorunumu: React.FC<{ m: KitMarkasi; adresAl: (yol: string) => Promise<string> }> = ({ m, adresAl }) => {
  const renkler = useMemo(() => {
    const gorulen = new Set<string>();
    return m.renkler.filter(r => (gorulen.has(r.hex) ? false : (gorulen.add(r.hex), true)));
  }, [m.renkler]);
  return (
    <section className={`${KART} p-3 space-y-3 font-sans`}>
      <div className="flex items-start gap-2">
        <Palette className="w-4 h-4 mt-0.5 shrink-0 text-[#F26B6F]" />
        <div className="flex-1 min-w-0">
          <p className={ETIKET}>Marka kiti · ajans</p>
          <p className={`text-[13px] font-semibold ${YAZI}`}>{m.ad || m.klasor}{m.tur && <span className={`ml-1.5 text-[11px] font-normal ${IKINCIL}`}>{m.tur}</span>}</p>
          {m.not && <p className={`mt-0.5 text-[12px] leading-snug ${IKINCIL}`}>{duzYazi(m.not)}</p>}
        </div>
      </div>
      <GorselIzgarasi baslik="Logolar" liste={m.logolar} adresAl={adresAl} />
      <GorselIzgarasi baslik="İkonlar" liste={m.ikonlar} adresAl={adresAl} />
      <div>
        <p className={`${ETIKET} mb-1`}>Renkler</p>
        {renkler.length ? (
          <div className="flex flex-wrap gap-1.5">
            {renkler.map(r => (
              <span key={r.hex} title={r.grup || ''} className={`inline-flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-lg border border-[#E6DFD3] dark:border-[#3A3A3A] text-[11px] ${YAZI}`}>
                <span className="w-4 h-4 rounded border border-black/10" style={{ backgroundColor: r.hex }} />
                <span className="font-mono">{r.hex}</span>
                {r.ad && <span className={IKINCIL}>{r.ad}</span>}
              </span>
            ))}
          </div>
        ) : <p className={`text-[12px] ${IKINCIL}`}>Kitte yok.</p>}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <p className={`text-[12px] ${YAZI}`}><span className={ETIKET}>Yazı tipi</span> <span className="ml-1">{m.yaziTipi || 'kayıt yok'}</span></p>
        {m.brandBoard && (
          <a href={githubAdresi(m.brandBoard)} target="_blank" rel="noopener noreferrer"
            className={`ml-auto inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#CFC5B4] dark:border-[#3A3A3A] text-[11px] font-semibold hover:border-[#F26B6F] ${YAZI}`}>
            <FileText className="w-3.5 h-3.5" /> Brand board <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>
    </section>
  );
};

/** Marka ve merch'te seçili markanın kiti; kayıt adı kitte yoksa tek satır */
export const MarkaKitiKutusu: React.FC<{ baslik: string; ekAdlar?: string[] }> = ({ baslik, ekAdlar = [] }) => {
  const d = useMarkaKiti();
  const anahtar = d.durum === 'hazir' ? d.anahtar : '';
  const adresAl = React.useCallback((yol: string) => gorselAdresi(anahtar, 'main', yol), [anahtar]);
  const ekler = ekAdlar.join('\u0000');
  const m = useMemo(() => (d.durum === 'hazir' ? markaIcinKit(d.kit, baslik, ekler ? ekler.split('\u0000') : []) : null), [d, baslik, ekler]);
  const satir = (metin: string) => (
    <p className={`${KART} px-3 py-2 text-[12px] ${IKINCIL}`}><span className={ETIKET}>Marka kiti</span> <span className="ml-1">{metin}</span></p>
  );
  if (d.durum === 'anahtarYok') return satir('GitHub bağlantısı yok. Anahtar Ajanlar ve otomasyonlar → Ajans bağlantısı\'nda bir kez girilir.');
  if (d.durum === 'yukleniyor') return satir('Okunuyor…');
  if (d.durum === 'yok') return satir('Ajansın deposunda kit dizini (marka-kiti/kit.json) henüz yok.');
  if (d.durum === 'hata') return satir(`Okunamadı: ${d.hata}`);
  if (!m) return satir(`Bu marka için kitte klasör yok (Durum → Eksikler → Marka kiti farkları).`);
  return <MarkaKitiGorunumu m={m} adresAl={adresAl} />;
};

const SATIR = `text-[12px] ${YAZI}`;

/** Durum → Eksikler: kit ile KKM'nin farkları; yalnız fark varken görünür, düğmesi yok */
export const MarkaKitiFarklariKarti: React.FC<{ items: Item[] }> = ({ items }) => {
  const d = useMarkaKiti();
  const farklar = useMemo(() => {
    if (d.durum !== 'hazir') return null;
    const { kartlar, oyunlar } = kkmMarkaGirdisi(items);
    return markaKitiFarklari(d.kit, kartlar, oyunlar);
  }, [d, items]);
  if (!farklar || !farkVarMi(farklar)) return null;
  return <MarkaKitiFarklariGorunumu f={farklar} />;
};

export const MarkaKitiFarklariGorunumu: React.FC<{ f: ReturnType<typeof markaKitiFarklari> }> = ({ f }) => (
  <div className="mb-2.5 px-4 py-3 rounded-xl border border-[#F26B6F]/40 bg-[#FAF8F5] dark:bg-[#262626] font-sans">
    <div className="flex items-start gap-3">
      <Palette className="w-4 h-4 mt-0.5 shrink-0 text-[#D6484C] dark:text-[#F26B6F]" />
      <div className="flex-1 min-w-0 space-y-2">
        <div>
          <p className={`text-[13px] font-semibold ${YAZI}`}>Marka kiti farkları</p>
          <p className={`mt-0.5 text-[12px] ${IKINCIL}`}>Ajansın marka kiti (tek kaynak) ile KKM'deki marka kartları ve oyun kayıtları karşılaştırıldı. Yalnız listeler; hiçbir kayda yazmaz.</p>
        </div>
        {f.kayitsizKitler.length > 0 && (
          <div>
            <p className={ETIKET}>Kitte var, KKM'de kaydı yok · {f.kayitsizKitler.length}</p>
            <KisaListe className="mt-1 space-y-0.5">
              {f.kayitsizKitler.map(m => (
                <li key={m.klasor} className={SATIR}>{m.ad || m.klasor}<span className={IKINCIL}> · {m.tur || 'tür yok'} · {m.klasor}/</span></li>
              ))}
            </KisaListe>
          </div>
        )}
        {f.kitsizKartlar.length > 0 && (
          <div>
            <p className={ETIKET}>KKM'de var, kitte klasörü yok · {f.kitsizKartlar.length}</p>
            <KisaListe className="mt-1 space-y-0.5">
              {f.kitsizKartlar.map(k => (
                <li key={k.id} className={SATIR}>{k.baslik}<span className={IKINCIL}> · {k.tur}</span></li>
              ))}
            </KisaListe>
          </div>
        )}
        {f.eslesenler.length > 0 && (
          <div>
            <p className={ETIKET}>Eşleşen markalarda fark · {f.eslesenler.length}</p>
            <ul className="mt-1 space-y-1.5">
              {f.eslesenler.map(e => (
                <li key={`${e.kit.klasor}-${e.kayit.id}`}>
                  <p className={`${SATIR} font-semibold`}>{e.kayit.baslik}<span className={`font-normal ${IKINCIL}`}> ↔ {e.kit.klasor}/</span></p>
                  <KisaListe className="mt-0.5 space-y-0.5 pl-3 list-disc" sinir={4}>
                    {e.satirlar.map(s => <li key={s} className={SATIR}>{s}</li>)}
                  </KisaListe>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  </div>
);
