import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Item } from '../../types';
import { aileAgaci, type AileAgaci as AileAgaciVerisi, type AileAgaciKisisi } from '../../lib/aileAgaci';
import { adParcalari, agacCizgileri, kisiHarfi, type AgacOlcu } from '../../lib/soyAgaci';
import { maddeGorseli, siluetMi } from '../../lib/maddeGorseli';
import { useGorselSurumu } from '../../lib/gorselOnbellek';
import { soyDegeri } from './soyDegeri';

/**
 * Aile maddesinde "Kuşaklar" (24 Kasım, Kemal: B1 "Albüm"; kartlar A1 gibi büyük).
 * En eski kuşak üstte, eşler yan yana (çift çizgi), çocuklar ortalı altta.
 * Başka aileye geçiş uzun çizgiyle değil kartta kısa okla gösterilir
 * ("↗ Demir Ailesi"; basınca o aile açılır). Adı konmamış kişi yalnız soyadıyla,
 * önünde soluk "—" ile yazılır. Dar ekranda kuşak kuşak girintili liste olur.
 * Bu ekran kayda bir şey yazmaz.
 */

export const AILE_OLCU: AgacOlcu = { en: 206, boy: 132, araX: 20, araY: 46, esAra: 26 };

/** Geniş ekranda ağacın solundaki kuşak başlıkları sütununun eni (piksel) */
const KUSAK_SUTUNU = 76;

/** Onyılın Türkçe eki: 1890'lar, 1950'ler, 2000'ler */
export const onyil = (yil: number) => {
  const o = Math.floor(yil / 10) * 10;
  const ek: Record<number, string> = { 0: 'ler', 10: 'lar', 20: 'ler', 30: 'lar', 40: 'lar', 50: 'ler', 60: 'lar', 70: 'ler', 80: 'ler', 90: 'lar' };
  return `${o}'${ek[o % 100] ?? 'ler'}`;
};

/** Yıllar: "1951 –", "1928 – 1999" */
export const yilYazisi = (k: { yasamMetni?: string }) => (k.yasamMetni ? k.yasamMetni.replace(/\s*[–—-]\s*/, ' – ').trim() : '');

/** Kişinin adı: adsızda soluk "—" ve soyadı (Kemal, 24 Kasım: "[ad: Kemal]" görünmez) */
export const KisiAdi: React.FC<{ ad: string; className?: string }> = ({ ad, className }) => {
  const p = adParcalari(ad);
  return (
    <span className={className}>
      {p.adsiz && <span className="opacity-40 font-normal mr-1" title="Adı henüz konmadı (ad Kemal'in)">—</span>}
      {p.ad}
    </span>
  );
};

/**
 * Hayatta olmayanın görseli (2 Aralık, Kemal 15. not: "oradan bakıyoruz"): yalnız
 * sepya, hafif soluk. Künye, aile şeridi, kuşak kartları ve soy ağacı aynısını kullanır.
 */
export const SEPYA_FILTRE = 'grayscale(1) sepia(0.6) contrast(0.92) brightness(1.04)';
export const SEPYA = '[filter:grayscale(1)_sepia(0.6)_contrast(0.92)_brightness(1.04)] opacity-90';

/** Ayrılma eki: "Ercan Ailesi" → "Ercan Ailesi'nden", "Kaya" → "Kaya'dan", "Demir" → "Demir'den" */
export const dan = (ad: string) => {
  const s = ad.trim();
  if (!s) return '';
  const son = s.toLocaleLowerCase('tr');
  if (/ailesi$/.test(son)) return `${s}'nden`;
  const unlu = [...son].reverse().find(h => 'aıoueiöü'.includes(h));
  const ince = !!unlu && 'eiöü'.includes(unlu);
  const sert = /[fstkçşhp]$/.test(son);
  return `${s}'${sert ? 't' : 'd'}${ince ? 'en' : 'an'}`;
};

