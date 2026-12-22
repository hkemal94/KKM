import React, { useEffect, useMemo, useState } from 'react';
import {
  BadgeDollarSign, ExternalLink, FileText, FolderOpen, Gamepad2, Github, Globe, LayoutDashboard, Palette, Pencil, Plus, ShieldCheck, Store, X
} from 'lucide-react';
import type { Item } from '../../types';
import { BolumBasligi } from '../kabuk/Parcalar';
import { DUGME_BOS, DUGME_LAC, IKINCIL, KART, YAZI } from '../anasayfa/stil';
import { useKaydedilmemis } from '../../lib/kaydedilmemis';
import { yayiniOkuOnbellekli } from '../../lib/yayinHazirligi';
import {
  BAGLANTI_TURLERI, acikBaglantilar, baglantiDenetle, baglantiSatirlari, kaydaYazilacak, kayittakiBaglantilar,
  type BaglantiKaynagi, type BaglantiTuru, type DepodanBaglantilar
} from '../../lib/oyunBaglantilari';

/**
 * Bağlantılar (15 Aralık, Kemal; yayın hazırlığı planı 3c): oyunun dokuz
 * bağlantısı tek yerde. Açık olanlar depodan ve bilinen adreslerden gelir
 * (yalnız okunur); Drive, Canva gibi özel olanları Kemal "Düzenle"de yazar,
 * kayda yalnız "Kaydet"le girer (`metadata.baglantilar`). Şifre, anahtar,
 * kod ya da hesap numarası taşıyan adres kaydedilmez.
 */

const SIMGE: Record<BaglantiTuru, React.FC<{ className?: string }>> = {
  oyun: Gamepad2,
  github: Github,
  playConsole: LayoutDashboard,
  magaza: Store,
  admob: BadgeDollarSign,
  gizlilik: ShieldCheck,
  appAds: FileText,
  tuval: Palette,
  drive: FolderOpen
};

const KAYNAK_YAZISI: Record<BaglantiKaynagi, string> = { senin: 'senin', depodan: 'kendiliğinden', genel: 'genel giriş' };

