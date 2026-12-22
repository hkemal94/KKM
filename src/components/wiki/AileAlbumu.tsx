import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Item } from '../../types';
import { bagliAileler, type AileAgaci as AileAgaciVerisi, type AileAgaciKisisi } from '../../lib/aileAgaci';
import { adiCoz } from '../../lib/alanSablonu';
import { maddeGorseli, siluetMi } from '../../lib/maddeGorseli';
import { useGorselSurumu } from '../../lib/gorselOnbellek';
import { AileOku, EvlilikYuzugu, KisiAdi, KisiPortresi, portreBul, SEPYA, yilYazisi } from './AileAgaci';
import { dogumOlum } from '../../lib/kisiSayfasi';
import { figurSiniriBul, SILUET_ORANI, seritBoyu, seritOlcegi, tamBoyGorseli, VARSAYILAN_FIGUR, type FigurSiniri } from '../../lib/aileSeridi';
import { soyDegeri } from './soyDegeri';

/**
 * Aile maddesi "Albüm" (24 Kasım, Kemal B1'i seçti):
 *  - üstte tam genişlik aile şeridi (2 Aralık, Kemal 12. not): üyeler aynı ölçekte,
 *    tam boy, ayakları aynı çizgide; en eski solda, çizimi olmayana ölçekli silüet,
 *    hayatta olmayan sepya
 *  - sağda kartlar: Yaşadığı yer, Aile evi, Evlilikle gelenler (yüzük simgesiyle;
 *    eski soyadı yazılmaz, 2 Aralık), Bu aileden
 *    doğanlar (başka soyadıyla), Bağlı aileler (10 Aralık, Kemal: evlilik ve doğum yoluyla
 *    bağlanan aileler ve bağı kuran kişi; maddesi olmayan aile düz yazı), Üyelerin bağlı yerleri.
 * Hepsi künyelerden ve bağlardan ekranda hesaplanır; metin yazılmaz, kayda
 * bir şey yazılmaz. Bilgi yoksa kart çıkmaz.
 */

/** Ölçülen çizimlerin figür sınırları (aynı adres bir kez ölçülür; yalnız bellekte) */
const figurOnbellegi = new Map<string, FigurSiniri>();

/**
 * Çizimdeki figürün sınırları: görsel yüklenince bir kez ölçülür (kâğıt zemin dışı);
 * ölçülene ya da ölçülemezse ortalama çerçeve. Yalnız ekranda.
 */
function useFigurSiniri(src: string | undefined): FigurSiniri {
  const [, yenile] = useState(0);
  useEffect(() => {
    if (!src || figurOnbellegi.has(src)) return;
    let iptal = false;
    const img = new Image();
    img.onload = () => {
      try {
        const en = 120, boy = Math.max(2, Math.round(en * img.naturalHeight / Math.max(1, img.naturalWidth)));
        const c = document.createElement('canvas');
        c.width = en; c.height = boy;
        const ctx = c.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, en, boy);
        const s = figurSiniriBul(ctx.getImageData(0, 0, en, boy).data, en, boy, 1);
        figurOnbellegi.set(src, s || VARSAYILAN_FIGUR);
      } catch {
        figurOnbellegi.set(src, VARSAYILAN_FIGUR);
      }
      if (!iptal) yenile(n => n + 1);
    };
    img.src = src;
    return () => { iptal = true; };
  }, [src]);
  return (src && figurOnbellegi.get(src)) || VARSAYILAN_FIGUR;
}

/** Sade, kurgusuz insan silüeti (60×150; baş üstü ve ayak tabanı çerçevenin kenarında) */
const Siluet: React.FC<{ olmus?: boolean; boy: number }> = ({ olmus, boy }) => (
  <svg viewBox="0 0 60 150" style={{ height: boy, width: boy * SILUET_ORANI }} className="block" aria-hidden>
    <g className={olmus ? 'fill-[#9C8160]' : 'fill-[#0E1C4F] dark:fill-[#B8B6B2]'} fillOpacity={olmus ? 0.45 : 0.2}>
      <circle cx={30} cy={13} r={12} />
      <path d="M14 33 Q30 27 46 33 L50 86 L43 87 L41 150 L32 150 L30 96 L28 150 L19 150 L17 87 L10 86 Z" />
    </g>
  </svg>
);

