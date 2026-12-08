/**
 * Telefon alt menüsü önerisi (8 Aralık, Kemal: "Bilmiyorum, ajans önersin").
 *
 * YALNIZ ÖNERİ, deneme sayfası: `deneme/telefon-menu.html` açar. Uygulamanın
 * menüsü değişmedi; bu sayfa derlemeye girmez, giriş istemez, kayda yazmaz.
 * Kemal bir seçenek seçince gerçek menü ayrı bir PR'la yapılır.
 *
 * Adres: ?secenek=a|b|soru  &tema=koyu  &acik=daha|evren|urunler|menu
 * Rozetteki sayı ve sayfa içeriği örnektir, gerçek veri değil.
 */
import { StrictMode, useEffect, useRef, useState, type ElementType } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Home, Inbox, Compass, Package, MoreHorizontal, Menu, Plus, Search, X, Check,
  CalendarDays, Bot, Images, ListChecks, Map as HaritaSimgesi, Share2, Gamepad2,
  Shield, Megaphone, Stamp, Sparkles, PenLine, Lightbulb, KeyRound, LogOut, Download,
  ChevronLeft, ChevronRight,
} from 'lucide-react';
import '../index.css';

const parametre = new URLSearchParams(window.location.search);
const SECENEK = (parametre.get('secenek') || 'a').toLowerCase();
const KOYU = parametre.get('tema') === 'koyu';
const ILK_ACIK = parametre.get('acik');
if (KOYU) document.documentElement.classList.add('dark');

/** Örnek rozet: gerçek sayı değil */
const ORNEK_ROZET = 3;

type Satir = { ad: string; alt?: string; simge: ElementType };
const AJANS: Satir[] = [
  { ad: 'İşler ve takvim', alt: 'kimde ne var, takvim, yol haritası', simge: CalendarDays },
  { ad: 'Ajanlar ve otomasyonlar', alt: 'ajan kartları, zamanlayıcı, iş akışı', simge: Bot },
  { ad: 'Görsel arşivi', alt: 'gece turu ve Mesai Modu görselleri', simge: Images },
  { ad: 'Eksikler ve ayarlar', alt: 'eksikler, boşluklar, boyut ve hız', simge: ListChecks },
];
const EVREN: Satir[] = [
  { ad: 'Viki', alt: 'Düzada vikisi ve Evren Raporu', simge: Compass },
  { ad: 'Harita', alt: 'tek harita', simge: HaritaSimgesi },
  { ad: 'Görünümler', alt: 'soy ağacı, zaman çizgisi, bağ ağı', simge: Share2 },
];
const URUNLER: Satir[] = [
  { ad: 'Oyunlar', simge: Gamepad2 },
  { ad: 'Marka ve merch', alt: 'markalar, galeri, droplar, ürünler', simge: Shield },
  { ad: 'İçerik', alt: 'profiller, sosyal medya, video, yazı işleri', simge: Megaphone },
  { ad: 'Pullar', alt: 'oyunların pul koleksiyonu', simge: Stamp },
  { ad: 'İlham ve kaynaklar', alt: 'ilham ansiklopedisi', simge: Sparkles },
];

const YAZI = 'text-[#0E1C4F] dark:text-[#F3EFE8]';
const IKINCIL = 'text-[#6A5E4C] dark:text-[#A6B0C9]';

/** Ekranın üstü ve örnek içerik (gri kutular: gerçek ana sayfa değil) */
function OrnekEkran({ etiket }: { etiket: string }) {
  return (
    <>
      <header className="sticky top-0 z-20 h-14 px-4 flex items-center gap-2 bg-[#FAF8F5]/95 dark:bg-[#0B132B]/95 border-b border-[#E4DCCD] dark:border-[#1E2B57]">
        <span className="w-8 h-8 rounded-lg bg-[#0E1C4F] dark:bg-[#2C3C72] text-[#F3EFE8] text-[11px] font-bold flex items-center justify-center">K</span>
        <span className={`flex-1 text-[15px] font-semibold ${YAZI}`}>Ana sayfa</span>
        <span className={`w-11 h-11 rounded-full flex items-center justify-center ${IKINCIL}`}><Search className="w-5 h-5" /></span>
      </header>
      <div className="px-4 pt-3 pb-40 space-y-3">
        <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#B23A40] dark:text-[#F26B6F]">{etiket} · örnek içerik, gerçek veri değil</p>
        {[0, 1, 2, 3].map(i => (
          <div key={i} className="rounded-2xl bg-[#F3EFE8] dark:bg-[#13204A] p-4 space-y-2">
            <div className="h-3 w-1/3 rounded bg-[#E4DCCD] dark:bg-[#22315F]" />
            <div className="h-2.5 w-full rounded bg-[#E4DCCD]/70 dark:bg-[#22315F]/70" />
            <div className="h-2.5 w-4/5 rounded bg-[#E4DCCD]/70 dark:bg-[#22315F]/70" />
            {i === 0 && <div className="h-24 rounded-xl bg-[#E4DCCD]/60 dark:bg-[#22315F]/60" />}
          </div>
        ))}
      </div>
    </>
  );
}

