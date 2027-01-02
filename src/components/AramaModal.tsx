import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Clapperboard, Gamepad2, Map as VikiSimgesi, Menu, Search, Shirt, SquareCheck, StickyNote } from 'lucide-react';
import type { Item } from '../types';
import { ara, dizinKur, kesit, sonaEkle, sonBaktiklarin, sozcukler, TUR_ADLARI, vurgula, type AramaHedefi, type AramaKaydi, type AramaTuru, type DizinKaydi } from '../lib/arama';
import { useAramaVerisi } from './arama/useAramaVerisi';
import { IKINCIL, YAZI } from './anasayfa/stil';

/**
 * KKM'nin tek araması (2 Ocak 2027, Kemal örneği onayladı): sayfalar, viki, işler ve onaylar, oyunlar, Stüdyo, marka ve merch,
 * notlar tek kutuda; yazdıkça bulur. Motoru `lib/arama.ts`, kayıtları `lib/aramaKayitlari.ts`. Yalnız açıkken çizilir.
 *
 * - Telefonda tam ekran, bilgisayarda ortada. Ok tuşları, Enter, Esc, Ctrl+K; odak pencerede kalır, kapanınca geldiği yere döner.
 * - Telefonun geri hareketi yalnız aramayı kapatır: açılınca geçmişe işaretli bir adım eklenir, adım geri alınınca App'in geri
 *   dinleyicisi çalıştırılmaz (alttaki sayfa kıpırdamaz). Sonuç, adım geri alındıktan sonra açılır.
 * - "Son baktıkların" yalnız bu tarayıcıda ve yalnız kimlik olarak durur; kayda hiçbir şey yazılmaz.
 */
const SIMGE: Record<AramaTuru, React.ElementType> = { sayfa: Menu, viki: VikiSimgesi, is: SquareCheck, oyun: Gamepad2, icerik: Clapperboard, marka: Shirt, not: StickyNote };
const SON_YERI = 'kkm-arama-son';
const sonuOku = (): string[] => { try { const l = JSON.parse(localStorage.getItem(SON_YERI) || '[]'); return Array.isArray(l) ? l.filter(x => typeof x === 'string') : []; } catch { return []; } };
const sonuYaz = (l: string[]) => { try { localStorage.setItem(SON_YERI, JSON.stringify(l)); } catch { /* yer yoksa hatırlanmaz */ } };
const ISARET = 'arama';
const isaretli = (d: unknown) => !!d && typeof d === 'object' && (d as Record<string, unknown>)[ISARET] === true;
const SESSIZ = `min-h-11 text-[14px] font-medium ${IKINCIL} hover:text-[#0E1C4F] dark:hover:text-white cursor-pointer`;

const Vurgulu: React.FC<{ yazi: string; p: string[] }> = ({ yazi, p }) => (
  <>{p.length ? vurgula(yazi, p).map((x, n) => (x.vurgu ? <mark key={n} className="bg-transparent text-[#B23A40] dark:text-[#FF9A9D]">{x.yazi}</mark> : x.yazi)) : yazi}</>
);