/** Tam boy çizim: figür kırpılıp `boy` piksel yüksekliğe getirilir, ayak tabanı kutunun altında */
const TamBoyCizim: React.FC<{ src: string; boy: number; olmus: boolean }> = ({ src, boy, olmus }) => {
  const f = useFigurSiniri(src);
  const gorselBoyu = boy / Math.max(0.05, f.alt - f.ust);
  // Tam boy çizimler 1:2 (600×1200); ölçü gelmeden de en bu orana göre
  const gorselEni = gorselBoyu / 2;
  const en = gorselEni * (f.sag - f.sol);
  return (
    <div className="relative overflow-hidden" style={{ height: boy, width: en }}>
      <img src={src} alt="" draggable={false}
        className={`absolute max-w-none ${olmus ? SEPYA : ''}`}
        style={{ height: gorselBoyu, width: gorselEni, top: -f.ust * gorselBoyu, left: -f.sol * gorselEni }} />
    </div>
  );
};

const SUTUN_EN_AZ = 76;
/** Figürün eni / boyu: tam boy çizimlerde figür boyunun en çok 0,375'i (ölçüldü: 0,3–0,37), silüette 0,4 */
const oran = (gorsel: string | undefined) => (gorsel ? 0.375 : SILUET_ORANI);
const ARALIK = 12;
/** Tam boy çizimlerin kâğıt rengi: şerit aynı zeminde, çizimin kenarı görünmez (iki modda da) */
const KAGIT = '#F5EFDF';
/** Geniş ekranda en büyük ölçek (piksel / cm) ve telefonda sabit ölçek */
const OLCEK_EN_COK = 1.35;
const OLCEK_TELEFON = 1;
const TELEFON_GENISLIGI = 640;

/**
 * Üstteki aile şeridi (2 Aralık, Kemal, 12. not): üyeler aynı ölçekte, tam boy,
 * ayakları aynı çizgide, en eski solda. Boy künyedeki "Boy (cm)"dan; boşsa varsayılan
 * (`lib/aileSeridi.ts`, DENEME). Çizimi olmayana ölçekli silüet. Altta ad ve doğum yılı.
 * Telefonda yatay kaydırılır; geniş ekranda şerit sığacak kadar küçülür.
 */
export const AileBandi: React.FC<{ agac: AileAgaciVerisi; allItems: Item[]; onNavigate: (id: string) => void }> = ({ agac, allItems, onNavigate }) => {
  const gorselSurumu = useGorselSurumu();
  const madde = useMemo(() => new Map(allItems.map(i => [i.id, i])), [allItems]);
  const kutu = useRef<HTMLDivElement>(null);
  const [genislik, setGenislik] = useState(0);
  useEffect(() => {
    const el = kutu.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const g = new ResizeObserver(e => setGenislik(e[0]?.contentRect.width || 0));
    g.observe(el);
    return () => g.disconnect();
  }, [agac.kisiler.length > 0]);
  const figurler = useMemo(() => {
    const yil = new Date().getFullYear();
    return [...agac.kisiler].sort((a, b) => {
      const da = a.yasam?.bas, db = b.yasam?.bas;
      if (da !== undefined && db !== undefined && da !== db) return da - db;
      if (da === undefined && db !== undefined) return 1;
      if (db === undefined && da !== undefined) return -1;
      return (agac.kusak.get(a.id) ?? 0) - (agac.kusak.get(b.id) ?? 0) || a.ad.localeCompare(b.ad, 'tr');
    }).map(k => {
      const i = madde.get(k.id);
      const dogum = i ? dogumOlum(soyDegeri(i, 'dogumYili'), '').dogum : '';
      return {
        k,
        gorsel: tamBoyGorseli(i?.images),
        boy: seritBoyu(i ? soyDegeri(i, 'boyCm') : '', k.yasam?.bas, k.olmus, yil),
        dogum
      };
    });
  }, [agac, madde, gorselSurumu]);
  if (!figurler.length) return null;
  const telefon = !genislik || genislik < TELEFON_GENISLIGI;
  const olcek = telefon ? OLCEK_TELEFON
    : seritOlcegi(figurler.map(f => f.boy.cm), figurler.map(f => oran(f.gorsel)), genislik - 40 - ARALIK * figurler.length, 0, SUTUN_EN_AZ - ARALIK, OLCEK_EN_COK);
  const enUzun = Math.max(...figurler.map(f => Math.round(f.boy.cm * olcek)));
  return (
    <figure className="mb-6 rounded-3xl border border-[#E2D9CA] dark:border-[#3A3A3A] overflow-hidden m-0" style={{ background: KAGIT }}>
      <div ref={kutu} className="overflow-x-auto">
        {/* Sığarsa ortada, sığmazsa baştan başlayıp yatay kayar */}
        <div className="flex w-max mx-auto px-5 pt-5 pb-3">
          {figurler.map(({ k, gorsel, boy, dogum }) => {
            const px = Math.round(boy.cm * olcek);
            return (
              <button key={k.id} type="button" onClick={() => onNavigate(k.id)}
                title={boy.kaynak === 'varsayilan' ? `${k.ad} · boyu künyede yazılı değil` : `${k.ad} · ${boy.cm} cm`}
                className="group flex flex-col items-center text-center cursor-pointer"
                style={{ width: Math.max(SUTUN_EN_AZ, Math.round(px * oran(gorsel)) + ARALIK) }}>
                {/* Figür: ayak tabanı zemin çizgisinde (çizgi sütunlar boyunca kesintisiz) */}
                <div className="flex items-end justify-center w-full border-b-2 border-[#CDBFA6]" style={{ height: enUzun, paddingLeft: ARALIK / 2, paddingRight: ARALIK / 2 }}>
                  {gorsel ? <TamBoyCizim src={gorsel} boy={px} olmus={k.olmus} /> : <Siluet olmus={k.olmus} boy={px} />}
                </div>
                <span className="mt-2 px-1 text-[13px] sm:text-[14px] font-semibold leading-tight text-[#0E1C4F] group-hover:text-[#B4474B] line-clamp-2"><KisiAdi ad={k.ad} /></span>
                <span className="text-[11.5px] sm:text-[12px] text-[#6A5E4C] leading-tight min-h-[1.2em]">{dogum}</span>
              </button>
            );
          })}
        </div>
      </div>
      <figcaption className="sr-only">Aile, aynı ölçekte tam boy; en eski solda</figcaption>
    </figure>
  );
};