/** Alttan açılan sayfa listesi; her satır en az 48 px */
function AltPanel({ baslik, bolumler, ayarlar, yaz, onKapat, altBosluk, ortaDugme }: {
  baslik: string;
  bolumler: Array<{ ad?: string; satirlar: Satir[] }>;
  ayarlar?: boolean;
  yaz?: boolean;
  onKapat: () => void;
  altBosluk: string;
  /** B: ortadaki büyük düğme panelin altına taşar; son satır onun altında kalmasın */
  ortaDugme?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-30 bg-black/40" onClick={onKapat}>
      <div className={`absolute inset-x-0 ${altBosluk} max-h-[78vh] overflow-y-auto rounded-t-2xl bg-[#FAF8F5] dark:bg-[#13204A] px-4 pt-2 pb-4`} onClick={e => e.stopPropagation()}>
        <div className="mx-auto mb-2 w-10 h-1 rounded-full bg-[#CFC5B4] dark:bg-[#2C3C72]" />
        <div className="flex items-center gap-2 mb-1">
          <span className="w-2 h-2 rounded-full bg-[#F26B6F]" />
          <span className={`flex-1 text-[12px] font-bold uppercase tracking-[0.16em] ${IKINCIL}`}>{baslik}</span>
          <button type="button" onClick={onKapat} aria-label="Kapat" className={`w-11 h-11 -mr-2 rounded-full flex items-center justify-center ${IKINCIL}`}><X className="w-5 h-5" /></button>
        </div>
        {yaz && (
          <div className="grid grid-cols-2 gap-2 mb-3">
            <button type="button" className="min-h-12 rounded-xl bg-[#0E1C4F] dark:bg-[#2C3C72] text-[#F3EFE8] text-[13px] font-semibold flex items-center justify-center gap-2"><PenLine className="w-4 h-4" /> Not yaz</button>
            <button type="button" className="min-h-12 rounded-xl bg-[#0E1C4F] dark:bg-[#2C3C72] text-[#F3EFE8] text-[13px] font-semibold flex items-center justify-center gap-2"><Lightbulb className="w-4 h-4" /> Kems'e yaz</button>
          </div>
        )}
        {bolumler.map((b, n) => (
          <div key={n} className="mb-2">
            {b.ad && <p className={`mt-2 mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] ${IKINCIL}`}>{b.ad}</p>}
            <div className="rounded-xl bg-[#F3EFE8] dark:bg-[#0B132B] divide-y divide-[#E4DCCD] dark:divide-[#1E2B57]">
              {b.satirlar.map(r => {
                const Simge = r.simge;
                return (
                  <button key={r.ad} type="button" className={`w-full min-h-12 px-3 py-2 flex items-center gap-3 text-left ${YAZI} active:bg-[#E4DCCD] dark:active:bg-[#17345A]`}>
                    <Simge className="w-5 h-5 shrink-0 text-[#D6484C] dark:text-[#F26B6F]" />
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block text-[14px] font-medium">{r.ad}</span>
                      {r.alt && <span className={`block text-[11px] ${IKINCIL}`}>{r.alt}</span>}
                    </span>
                    <ChevronRight className={`w-4 h-4 ${IKINCIL}`} />
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        {ayarlar && (
          <div className="grid grid-cols-3 gap-2 pt-2">
            {[{ ad: 'Yedek', s: Download }, { ad: 'Drive izni', s: KeyRound }, { ad: 'Çıkış', s: LogOut }].map(({ ad, s: S }) => (
              <button key={ad} type="button" className={`min-h-12 rounded-xl border border-[#CFC5B4] dark:border-[#2C3C72] text-[12px] flex items-center justify-center gap-1.5 ${ad === 'Çıkış' ? 'text-[#B23A40] dark:text-[#F26B6F]' : YAZI}`}><S className="w-4 h-4" /> {ad}</button>
            ))}
          </div>
        )}
        {ortaDugme && <div className="h-8" />}
      </div>
    </div>
  );
}

function Rozet({ sayi, kenar }: { sayi: number; kenar: string }) {
  return <span className={`absolute min-w-[18px] h-[18px] px-1 rounded-full bg-[#F26B6F] text-white text-[10px] font-bold leading-[18px] text-center ring-2 ${kenar}`}>{sayi}</span>;
}

/** Alt çubuktaki tek düğme: 64 px yüksek, ~78 px geniş (44 px'in üstünde) */
function Dugme({ ad, simge: Simge, aktif, onClick, rozet }: { ad: string; simge: ElementType; aktif?: boolean; onClick?: () => void; rozet?: number }) {
  return (
    <button type="button" onClick={onClick} aria-current={aktif ? 'page' : undefined}
      className={`relative flex-1 min-w-11 my-1.5 mx-0.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] ${aktif ? 'bg-[#F26B6F] text-white' : 'text-[#A6B0C9]'}`}>
      <span className="relative">
        <Simge className="w-5 h-5" />
        {!!rozet && <span className="absolute -top-2 -right-3"><Rozet sayi={rozet} kenar="ring-[#0E1C4F] dark:ring-[#081029]" /></span>}
      </span>
      {ad}
    </button>
  );
}

const CUBUK = 'fixed inset-x-0 bottom-0 z-40 h-16 pb-[env(safe-area-inset-bottom)] flex items-stretch justify-around px-1 bg-[#0E1C4F] dark:bg-[#081029]';

/** A: dört sabit düğme + Daha fazla; Yaz sağ altta yüzen düğme */
function SecenekA() {
  const [acik, setAcik] = useState<string | null>(ILK_ACIK);
  const ac = (a: string) => setAcik(acik === a ? null : a);
  return (
    <>
      <OrnekEkran etiket="Öneri A" />
      {/* Yaz: yüzen düğme, 56 px */}
      {!acik && (
        <button type="button" aria-label="Yaz" className="fixed right-4 bottom-[84px] z-30 w-14 h-14 rounded-full bg-[#F26B6F] text-white shadow-lg flex items-center justify-center">
          <Plus className="w-6 h-6" />
        </button>
      )}
      {acik === 'evren' && <AltPanel baslik="Evren" bolumler={[{ satirlar: EVREN }]} onKapat={() => setAcik(null)} altBosluk="bottom-16" />}
      {acik === 'urunler' && <AltPanel baslik="Ürünler" bolumler={[{ satirlar: URUNLER }]} onKapat={() => setAcik(null)} altBosluk="bottom-16" />}
      {acik === 'daha' && <AltPanel baslik="Daha fazla" yaz ayarlar bolumler={[{ ad: 'Ajans', satirlar: AJANS }]} onKapat={() => setAcik(null)} altBosluk="bottom-16" />}
      <nav className={CUBUK}>
        <Dugme ad="Ana sayfa" simge={Home} aktif={!acik} onClick={() => setAcik(null)} />
        <Dugme ad="Onay" simge={Inbox} rozet={ORNEK_ROZET} />
        <Dugme ad="Evren" simge={Compass} aktif={acik === 'evren'} onClick={() => ac('evren')} />
        <Dugme ad="Ürünler" simge={Package} aktif={acik === 'urunler'} onClick={() => ac('urunler')} />
        <Dugme ad="Daha fazla" simge={MoreHorizontal} aktif={acik === 'daha'} onClick={() => ac('daha')} />
      </nav>
    </>
  );
}

/** B: ortada büyük Onay; en zor iki ekrana (Harita, Ürünler) tek dokunuş */
function SecenekB() {
  const [acik, setAcik] = useState<string | null>(ILK_ACIK);
  const ac = (a: string) => setAcik(acik === a ? null : a);
  return (
    <>
      <OrnekEkran etiket="Öneri B" />
      {acik === 'urunler' && <AltPanel baslik="Ürünler" ortaDugme bolumler={[{ satirlar: URUNLER }]} onKapat={() => setAcik(null)} altBosluk="bottom-16" />}
      {acik === 'menu' && (
        <AltPanel baslik="Menü" yaz ayarlar ortaDugme onKapat={() => setAcik(null)} altBosluk="bottom-16"
          bolumler={[{ ad: 'Ajans', satirlar: AJANS }, { ad: 'Evren', satirlar: EVREN.filter(r => r.ad !== 'Harita') }]} />
      )}
      <nav className={CUBUK}>
        <Dugme ad="Ana sayfa" simge={Home} aktif={!acik} onClick={() => setAcik(null)} />
        <Dugme ad="Harita" simge={HaritaSimgesi} />
        {/* Ortadaki büyük düğme: 64 px daire, çubuğun üstüne taşar */}
        <div className="relative flex-1 flex justify-center">
          <button type="button" aria-label={`Onay bekleyenler, ${ORNEK_ROZET} iş`}
            className="absolute -top-5 w-16 h-16 rounded-full bg-[#F26B6F] text-white shadow-lg ring-4 ring-[#FAF8F5] dark:ring-[#0B132B] flex flex-col items-center justify-center text-[10px] font-semibold">
            <Inbox className="w-6 h-6" />
            Onay
            <span className="absolute -top-1 -right-1"><Rozet sayi={ORNEK_ROZET} kenar="ring-[#0E1C4F] dark:ring-[#081029] !bg-[#0E1C4F] dark:!bg-[#F3EFE8] dark:!text-[#0E1C4F]" /></span>
          </button>
        </div>
        <Dugme ad="Ürünler" simge={Package} aktif={acik === 'urunler'} onClick={() => ac('urunler')} />
        <Dugme ad="Menü" simge={Menu} aktif={acik === 'menu'} onClick={() => ac('menu')} />
      </nav>
    </>
  );
}

/**
 * Onay bekleyenler'deki sorular: bir soru, bir ekran. Yana kaydırılır ya da
 * "Sonraki"ye basılır. Sorular bu önerinin kendi soruları (örnek).
 */
const SORULAR: Array<{ id: string; soru: string; adaylar: string[] }> = [
  { id: 't1', soru: 'Telefonda alt menü hangisi olsun?', adaylar: ['A: Dört sabit düğme ve "Daha fazla"', 'B: Ortada büyük Onay düğmesi, Harita kısayolu', 'Bugünkü menü kalsın'] },
  { id: 't2', soru: '"Yaz" düğmesi (not, Kems\'e yaz) nerede dursun?', adaylar: ['Sağ altta yüzen + düğmesi', '"Daha fazla" / "Menü" içinde', 'Üst çubukta, aramanın yanında'] },
  { id: 't3', soru: 'Onay düğmesindeki sayı neyi saysın?', adaylar: ['Yalnız benim kararımı bekleyen işler', 'Bekleyen her şey', 'Sayı olmasın, yalnız nokta'] },
  { id: 't4', soru: 'Cevap verince sıradaki soruya kendiliğinden geçsin mi?', adaylar: ['Hayır, "Sonraki"ye ben basayım', 'Evet, kendiliğinden geçsin'] },
];

function SoruEkrani() {
  const kaydirici = useRef<HTMLDivElement>(null);
  const [sira, setSira] = useState(0);
  const [cevaplar, setCevaplar] = useState<Record<string, string>>({ t1: SORULAR[0].adaylar[0] });
  const git = (n: number) => {
    const k = kaydirici.current;
    if (!k) return;
    k.scrollTo({ left: n * k.clientWidth, behavior: 'smooth' });
  };
  useEffect(() => {
    const k = kaydirici.current;
    if (!k) return;
    const izle = () => setSira(Math.round(k.scrollLeft / k.clientWidth));
    k.addEventListener('scroll', izle, { passive: true });
    return () => k.removeEventListener('scroll', izle);
  }, []);
  const son = sira === SORULAR.length - 1;
  return (
    <div className="h-dvh flex flex-col bg-[#FAF8F5] dark:bg-[#0B132B]">
      <header className="h-14 px-2 flex items-center gap-1 border-b border-[#E4DCCD] dark:border-[#1E2B57]">
        <button type="button" aria-label="Kapat" className={`w-11 h-11 rounded-full flex items-center justify-center ${YAZI}`}><X className="w-5 h-5" /></button>
        <span className={`flex-1 text-[15px] font-semibold ${YAZI}`}>Onay bekleyenler · sorular</span>
        <span className={`pr-3 text-[13px] font-mono ${IKINCIL}`}>{sira + 1} / {SORULAR.length}</span>
      </header>
      <div className="h-1 bg-[#E4DCCD] dark:bg-[#1E2B57]"><div className="h-1 bg-[#F26B6F] transition-all" style={{ width: `${((sira + 1) / SORULAR.length) * 100}%` }} /></div>

      <div ref={kaydirici} className="flex-1 flex overflow-x-auto snap-x snap-mandatory [scrollbar-width:none]">
        {SORULAR.map((s, n) => (
          <section key={s.id} className="w-full shrink-0 snap-center overflow-y-auto px-5 pt-6 pb-4">
            <p className={`text-[11px] font-semibold uppercase tracking-[0.12em] ${IKINCIL}`}>Kod Geliştiricisi · telefon menüsü önerisi</p>
            <h2 className={`mt-2 text-[21px] leading-snug font-semibold ${YAZI}`}>{s.soru}</h2>
            <div className="mt-5 space-y-2.5" role="radiogroup" aria-label={s.soru}>
              {s.adaylar.map((a, i) => {
                const secili = cevaplar[s.id] === a;
                return (
                  <button key={a} type="button" role="radio" aria-checked={secili}
                    onClick={() => setCevaplar(c => ({ ...c, [s.id]: a }))}
                    className={`w-full min-h-14 px-4 py-3 rounded-xl flex items-center gap-3 text-left border-2 ${secili ? 'border-[#F26B6F] bg-[#F26B6F]/10 dark:bg-[#F26B6F]/15' : 'border-[#E4DCCD] dark:border-[#1E2B57] bg-[#F3EFE8] dark:bg-[#13204A]'}`}>
                    <span className={`w-6 h-6 shrink-0 rounded-full flex items-center justify-center border-2 ${secili ? 'border-[#F26B6F] bg-[#F26B6F] text-white' : 'border-[#CFC5B4] dark:border-[#2C3C72]'}`}>
                      {secili && <Check className="w-4 h-4" />}
                    </span>
                    <span className={`flex-1 text-[15px] leading-snug ${YAZI}`}>{a}</span>
                    {i === 0 && <span className="shrink-0 px-2 py-0.5 rounded-full bg-[#0E1C4F] dark:bg-[#2C3C72] text-[#F3EFE8] text-[10px]">önerilen</span>}
                  </button>
                );
              })}
              <button type="button" className={`w-full min-h-12 px-4 rounded-xl flex items-center gap-3 border-2 border-dashed border-[#CFC5B4] dark:border-[#2C3C72] text-[14px] ${IKINCIL}`}>
                <PenLine className="w-5 h-5" /> Kendi notumu yazayım
              </button>
            </div>
            {n === 0 && <p className={`mt-6 text-center text-[11px] ${IKINCIL}`}>Sola kaydır ya da "Sonraki"ye bas</p>}
          </section>
        ))}
      </div>

      <div className="flex justify-center gap-1.5 py-2">
        {SORULAR.map((s, n) => (
          <span key={s.id} className={`h-2 rounded-full transition-all ${n === sira ? 'w-5 bg-[#F26B6F]' : cevaplar[s.id] ? 'w-2 bg-[#0E1C4F] dark:bg-[#A6B0C9]' : 'w-2 bg-[#CFC5B4] dark:bg-[#2C3C72]'}`} />
        ))}
      </div>
      <footer className="px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-1 flex gap-2">
        <button type="button" onClick={() => git(sira - 1)} disabled={sira === 0}
          className={`min-h-12 px-4 rounded-xl border border-[#CFC5B4] dark:border-[#2C3C72] flex items-center gap-1 text-[14px] disabled:opacity-40 ${YAZI}`}>
          <ChevronLeft className="w-4 h-4" /> Geri
        </button>
        <button type="button" onClick={() => (son ? undefined : git(sira + 1))}
          className="flex-1 min-h-12 rounded-xl bg-[#0E1C4F] dark:bg-[#2C3C72] text-[#F3EFE8] text-[15px] font-semibold flex items-center justify-center gap-1">
          {son ? 'Cevapları gönder' : <>Sonraki <ChevronRight className="w-4 h-4" /></>}
        </button>
      </footer>
    </div>
  );
}

function Deneme() {
  return (
    <div className="min-h-dvh font-sans bg-[#FAF8F5] dark:bg-[#0B132B]">
      {SECENEK === 'soru' ? <SoruEkrani /> : SECENEK === 'b' ? <SecenekB /> : <SecenekA />}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><Deneme /></StrictMode>);