/** Çift yüzük: evlilikle gelen; üzerine gelince doğduğu aile ("Ercan Ailesi'nden evlilikle") */
export const EvlilikYuzugu: React.FC<{ aile?: string; className?: string }> = ({ aile, className = '' }) => {
  const yazi = aile ? `${dan(aile)} evlilikle` : 'Evlilikle';
  return (
    <span title={yazi} aria-label={yazi} role="img"
      className={`inline-flex items-center justify-center shrink-0 w-5 h-5 rounded-full bg-[#0E1C4F]/8 text-[#0E1C4F] dark:bg-[#ECECEA]/10 dark:text-[#ECECEA] ${className}`}>
      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
        <circle cx={9} cy={13} r={5.5} />
        <circle cx={15} cy={13} r={5.5} />
        <path d="M7.5 5.2 9 3.5l1.5 1.7" strokeWidth={1.6} strokeLinejoin="round" />
      </svg>
    </span>
  );
};

/** Portre dairesi: görsel, yoksa yüzsüz silüet; hayatta olmayanda yalnız sepya */
export const KisiPortresi: React.FC<{ gorsel?: string; ad: string; olmus?: boolean; boyut?: number; harf?: boolean }> = ({ gorsel, ad, olmus, boyut = 52, harf }) => (
  <span className={`relative shrink-0 rounded-full overflow-hidden grid place-items-center border-2 ${olmus ? 'border-[#B9A27E] bg-[#EFE6D4]' : 'border-[#0E1C4F]/85 dark:border-[#B8B6B2] bg-[#F3EFE8] dark:bg-[#3A3A3A]'}`}
    style={{ width: boyut, height: boyut }}>
    {gorsel ? (
      <img src={gorsel} alt="" className={`w-full h-full object-cover object-top ${olmus ? SEPYA : ''}`} />
    ) : harf ? (
      <span className="font-semibold text-[#0E1C4F] dark:text-[#ECECEA]" style={{ fontSize: boyut * 0.38 }}>{kisiHarfi(ad)}</span>
    ) : (
      <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden>
        <g className={olmus ? 'fill-[#8C7350]' : 'fill-[#0E1C4F] dark:fill-[#ECECEA]'} fillOpacity={0.28}>
          <circle cx={20} cy={16} r={7.2} />
          <ellipse cx={20} cy={37} rx={14} ry={11} />
        </g>
      </svg>
    )}
  </span>
);

/** Kişinin portresi (silüet yer tutucusu sayılmaz) */
export const portreBul = (i: Item | undefined, items: Item[]) => {
  const g = i ? maddeGorseli(i, items) : undefined;
  return g && !siluetMi(g) ? g : undefined;
};

/**
 * Kartın altındaki etiket: nereden geldi, nereye geçti. Evlilikle gelende yazı yok,
 * yerine yüzük simgesi (`EvlilikYuzugu`; 2 Aralık, Kemal 13. not).
 */
export const yerEtiketi = (k: AileAgaciKisisi): string => {
  if (k.yer === 'gelen') return '';
  if (k.yer === 'dogan') return k.dogumSoyadi ? `doğumda ${k.dogumSoyadi}` : 'bu aileden doğdu';
  return '';
};

/** Başka aileye kısa ok; basınca o aile açılır */
export const AileOku: React.FC<{ ad: string; onClick: () => void }> = ({ ad, onClick }) => (
  <button type="button" onClick={e => { e.stopPropagation(); onClick(); }}
    className="inline-flex items-center gap-0.5 max-w-full px-1.5 py-0.5 rounded-full text-[11px] leading-tight bg-[#F26B6F]/10 text-[#B4474B] dark:text-[#F26B6F] hover:bg-[#F26B6F]/20 cursor-pointer">
    <span aria-hidden>↗</span><span className="truncate">{ad}</span>
  </button>
);