const BOS: string[] = [];
/** Bir sonuç. Ayrı ve ezberli: ok tuşunda yalnız eski ve yeni seçili satır yeniden çizilir */
const SonucSatiri = React.memo(function SonucSatiri({ k, i, bu, p, onBas }: { k: DizinKaydi; i: number; bu: boolean; p: string[]; onBas: (k: DizinKaydi) => void }) {
  const Simge = SIMGE[k.tur], alt = [k.alt, p.length ? kesit(k, p) : ''].filter(Boolean).join(' · ');
  return (
    <button id={`arama-${i}`} type="button" role="option" tabIndex={-1} aria-selected={bu} onClick={() => onBas(k)}
      className={`w-full flex items-center gap-3.5 px-3 py-2.5 rounded-2xl text-left cursor-pointer ${bu ? 'bg-[#E4DCCD]/70 dark:bg-[#303030]' : 'hover:bg-[#E4DCCD]/40 dark:hover:bg-[#2D2D2D]'}`}>
      <span className={`w-11 h-11 shrink-0 grid place-items-center rounded-[13px] ${bu ? 'bg-[#D6484C] text-white' : `bg-[#E4DCCD]/70 dark:bg-[#303030] ${IKINCIL}`}`}><Simge className="w-5 h-5" strokeWidth={1.8} aria-hidden /></span>
      <span className="flex-1 min-w-0">
        <span className="block text-[16px] font-semibold leading-[1.35] break-words line-clamp-3"><Vurgulu yazi={k.baslik} p={p} /></span>
        {alt && <span className={`block text-[14px] leading-[1.4] break-words line-clamp-2 ${IKINCIL}`}><Vurgulu yazi={alt} p={p} /></span>}
      </span>
    </button>
  );
});

interface Props {
  items: Item[];
  /** Menünün sayfaları (`sayfaKayitlari`) */
  sayfalar: AramaKaydi[];
  onKapat: () => void;
  onSec: (hedef: AramaHedefi) => void;
}

export default function AramaModal({ items, sayfalar, onKapat, onSec }: Props) {
  const [sorgu, setSorgu] = useState('');
  const [tur, setTur] = useState<AramaTuru | ''>('');
  const [bitenler, setBitenler] = useState(false);
  const [sira, setSira] = useState(0);
  const [son] = useState(sonuOku);
  const veri = useAramaVerisi(items);
  const sayfaDizini = useMemo(() => dizinKur(sayfalar), [sayfalar]);
  const dizin = useMemo(() => [...sayfaDizini, ...veri.dizin], [sayfaDizini, veri.dizin]);
  const bos = !sozcukler(sorgu).length;
  const sonuc = useMemo(() => ara(dizin, sorgu, { tur, bitenler }), [dizin, sorgu, tur, bitenler]);
  const gruplar = useMemo((): Array<{ baslik: string; satirlar: DizinKaydi[] }> => {
    if (!bos) return sonuc.gruplar;
    const baktigi = sonBaktiklarin(son, dizin);
    return [...(baktigi.length ? [{ baslik: 'Son baktıkların', satirlar: baktigi }] : []), { baslik: 'Sayfalar', satirlar: sayfaDizini }];
  }, [bos, sonuc, son, dizin, sayfaDizini]);
  const satirlar = gruplar.flatMap(g => g.satirlar);
  const secili = Math.min(sira, satirlar.length - 1);

  const pencere = useRef<HTMLDivElement>(null), kutu = useRef<HTMLInputElement>(null), liste = useRef<HTMLDivElement>(null);
  const kapaniyor = useRef(false), sonra = useRef<(() => void) | null>(null);
  const bitir = () => { onKapat(); sonra.current?.(); sonra.current = null; };
  const kapat = (sonrasi?: () => void) => {
    if (kapaniyor.current) return;
    kapaniyor.current = true;
    sonra.current = sonrasi ?? null;
    if (isaretli(history.state)) history.back(); else bitir();
  };
  const sec = (k: DizinKaydi) => { sonuYaz(sonaEkle(sonuOku(), k.anahtar)); kapat(() => onSec(k.hedef)); };
  const secim = useRef(sec);
  secim.current = sec;
  const bas = useCallback((k: DizinKaydi) => secim.current(k), []);
  const kaydir = (yon: 1 | -1) => {
    if (!satirlar.length) return;
    const yeni = (secili + yon + satirlar.length) % satirlar.length;
    setSira(yeni);
    kutu.current?.focus();
    document.getElementById(`arama-${yeni}`)?.scrollIntoView({ block: 'nearest' });
  };
  const basaDon = () => { setSira(0); liste.current?.scrollTo({ top: 0 }); };

  // Pencere tuşları yakalamada dinler: alttaki panelin Esc'i ve App'in Ctrl+K'si aynı basışla çalışmaz
  const tus = useRef<(e: KeyboardEvent) => void>(() => undefined), geri = useRef(bitir);
  geri.current = bitir;
  tus.current = e => {
    if (e.isComposing) return;
    const bizim = () => { e.preventDefault(); e.stopPropagation(); };
    if (e.key === 'Escape' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) { bizim(); kapat(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { bizim(); kaydir(e.key === 'ArrowDown' ? 1 : -1); }
    else if (e.key === 'Enter' && e.target === kutu.current) { bizim(); if (satirlar[secili]) sec(satirlar[secili]); }
    else if (e.key === 'Tab') {
      const l = [...(pencere.current?.querySelectorAll<HTMLElement>('input, button:not([tabindex="-1"])') ?? [])];
      const i = l.indexOf(document.activeElement as HTMLElement), hedef = e.shiftKey ? (i <= 0 ? l.length - 1 : -1) : i < 0 || i === l.length - 1 ? 0 : -1;
      if (hedef >= 0) { bizim(); l[hedef]?.focus(); }
    }
  };
  useLayoutEffect(() => {
    const onceki = document.activeElement as HTMLElement | null, kaydirma = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    kutu.current?.focus({ preventScroll: true });
    return () => { document.body.style.overflow = kaydirma; onceki?.focus?.({ preventScroll: true }); };
  }, []);
  useEffect(() => {
    if (!isaretli(history.state)) history.pushState({ ...(history.state as object | null), [ISARET]: true }, '', location.pathname + location.search);
    const basildi = (e: KeyboardEvent) => tus.current(e);
    const geriGeldi = (e: PopStateEvent) => { e.stopImmediatePropagation(); geri.current(); };
    window.addEventListener('keydown', basildi, true);
    window.addEventListener('popstate', geriGeldi, true);
    return () => { window.removeEventListener('keydown', basildi, true); window.removeEventListener('popstate', geriGeldi, true); };
  }, []);

  const notlar = bos ? [] : veri.notlar.filter(n => !sonuc.tur || n.tur === sonuc.tur);
  const cip = (t: AramaTuru | '', ad: string, sayi: number) => (
    <button key={t} type="button" aria-pressed={sonuc.tur === t} onClick={() => { setTur(t); basaDon(); kutu.current?.focus(); }}
      className={`shrink-0 min-h-11 px-[15px] rounded-full text-[14px] font-medium whitespace-nowrap cursor-pointer ${sonuc.tur === t ? 'bg-[#D6484C] text-white' : `bg-[#E4DCCD]/70 dark:bg-[#303030] ${IKINCIL} hover:text-[#0E1C4F] dark:hover:text-white`}`}>
      {ad}<span className="ml-1.5 text-[13px] tabular-nums">{sayi}</span>
    </button>
  );
  let n = 0;
  return (
    <div className="fixed inset-0 z-50 sm:px-6 sm:pt-[7vh] sm:pb-6 bg-[#F3EFE8] dark:bg-[#1C1C1C] sm:bg-[#0E1C4F]/40 sm:dark:bg-[#111111]/80" onClick={e => { if (e.target === e.currentTarget) kapat(); }}>
      <div ref={pencere} role="dialog" aria-modal="true" aria-label="KKM'de ara" tabIndex={-1}
        className={`mx-auto h-dvh sm:h-[min(760px,84vh)] sm:max-w-[760px] flex flex-col overflow-hidden outline-hidden sm:rounded-[26px] sm:shadow-2xl bg-[#F3EFE8] dark:bg-[#1C1C1C] sm:bg-[#FAF8F5] sm:dark:bg-[#262626] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] sm:p-0 ${YAZI}`}>
        <div className="shrink-0 flex items-center gap-3.5 py-2 pl-[18px] pr-1.5 sm:py-2.5 sm:pl-6 sm:pr-3 border-b border-[#CFC5B4] dark:border-[#3A3A3A]">
          <Search className="w-[23px] h-[23px] shrink-0 text-[#D6484C] dark:text-[#F26B6F]" aria-hidden />
          <input ref={kutu} type="text" inputMode="search" enterKeyHint="go" autoComplete="off" autoCorrect="off" spellCheck={false} placeholder="Ne arıyorsun?" aria-label="Ne arıyorsun?"
            role="combobox" aria-expanded={satirlar.length > 0} aria-controls="arama-sonuclari" aria-autocomplete="list" aria-activedescendant={satirlar.length ? `arama-${secili}` : undefined}
            value={sorgu} onChange={e => { setSorgu(e.target.value); setBitenler(false); basaDon(); }}
            className="flex-1 min-w-0 min-h-[54px] bg-transparent text-[18px] sm:text-[20px] font-medium placeholder:font-normal placeholder:text-[#6A5E4C] dark:placeholder:text-[#9E9C98] outline-hidden" />
          <button type="button" onClick={() => kapat()} className={`${SESSIZ} shrink-0 px-3.5 rounded-xl`}>Kapat</button>
        </div>

        {!bos && sonuc.toplam > 0 && (
          <div role="group" aria-label="Tür" className="shrink-0 flex sm:flex-wrap gap-2 overflow-x-auto [scrollbar-width:none] px-4 pt-3 pb-0.5 sm:px-5 sm:pt-3.5 sm:pb-1">
            {cip('', 'Hepsi', sonuc.toplam)}
            {sonuc.turler.map(t => cip(t.tur, TUR_ADLARI[t.tur], t.sayi))}
          </div>
        )}

        <div ref={liste} className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-1.5 pt-1 pb-5 sm:px-3 sm:pt-2">
          {!bos && !gruplar.length && (
            <div className={`px-3.5 pt-8 pb-5 text-[15px] ${IKINCIL}`}>
              <p role="status" className={`mb-1.5 text-[18px] font-semibold break-words ${YAZI}`}>{sonuc.biten ? `Açık kayıtlarda “${sorgu.trim()}” yok` : `“${sorgu.trim()}” bulunamadı`}</p>
              {!sonuc.biten && 'Daha kısa yaz ya da başka bir sözcük dene.'}
            </div>
          )}
          <div id="arama-sonuclari" role="listbox" aria-label="Sonuçlar">
            {gruplar.map(g => (
              <div key={g.baslik} role="group" aria-label={g.baslik}>
                <p aria-hidden className={`px-3 pt-4 pb-1.5 text-[14px] font-semibold ${IKINCIL}`}>{g.baslik}</p>
                {g.satirlar.map(k => {
                  const i = n++;
                  return <SonucSatiri key={k.anahtar} k={k} i={i} bu={i === secili} p={bos ? BOS : sonuc.sozcukler} onBas={bas} />;
                })}
              </div>
            ))}
          </div>
          {!bos && sonuc.biten > 0 && (
            <button type="button" onClick={() => setBitenler(b => !b)} className={`${SESSIZ} mt-2.5 mx-3 text-left`}>{bitenler ? 'Biten işleri gizle' : `Biten işlerde ${sonuc.biten} sonuç daha var, göster`}</button>
          )}
          {notlar.map(x => <p key={x.yazi} role="status" className={`px-3 pt-2.5 text-[14px] ${IKINCIL}`}>{x.yazi}</p>)}
        </div>
      </div>
    </div>
  );
}