/** Adresin kısa hâli: alan adı ve yolun başı */
const kisaAdres = (a: string) => a.replace(/^https:\/\//i, '').replace(/\/$/, '');

/** Oyunun dokuz bağlantısı: depodan gelenler ve Kemal'in yazdıkları. Dosyalar'daki "6/9" da bundan. */
export function useBaglantilar(depo: string, oyunKaydi?: Item) {
  const [depodan, setDepodan] = useState<DepodanBaglantilar>({});
  useEffect(() => {
    let iptal = false;
    setDepodan({});
    if (!depo) return;
    void yayiniOkuOnbellekli(depo).then(d => {
      if (iptal || !d) return;
      const kanit = (id: string) => d.maddeler.find(m => m.id === id)?.kanit || '';
      setDepodan({ baglantilar: d.baglantilar, gizlilikKaniti: kanit('hukuki-sayfalar'), magazaKaniti: kanit('magaza-baglantisi'), appAdsKaniti: kanit('app-ads') });
    });
    return () => { iptal = true; };
  }, [depo]);

  const kemalin = useMemo(() => kayittakiBaglantilar(oyunKaydi?.metadata), [oyunKaydi?.metadata]);
  const acik = useMemo(() => acikBaglantilar(depo, depodan), [depo, depodan]);
  const satirlar = useMemo(() => baglantiSatirlari(acik, kemalin), [acik, kemalin]);
  return { kemalin, acik, satirlar, dolu: satirlar.filter(x => x.adres).length };
}

export const OyunBaglantilari: React.FC<{
  depo: string;
  oyunKaydi?: Item;
  onUpdateItem: (item: Item) => Promise<void>;
}> = ({ depo, oyunKaydi, onUpdateItem }) => {
  const { kemalin, acik, satirlar, dolu } = useBaglantilar(depo, oyunKaydi);

  // Düzenleme kutusu: yalnız "Kaydet"le kayda yazar
  const [duzen, setDuzen] = useState<Partial<Record<BaglantiTuru, string>> | null>(null);
  const [odak, setOdak] = useState<BaglantiTuru | null>(null);
  const [yaziliyor, setYaziliyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const degisti = !!duzen && BAGLANTI_TURLERI.some(t => (duzen[t.id] ?? '').trim() !== (kemalin[t.id] ?? ''));
  useKaydedilmemis(degisti);

  const ac = (id?: BaglantiTuru) => { setDuzen({ ...kemalin }); setOdak(id ?? null); setHata(null); };
  const kapat = () => { setDuzen(null); setOdak(null); setHata(null); };
  const denetimler = useMemo(() => {
    const d: Partial<Record<BaglantiTuru, string>> = {};
    if (duzen) for (const t of BAGLANTI_TURLERI) { const s = baglantiDenetle(duzen[t.id] ?? ''); if ('neden' in s) d[t.id] = s.neden; }
    return d;
  }, [duzen]);
  const hataVar = Object.keys(denetimler).length > 0;

  const kaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!duzen || !oyunKaydi || yaziliyor) return;
    const metadata = kaydaYazilacak(oyunKaydi.metadata as Record<string, unknown> | undefined, duzen);
    if (!metadata) { setHata('Bazı adresler kaydedilemez; kırmızı yazılanları düzelt.'); return; }
    if (!degisti) { kapat(); return; }
    setYaziliyor(true);
    setHata(null);
    try {
      await onUpdateItem({ ...oyunKaydi, metadata, updatedAt: Date.now() });
      kapat();
    } catch (err) {
      setHata(`Kaydedilemedi: ${err instanceof Error ? err.message : String(err)}`);
    } finally { setYaziliyor(false); }
  };

  return (
    <section className="space-y-2" aria-label="Bağlantılar">
      <BolumBasligi baslik="Bağlantılar" sayi={`${dolu}/${satirlar.length}`} renk="lacivert"
        ek={oyunKaydi && !duzen ? <button type="button" onClick={() => ac()} className={DUGME_BOS}><Pencil className="w-3.5 h-3.5" /> Düzenle</button> : undefined} />

      {!duzen && (
        <ul className={`${KART} px-1.5 py-1`}>
          {satirlar.map(s => {
            const Simge = SIMGE[s.id];
            return (
              <li key={s.id} className="flex items-center gap-2.5 pl-2 min-h-11 border-t first:border-t-0 border-[#E4DCCD] dark:border-[#3A3A3A]">
                <Simge className={`w-4 h-4 shrink-0 ${s.adres ? 'text-[#0E1C4F] dark:text-[#ECECEA]' : IKINCIL}`} />
                <span className="flex-1 min-w-0 py-1.5">
                  <span className={`block text-[13px] font-semibold leading-tight ${s.adres ? YAZI : IKINCIL}`}>{s.ad}</span>
                  {s.adres && <span className={`block text-[11px] leading-tight truncate ${IKINCIL}`}>{s.kaynak ? `${KAYNAK_YAZISI[s.kaynak]} · ` : ''}{kisaAdres(s.adres)}</span>}
                </span>
                {s.adres
                  ? <a href={s.adres} target="_blank" rel="noopener noreferrer" className="shrink-0 min-h-11 lg:min-h-9 inline-flex items-center gap-1 px-3 rounded-lg text-[12px] font-semibold text-[#0E1C4F] dark:text-[#ECECEA] hover:text-[#F26B6F]" aria-label={`${s.ad}: aç`}>Aç <ExternalLink className="w-3.5 h-3.5" /></a>
                  : oyunKaydi
                    ? <button type="button" onClick={() => ac(s.id)} className={`shrink-0 min-h-11 lg:min-h-9 inline-flex items-center gap-1 px-3 rounded-lg text-[12px] font-semibold ${IKINCIL} hover:text-[#F26B6F] cursor-pointer`} aria-label={`${s.ad}: ekle`}><Plus className="w-3.5 h-3.5" /> ekle</button>
                    : <span className={`shrink-0 px-3 text-[12px] ${IKINCIL}`}>boş</span>}
              </li>
            );
          })}
        </ul>
      )}

      {duzen && (
        <form onSubmit={kaydet} className={`${KART} p-3 space-y-2.5`}>
          <div className="flex items-start gap-2">
            <Globe className={`w-4 h-4 mt-0.5 shrink-0 ${IKINCIL}`} />
            <p className={`flex-1 text-[12px] leading-snug ${IKINCIL}`}>
              Yalnız <b className={YAZI}>https://</b> ile başlayan bağlantı. Şifre, anahtar, kod ya da hesap numarası içeren adres kaydedilmez.
              Boş bıraktığın satırda depodan gelen adres görünür.
            </p>
            <button type="button" onClick={() => { if (!degisti || window.confirm('Kaydedilmemiş değişiklik var. Kapatılsın mı?')) kapat(); }} aria-label="Kapat" className={`w-11 h-11 lg:w-8 lg:h-8 -m-1.5 rounded-full flex items-center justify-center ${IKINCIL} cursor-pointer`}><X className="w-4 h-4" /></button>
          </div>
          <div className="grid gap-x-3 gap-y-2 lg:grid-cols-2">
            {BAGLANTI_TURLERI.map(t => {
              const Simge = SIMGE[t.id];
              const sorun = denetimler[t.id];
              return (
                <label key={t.id} className="block min-w-0">
                  <span className={`flex items-center gap-1.5 text-[12px] font-semibold ${YAZI}`}><Simge className="w-3.5 h-3.5 shrink-0" /> {t.ad}</span>
                  <input
                    type="url" inputMode="url" autoComplete="off" spellCheck={false}
                    autoFocus={odak === t.id}
                    value={duzen[t.id] ?? ''}
                    onChange={e => setDuzen(d => ({ ...(d || {}), [t.id]: e.target.value }))}
                    placeholder={acik[t.id] ? kisaAdres(acik[t.id]!) : t.ipucu}
                    aria-invalid={!!sorun}
                    className={`mt-1 w-full min-h-11 lg:min-h-0 text-[13px] bg-[#F3EFE8] dark:bg-[#1C1C1C] text-[#0E1C4F] dark:text-[#ECECEA] rounded-lg px-2.5 py-2 focus:outline-hidden focus:ring-2 ${sorun ? 'ring-2 ring-[#B23A40] focus:ring-[#B23A40]' : 'focus:ring-[#F26B6F]/50'}`}
                  />
                  {sorun && <span role="alert" className="mt-0.5 block text-[11px] leading-snug text-[#B23A40] dark:text-[#F26B6F]">{sorun}</span>}
                </label>
              );
            })}
          </div>
          {hata && <p role="alert" className="text-[12px] text-[#B23A40] dark:text-[#F26B6F]">{hata}</p>}
          <div className="flex items-center justify-end gap-2">
            <button type="button" onClick={() => { if (!degisti || window.confirm('Kaydedilmemiş değişiklik var. Vazgeçilsin mi?')) kapat(); }} className={DUGME_BOS}>Vazgeç</button>
            <button type="submit" disabled={hataVar || yaziliyor || !degisti} className={DUGME_LAC}>{yaziliyor ? 'Kaydediliyor…' : 'Kaydet'}</button>
          </div>
        </form>
      )}
    </section>
  );
};