const KART = 'rounded-2xl border border-[#E2D9CA] dark:border-[#3A3A3A] bg-white dark:bg-[#262626] overflow-hidden';
const BASLIK = 'text-[10.5px] font-semibold tracking-[0.16em] uppercase text-[#6A5E4C] dark:text-[#B8B6B2]';
const YER_TURLERI = new Set(['yer', 'cadde', 'meydan', 'yer_adi', 'ada']);
const KISI = new Set(['kisi', 'karakter']);

/** Sağdaki kartlar */
export const AileYanKartlari: React.FC<{ aile: Item; agac: AileAgaciVerisi; allItems: Item[]; onNavigate: (id: string) => void }> = ({ aile, agac, allItems, onNavigate }) => {
  const gorselSurumu = useGorselSurumu();
  const madde = useMemo(() => new Map(allItems.map(i => [i.id, i])), [allItems]);
  const canli = useMemo(() => allItems.filter(i => !i.archived && !i.isProposal), [allItems]);

  /** Yaşadığı yer: ailenin "Mahalle"si; yoksa üyelerin künyesinde en çok geçen mahalle */
  const yer = useMemo(() => {
    const kendi = String(aile.metadata?.region || '').trim();
    const yerler = canli.filter(i => YER_TURLERI.has(i.type));
    if (kendi) return { ad: kendi, madde: adiCoz(kendi, yerler), kaynak: 'aile' as const };
    const sayim = new Map<string, number>();
    for (const k of agac.kisiler) {
      if (k.yer !== 'uye' && k.yer !== 'gelen') continue;
      const r = String(madde.get(k.id)?.metadata?.region || '').trim();
      if (r) sayim.set(r, (sayim.get(r) || 0) + 1);
    }
    const en = [...sayim.entries()].sort((a, b) => b[1] - a[1])[0];
    return en ? { ad: en[0], madde: adiCoz(en[0], yerler), kaynak: 'uyeler' as const } : null;
  }, [aile, canli, agac, madde]);
  const yerGorseli = useMemo(() => {
    const g = yer?.madde ? maddeGorseli(yer.madde, allItems) : undefined;
    return g && !siluetMi(g) ? g : undefined;
  }, [yer, allItems, gorselSurumu]);

  /** Aile evi: üyelerin künyesindeki "Evi" */
  const evler = useMemo(() => {
    const gorulen = new Set<string>();
    return agac.kisiler.filter(k => k.yer === 'uye' || k.yer === 'gelen')
      .map(k => ({ k, ev: soyDegeri(madde.get(k.id)!, 'evi').trim() }))
      .filter(x => x.ev && !gorulen.has(x.ev.toLocaleLowerCase('tr')) && !!gorulen.add(x.ev.toLocaleLowerCase('tr')))
      // Önce hayatta olan, ailenin soyadını taşıyan üye; en çok ayrıntı veren önde; en çok iki satır
      .sort((a, b) => Number(a.k.olmus) - Number(b.k.olmus) || Number(a.k.yer !== 'uye') - Number(b.k.yer !== 'uye') || b.ev.length - a.ev.length)
      .slice(0, 2);
  }, [agac, madde]);

  const gelenler = agac.kisiler.filter(k => k.yer === 'gelen');
  const doganlar = agac.kisiler.filter(k => k.yer === 'dogan' || k.yer === 'soy');
  const bagli = useMemo(() => bagliAileler(aile, agac, soyDegeri, allItems), [aile, agac, allItems]);

  /** Üyelerin bağlı yerleri: kişilerin mekân, dükkân, kulüp ve markaya bağları ile "Çalıştığı yer" */
  const bagliYerler = useMemo(() => {
    const m = new Map<string, { i: Item; kim: Set<string> }>();
    const ekle = (i: Item | null | undefined, kim: string) => {
      if (!i || i.archived || i.isProposal || KISI.has(i.type) || i.type === 'aile' || YER_TURLERI.has(i.type) || i.id === aile.id) return;
      if (!m.has(i.id)) m.set(i.id, { i, kim: new Set() });
      m.get(i.id)!.kim.add(kim);
    };
    for (const k of agac.kisiler) {
      const i = madde.get(k.id);
      if (!i) continue;
      for (const r of (i.metadata?.relations as Array<{ targetId?: string; isProposal?: boolean }> | undefined) || []) {
        if (r?.targetId && !r.isProposal) ekle(madde.get(r.targetId), k.id);
      }
      const is = soyDegeri(i, 'workplace').replace(/\s*\(.*\)\s*$/, '').trim();
      if (is) ekle(adiCoz(is, canli.filter(x => !KISI.has(x.type))), k.id);
    }
    return [...m.values()].sort((a, b) => b.kim.size - a.kim.size || a.i.title.localeCompare(b.i.title, 'tr')).slice(0, 5);
  }, [agac, madde, canli, aile.id]);
  const kisiAdi = (id: string) => agac.kisiler.find(k => k.id === id)?.ad || '';

  const kisiSatiri = (k: AileAgaciKisisi, alt: string) => (
    <li key={k.id} className="flex items-center gap-2.5 py-2 first:pt-0 last:pb-0">
      <button type="button" onClick={() => onNavigate(k.id)} className="shrink-0 cursor-pointer" aria-label={k.ad}>
        <KisiPortresi gorsel={portreBul(madde.get(k.id), allItems)} ad={k.ad} olmus={k.olmus} boyut={38} />
      </button>
      <div className="min-w-0 flex-1">
        <button type="button" onClick={() => onNavigate(k.id)} className="block text-left text-[14px] font-medium leading-snug text-[#0E1C4F] dark:text-[#ECECEA] hover:text-[#B4474B] cursor-pointer">
          <KisiAdi ad={k.ad} />
        </button>
        <div className="flex items-center gap-1.5 text-[12px] text-[#6A5E4C] dark:text-[#B8B6B2] leading-snug">
          {k.yer === 'gelen' && <EvlilikYuzugu aile={k.geldigiAile} />}
          {alt && <span>{alt}</span>}
        </div>
        {k.baglar.length > 0 && <div className="mt-0.5 flex flex-wrap gap-1">{k.baglar.map(b => <AileOku key={b.aileId} ad={b.ad} onClick={() => onNavigate(b.aileId)} />)}</div>}
      </div>
    </li>
  );

  return (
    <div className="space-y-3 mt-3">
      {yer && (
        <div className={KART}>
          {yerGorseli && (
            <button type="button" onClick={() => yer.madde && onNavigate(yer.madde.id)} className="block w-full cursor-pointer" aria-label={yer.ad}>
              <img src={yerGorseli} alt="" className="block w-full h-32 object-cover" />
            </button>
          )}
          <div className="px-4 py-3">
            <div className={BASLIK}>Yaşadığı yer</div>
            {yer.madde ? (
              <button type="button" onClick={() => onNavigate(yer.madde!.id)} className="text-left text-[16px] font-semibold text-[#0E1C4F] dark:text-[#ECECEA] hover:text-[#B4474B] cursor-pointer">{yer.ad}</button>
            ) : <div className="text-[16px] font-semibold text-[#0E1C4F] dark:text-[#ECECEA]">{yer.ad}</div>}
            <div className="text-[12px] text-[#6A5E4C] dark:text-[#B8B6B2]">{yer.kaynak === 'aile' ? 'Ailenin künyesinden' : 'Üyelerin künyesinden'}</div>
          </div>
        </div>
      )}
      {evler.length > 0 && (
        <div className={`${KART} px-4 py-3`}>
          <div className={BASLIK}>Aile evi</div>
          <ul className="mt-1.5 space-y-1.5">
            {evler.map(({ k, ev }) => (
              <li key={k.id} className="text-[13px] leading-snug text-[#0E1C4F] dark:text-[#ECECEA]">
                {ev}
                <span className="block text-[11.5px] text-[#6A5E4C] dark:text-[#B8B6B2]">künyeden: <KisiAdi ad={k.ad} /></span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {gelenler.length > 0 && (
        <div className={`${KART} px-4 py-3`}>
          <div className={`${BASLIK} mb-2`}>Evlilikle gelenler</div>
          <ul className="divide-y divide-[#EFE8DC] dark:divide-[#3A3A3A]">
            {gelenler.map(k => kisiSatiri(k, yilYazisi(k)))}
          </ul>
        </div>
      )}
      {doganlar.length > 0 && (
        <div className={`${KART} px-4 py-3`}>
          <div className={`${BASLIK} mb-2`}>Bu aileden doğanlar · başka soyadıyla</div>
          <ul className="divide-y divide-[#EFE8DC] dark:divide-[#3A3A3A]">
            {doganlar.map(k => kisiSatiri(k, [k.yer === 'soy' ? 'torunu' : k.dogumSoyadi ? `doğumda ${k.dogumSoyadi}` : '', yilYazisi(k)].filter(Boolean).join(' · ')))}
          </ul>
        </div>
      )}
      {bagli.length > 0 && (
        <div className={`${KART} px-4 py-3`}>
          <div className={`${BASLIK} mb-2`}>Bağlı aileler</div>
          <ul className="divide-y divide-[#EFE8DC] dark:divide-[#3A3A3A]">
            {bagli.map(b => (
              <li key={b.aileId || b.ad} className="py-2 first:pt-0 last:pb-0">
                {b.aileId ? (
                  <button type="button" onClick={() => onNavigate(b.aileId!)} className="text-left text-[14px] font-medium leading-snug text-[#0E1C4F] dark:text-[#ECECEA] hover:text-[#B4474B] cursor-pointer">{b.ad}</button>
                ) : (
                  <div className="text-[14px] font-medium leading-snug text-[#4F4636] dark:text-[#D0CEC9]" title="Vikide bu ailenin maddesi yok">{b.ad}</div>
                )}
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px] text-[#6A5E4C] dark:text-[#B8B6B2] leading-snug">
                  {b.kisiler.map((k, n) => (
                    <React.Fragment key={k.id}>
                      {n > 0 && <span aria-hidden>·</span>}
                      <button type="button" onClick={() => onNavigate(k.id)} className="hover:text-[#B4474B] cursor-pointer"><KisiAdi ad={k.ad} /></button>
                      <span className="opacity-80">({k.yol === 'evlilik' ? 'evlilikle geldi' : 'bu aileden doğdu'})</span>
                    </React.Fragment>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {bagliYerler.length > 0 && (
        <div className={`${KART} px-4 py-3`}>
          <div className={`${BASLIK} mb-2`}>Üyelerin bağlı yerleri</div>
          <ul className="space-y-2">
            {bagliYerler.map(({ i, kim }) => {
              const g = maddeGorseli(i, allItems);
              return (
                <li key={i.id}>
                  <button type="button" onClick={() => onNavigate(i.id)} className="w-full flex items-center gap-2.5 text-left cursor-pointer group">
                    {g && !siluetMi(g)
                      ? <img src={g} alt="" className="w-11 h-11 rounded-lg object-cover shrink-0 border border-[#E2D9CA] dark:border-[#3A3A3A]" />
                      : <span className="w-11 h-11 rounded-lg shrink-0 bg-[#F3EFE8] dark:bg-[#3A3A3A]" />}
                    <span className="min-w-0">
                      <span className="block text-[14px] font-medium leading-snug text-[#0E1C4F] dark:text-[#ECECEA] group-hover:text-[#B4474B]">{i.title}</span>
                      <span className="block text-[11.5px] text-[#6A5E4C] dark:text-[#B8B6B2] leading-snug">
                        {[...kim].map((id, n) => <React.Fragment key={id}>{n ? ', ' : ''}<KisiAdi ad={kisiAdi(id)} /></React.Fragment>)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};