const Kart: React.FC<{ k: AileAgaciKisisi; portre?: string; onNavigate: (id: string) => void; style?: React.CSSProperties; className?: string }> = ({ k, portre, onNavigate, style, className = '' }) => {
  const etiket = yerEtiketi(k);
  const yil = yilYazisi(k);
  return (
    <div role="link" tabIndex={0} aria-label={adParcalari(k.ad).ad} onClick={() => onNavigate(k.id)}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onNavigate(k.id); } }}
      style={style}
      className={`flex items-start gap-3 p-3 rounded-2xl border cursor-pointer outline-none text-left transition-colors
        ${k.olmus ? 'bg-[#FBF8F1] dark:bg-[#2E2E2E] border-[#D9CCB3] dark:border-[#525252]' : 'bg-white dark:bg-[#262626] border-[#E2D9CA] dark:border-[#3A3A3A]'}
        hover:border-[#F26B6F] focus-visible:border-[#F26B6F] ${className}`}>
      <KisiPortresi gorsel={portre} ad={k.ad} olmus={k.olmus} />
      <div className="min-w-0 flex-1">
        <div className="text-[15px] font-semibold leading-snug text-[#0E1C4F] dark:text-[#ECECEA] line-clamp-2"><KisiAdi ad={k.ad} /></div>
        {yil && <div className="text-[13px] text-[#4F4636] dark:text-[#D0CEC9] leading-snug">{yil}</div>}
        {k.rol && <div className="text-[12px] text-[#6A5E4C] dark:text-[#B8B6B2] leading-snug truncate">{k.rol.split(/[;(]/)[0].trim()}</div>}
        {(etiket || k.yer === 'gelen' || k.baglar.length > 0) && (
          <div className="mt-1 flex flex-wrap items-center gap-1">
            {k.yer === 'gelen' && <EvlilikYuzugu aile={k.geldigiAile} />}
            {etiket && <span className="px-1.5 py-0.5 rounded-full text-[11px] leading-tight bg-[#C99A2E]/15 text-[#6B5320] dark:text-[#E9CF8E]">{etiket}</span>}
            {k.baglar.map(b => <AileOku key={b.aileId} ad={b.ad} onClick={() => onNavigate(b.aileId)} />)}
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Boş kart (15 Aralık): bağın yolundaki, vikide maddesi olmayan kişi. Soluk "Adsız", altında küçük
 * tarif, portre yerine silüet; tıklanmaz.
 */
export const BosKart: React.FC<{ tarif: string; style?: React.CSSProperties; className?: string }> = ({ tarif, style, className = '' }) => (
  <div style={style} title={`Adsız · ${tarif} (vikide maddesi yok)`}
    className={`flex items-start gap-3 p-3 rounded-2xl border border-dashed border-[#CFC5B4] dark:border-[#525252] bg-[#FAF8F5] dark:bg-[#161616] ${className}`}>
    <span className="shrink-0 rounded-full overflow-hidden border-2 border-[#CFC5B4] dark:border-[#525252] bg-[#F3EFE8] dark:bg-[#3A3A3A]" style={{ width: 52, height: 52 }}>
      <img src="/viki/siluet-kisi.png" alt="" className="w-full h-full object-cover object-top opacity-60" />
    </span>
    <div className="min-w-0 flex-1">
      <div className="text-[15px] font-semibold leading-snug text-[#9A9080] dark:text-[#908E8A]">Adsız</div>
      <div className="text-[11.5px] leading-snug text-[#6A5E4C] dark:text-[#B8B6B2] line-clamp-3">{tarif}</div>
    </div>
  </div>
);

export const AileAgaci: React.FC<{ aile: Item; allItems: Item[]; onNavigate: (id: string) => void; agac?: AileAgaciVerisi }> = ({ aile, allItems, onNavigate, agac: verilen }) => {
  const gorselSurumu = useGorselSurumu();
  const kap = useRef<HTMLDivElement>(null);
  const [genislik, setGenislik] = useState(0);
  useEffect(() => {
    const el = kap.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setGenislik(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const o = AILE_OLCU;
  const agac = useMemo(() => verilen ?? aileAgaci(aile, allItems, soyDegeri, o), [verilen, aile, allItems, o]);
  // Ağaç sütuna sığmazsa biraz küçülür; çok küçülecekse (ya da telefonda) kuşak listesi olur.
  // Solda kuşak başlıkları için dar bir sütun ayrılır (10 Aralık, Kemal).
  const yerKalan = Math.max(0, genislik - KUSAK_SUTUNU);
  const olcek = yerKalan && agac.en > yerKalan ? yerKalan / agac.en : 1;
  const dar = genislik > 0 && (genislik < 520 || olcek < 0.74);
  const madde = useMemo(() => new Map(allItems.map(i => [i.id, i])), [allItems]);
  const portreler = useMemo(() => new Map([...agac.kisiler, ...(agac.ek || [])].map(k => [k.id, portreBul(madde.get(k.id), allItems)] as const)),
    [agac, madde, allItems, gorselSurumu]); // gorselSurumu: galeri görselleri çözülünce yenilenir
  const cizgiler = useMemo(() => agacCizgileri(agac.konum, agac.kenarlar, o), [agac, o]);

  // Kuşaklar (dar ekrandaki liste ve geniş ekrandaki kuşak başlıkları için)
  const kusaklar = useMemo(() => {
    const m = new Map<number, AileAgaciKisisi[]>();
    for (const k of [...agac.kisiler, ...(agac.ek || [])]) { const n = agac.kusak.get(k.id) ?? 0; m.set(n, [...(m.get(n) || []), k]); }
    return [...m.entries()].sort((a, b) => a[0] - b[0]).map(([n, l], sira) => {
      const yillar = l.map(k => k.yasam?.bas).filter((y): y is number => y !== undefined);
      const ys = l.map(k => agac.konum.get(k.id)?.y).filter((y): y is number => y !== undefined);
      return { n, sira, y: ys.length ? Math.min(...ys) : 0, kisiler: l.sort((a, b) => (agac.konum.get(a.id)?.x ?? 0) - (agac.konum.get(b.id)?.x ?? 0)), onyil: yillar.length ? onyil(Math.min(...yillar)) : '' };
    });
  }, [agac]);
  const esi = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const k of agac.kenarlar) if (k.tur === 'eşi') { m.set(k.a, [...(m.get(k.a) || []), k.b]); m.set(k.b, [...(m.get(k.b) || []), k.a]); }
    return m;
  }, [agac]);

  if (!agac.kisiler.length) {
    return (
      <section className="mb-8" ref={kap}>
        <h2 className="font-sans text-xl text-lacivert dark:text-[#ECECEA] mb-3 tracking-tight">Kuşaklar</h2>
        <p className="text-[13px] text-gri dark:text-bej/85">Henüz üye yok. Bir kişinin künyesinde "Aile" ya da "Soyadı" alanına bu ailenin adı yazılınca burada görünür.</p>
      </section>
    );
  }

  return (
    <section className="mb-8" ref={kap}>
      <h2 className="font-sans text-xl text-lacivert dark:text-[#ECECEA] mb-3 tracking-tight">Kuşaklar</h2>
      {dar ? (
        // Telefon: kuşak kuşak girintili liste; eşler tek kutuda "evli" ayracıyla
        <ol className="space-y-3">
          {kusaklar.map(g => {
            const gorulen = new Set<string>();
            return (
              <li key={g.n} style={{ marginLeft: Math.min(g.sira, 4) * 12 }} className={g.sira ? 'pl-3 border-l-2 border-[#0E1C4F]/70 dark:border-[#B8B6B2]/70' : ''}>
                <div className="mb-1.5 text-[11px] font-semibold tracking-[0.12em] uppercase text-[#6A5E4C] dark:text-[#B8B6B2]">
                  {g.sira + 1}. kuşak{g.onyil ? ` · ${g.onyil}` : ''}
                </div>
                <div className="space-y-2">
                  {g.kisiler.map(k => {
                    if (gorulen.has(k.id)) return null;
                    gorulen.add(k.id);
                    const eslar = (esi.get(k.id) || []).map(id => g.kisiler.find(x => x.id === id)).filter((x): x is AileAgaciKisisi => !!x && !gorulen.has(x.id));
                    eslar.forEach(e => gorulen.add(e.id));
                    if (!eslar.length) return <Kart key={k.id} k={k} portre={portreler.get(k.id)} onNavigate={onNavigate} />;
                    return (
                      <div key={k.id} className="rounded-2xl border border-[#E2D9CA] dark:border-[#3A3A3A] bg-[#FAF8F5] dark:bg-[#161616] p-1.5 space-y-1">
                        <Kart k={k} portre={portreler.get(k.id)} onNavigate={onNavigate} className="!border-transparent" />
                        {eslar.map(e => (
                          <React.Fragment key={e.id}>
                            <div className="flex items-center gap-2 px-3 text-[10px] tracking-[0.14em] uppercase text-[#6A5E4C] dark:text-[#B8B6B2]">
                              <span className="h-px flex-1 bg-[#CFC5B4] dark:bg-[#3A3A3A]" />evli<span className="h-px flex-1 bg-[#CFC5B4] dark:bg-[#3A3A3A]" />
                            </div>
                            <Kart k={e} portre={portreler.get(e.id)} onNavigate={onNavigate} className="!border-transparent" />
                          </React.Fragment>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="flex" style={{ height: agac.boy * olcek }}>
          {/* Kuşak başlıkları: her kuşak satırının hizasında "1. kuşak · 1890'lar" (hesaplanır) */}
          <div className="relative shrink-0" style={{ width: KUSAK_SUTUNU }}>
            {kusaklar.map(g => (
              <div key={g.n} className="absolute left-0 right-2 pt-2 border-t-2 border-[#0E1C4F]/70 dark:border-[#B8B6B2]/70" style={{ top: g.y * olcek }}>
                <div className="text-[11px] font-semibold tracking-[0.12em] uppercase leading-tight text-[#6A5E4C] dark:text-[#B8B6B2]">{g.sira + 1}. kuşak</div>
                {g.onyil && <div className="text-[11px] leading-tight text-[#6A5E4C]/80 dark:text-[#B8B6B2]">{g.onyil}</div>}
              </div>
            ))}
          </div>
          <div className="min-w-0 flex-1">
          <div className="relative mx-auto origin-top-left" style={{ width: agac.en, height: agac.boy, transform: olcek < 1 ? `scale(${olcek})` : undefined }}>
            <svg width={agac.en} height={agac.boy} className="absolute inset-0 overflow-visible" aria-hidden>
              {/* Öneri bağı (15 Aralık): kesik çizgi, üstünde küçük "öneri" */}
              {cizgiler.map(c => c.tur === 'eşi' ? (
                <g key={c.id}>
                  <path d={c.d} fill="none" className="stroke-[#0E1C4F] dark:stroke-[#B8B6B2]" strokeWidth={6} strokeDasharray={c.oneri ? '8 6' : undefined} />
                  <path d={c.d} fill="none" className="stroke-[#F3EFE8] dark:stroke-[#161616]" strokeWidth={2.2} strokeDasharray={c.oneri ? '8 6' : undefined} />
                </g>
              ) : (
                <path key={c.id} d={c.d} fill="none" className="stroke-[#0E1C4F] dark:stroke-[#B8B6B2]" strokeWidth={1.8}
                  strokeDasharray={c.oneri ? '8 6' : c.tur === 'kardeşi' ? '3 4' : undefined} />
              ))}
              {cizgiler.filter(c => c.oneri && c.etiket).map(c => (
                <g key={`o-${c.id}`} transform={`translate(${c.etiket!.x} ${c.etiket!.y})`}>
                  <rect x={-19} y={-8} width={38} height={16} rx={8} className="fill-[#F3EFE8] dark:fill-[#161616] stroke-[#F26B6F]" strokeWidth={1} strokeDasharray="3 2" />
                  <text textAnchor="middle" dy={3.5} fontSize={10} fontWeight={600} className="fill-[#F26B6F]">öneri</text>
                </g>
              ))}
            </svg>
            {[...agac.kisiler, ...(agac.ek || [])].map(k => {
              const p = agac.konum.get(k.id);
              if (!p) return null;
              return <Kart key={k.id} k={k} portre={portreler.get(k.id)} onNavigate={onNavigate}
                className="absolute" style={{ left: p.x, top: p.y, width: o.en, height: o.boy }} />;
            })}
            {(agac.bos || []).map(k => {
              const p = agac.konum.get(k.id);
              return p ? <BosKart key={k.id} tarif={k.tarif || ''} style={{ left: p.x, top: p.y, width: o.en, height: o.boy }} className="absolute" /> : null;
            })}
          </div>
          </div>
        </div>
      )}
      <p className="mt-2 text-[11px] text-gri dark:text-bej/85 leading-relaxed">
        En eski kuşak üstte; kuşak başlığı kuşağın sırasını ve en eski doğum yılının onyılını gösterir. Çift çizgi evli, dik çizgi çocuğu; yüzük evlilikle geleni gösterir (üzerine gelince doğduğu aile); sepya portreli soluk kart hayatta olmayan.
        ↗ başka bir aileye geçişi gösterir, basınca o aile açılır. Adı henüz konmamış kişi "— Soyadı" diye yazılır.
        Kesik çizgi ve "öneri" ajansın önerdiği bağ; kesik kenarlı "Adsız" kart vikide maddesi olmayan aradaki kişi.
      </p>
    </section>
  );
};
