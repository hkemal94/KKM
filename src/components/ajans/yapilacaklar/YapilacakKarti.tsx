import React, { useEffect, useRef, useState } from 'react';
import { ImageOff, ImagePlus, RotateCw, Send, Undo2, X } from 'lucide-react';
import { anahtariOku } from '../../../lib/oyunAyarlari';
import { gorselAdresi } from '../../../lib/geceTuru';
import { GORSEL_KLASORU, YAPILACAKLAR_DALI } from '../../../lib/yapilacaklarDeposu';
import {
  DURUM_ADLARI, DURUM_DUGMELERI, durumDegisikligi, FAZLAR, fazAdi, geriAlDegisikligi, gonderDegisikligi, NOT_SINIRI, satirKimligi, TUR_ADLARI,
  type YapilacakSatiri
} from '../../../lib/yapilacaklar';
import type { GorselIsi } from '../../../lib/yapilacaklarDurumu';
import { compressImageBase64, compressPngKeepAlpha, dosyayiOku } from '../../../lib/imageCompressor';
import { DUGME_BOS, DUGME_LAC, IKINCIL, YAZI } from '../../anasayfa/stil';
import { useGorunur } from '../AjanIsiIcerigi';
import { KolAraclari } from './KolAraclari';
import { tablo } from './tablo';
import { ALAN, DUGME_BASILI, DUGME_DURUM, DUGME_KAPALI, DUGME_SIL, ROZET, SECIM } from './stil';

/** Eklenen resmin uzun kenarı */
const RESIM_KENARI = 1600;

async function kucult(dosya: File): Promise<string> {
  const asil = await dosyayiOku(dosya);
  const saydamOlabilir = /^image\/(png|webp)$/.test(dosya.type);
  const kucuk = saydamOlabilir ? await compressPngKeepAlpha(asil, RESIM_KENARI, RESIM_KENARI) : await compressImageBase64(asil, RESIM_KENARI, RESIM_KENARI, 0.85);
  if (kucuk === asil) throw new Error('bu resim açılamadı; JPG ya da PNG dene'); // küçültücü açamadığını olduğu gibi döner
  return kucuk;
}

/** Satırın not kutusu: yazdıkça büyür; yazarken arkadan gelen güncelleme kutuyu ezmez */
const NotAlani: React.FC<{ deger: string; etiket: string; onDegis: (v: string) => void }> = ({ deger, etiket, onDegis }) => {
  const kutu = useRef<HTMLTextAreaElement>(null);
  const odakta = useRef(false);
  const [metin, setMetin] = useState(deger);
  useEffect(() => { if (!odakta.current) setMetin(deger); }, [deger]);
  const boyla = () => { const k = kutu.current; if (k && k.scrollHeight > k.clientHeight) k.style.height = `${k.scrollHeight + 2}px`; };
  return (
    <textarea ref={kutu} rows={metin.length > 60 || metin.includes('\n') ? 3 : 1} value={metin} maxLength={NOT_SINIRI} aria-label={etiket} placeholder="Not, yorum, değişiklik isteği…"
      onFocus={() => { odakta.current = true; boyla(); }} onBlur={() => { odakta.current = false; setMetin(deger); }}
      onChange={e => { setMetin(e.target.value); onDegis(e.target.value); boyla(); }}
      className={`${ALAN} block py-2.5 lg:py-1.5 leading-snug resize-y`} />
  );
};

/** Gizli depodaki resim; yalnız ekrana yaklaşınca iner */
const SatirResmi: React.FC<{ ad: string; alt: string; onAc: (adres: string) => void }> = ({ ad, alt, onAc }) => {
  const kutu = useRef<HTMLButtonElement>(null);
  const gorunur = useGorunur(kutu);
  const [adres, setAdres] = useState<string | null>(() => tablo.yerelResim(ad) || null);
  const [hata, setHata] = useState(false);
  useEffect(() => {
    if (!gorunur || adres) return;
    let iptal = false;
    gorselAdresi(anahtariOku(), YAPILACAKLAR_DALI, `${GORSEL_KLASORU}/${ad}`).then(a => { if (!iptal) setAdres(a); }).catch(() => { if (!iptal) setHata(true); });
    return () => { iptal = true; };
  }, [gorunur, adres, ad]);
  return (
    <button ref={kutu} type="button" disabled={!adres} onClick={() => adres && onAc(adres)} aria-label={`${alt}, büyüt`}
      className={`h-24 min-w-16 max-w-full rounded-lg overflow-hidden border border-[#CFC5B4] dark:border-[#3A3A3A] bg-[#F3EFE8] dark:bg-[#1C1C1C] flex items-center justify-center cursor-zoom-in ${IKINCIL}`}>
      {adres ? <img src={adres} alt={alt} className="h-full w-auto object-contain" /> : hata ? <ImageOff className="w-4 h-4" aria-label="Resim okunamadı" />
        : <span className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin" aria-label="Resim yükleniyor" />}
    </button>
  );
};

interface Props {
  satir: YapilacakSatiri;
  /** Bu satıra yüklenen ya da yüklenemeyen resimler */
  yuklenen: GorselIsi[] | undefined;
  /** "Kol olarak yaz" açık: Kol araçları görünür, Kemal'in notu salt okunur, Gönder / Geri al gizli */
  kol: boolean;
  onGonderildi: (s: YapilacakSatiri) => void;
  onBuyut: (adres: string, baslik: string) => void;
}

/** Tablonun bir satırı (22 Aralık). Değişmeyen satır yeniden çizilmez; ekran dışındakini tarayıcı çizmez. */
export const YapilacakKarti = React.memo<Props>(({ satir: s, yuklenen, kol, onGonderildi, onBuyut }) => {
  const [resimHatasi, setResimHatasi] = useState<string | null>(null);
  const kimlik = satirKimligi(s);
  const durum = s.status || 'acik';
  const resimler = Array.isArray(s.images) ? s.images : [];
  const konusma = Array.isArray(s.log) ? s.log : [];

  const resimSec = async (dosya?: File) => {
    if (!dosya) return;
    setResimHatasi(null);
    try { await tablo.gorselEkle(s, await kucult(dosya)); }
    catch (e) { setResimHatasi(e instanceof Error ? e.message : String(e)); }
  };

  return (
    <li id={`yapilacak-${s.code}`} data-kod={s.code}
      className="[content-visibility:auto] [contain-intrinsic-size:auto_330px] lg:[contain-intrinsic-size:auto_170px] py-3.5 lg:py-3 border-t border-[#CFC5B4]/70 dark:border-[#3A3A3A] first:border-t-0 space-y-2">
      <div className={`flex items-start gap-2.5 ${durum === 'sil' || durum === 'bitti' ? 'opacity-75' : ''}`}>
        <span className={`shrink-0 mt-px px-1.5 py-0.5 rounded-md text-[12px] font-bold tabular-nums bg-[#F3EFE8] dark:bg-[#2F2F2F] ${YAZI}`}>{s.code}</span>
        <div className="flex-1 min-w-0">
          <p className={`text-[14px] lg:text-[13.5px] font-semibold leading-snug break-words ${YAZI} ${durum === 'sil' ? 'line-through' : ''}`}>{s.title}</p>
          {s.desc && <p className={`mt-0.5 text-[12.5px] lg:text-[12px] leading-snug break-words ${IKINCIL}`}>{s.desc}</p>}
          <div className="mt-1.5 flex flex-wrap gap-1">
            <span className={`${ROZET} !border-[#0E1C4F] dark:!border-[#525252] !text-[#0E1C4F] dark:!text-[#ECECEA] font-semibold`}>{DURUM_ADLARI[durum] || durum}</span>
            {s.kind && <span className={ROZET}>{TUR_ADLARI[s.kind] || s.kind}</span>}
            {s.phase && <span className={ROZET}>{fazAdi(s.phase)}</span>}
            {s.visual && <span className={ROZET}>görsel</span>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 lg:flex lg:flex-wrap gap-1.5" role="group" aria-label={`${s.code} durumu`}>
        {DURUM_DUGMELERI.map(([d, ad]) => (
          <button key={d} type="button" aria-pressed={durum === d} onClick={() => tablo.satir(kimlik, durumDegisikligi(s, d, new Date()))}
            className={`${DUGME_DURUM} ${durum !== d ? DUGME_KAPALI : d === 'sil' ? DUGME_SIL : DUGME_BASILI}`}>{ad}</button>
        ))}
      </div>

      {!kol ? <NotAlani deger={s.comment || ''} etiket={`${s.code} notu`} onDegis={v => tablo.satir(kimlik, { comment: v })} />
        : s.comment && <p className={`text-[13px] leading-snug whitespace-pre-wrap break-words ${YAZI}`}><b className="font-semibold">Kemal'in notu:</b> {s.comment}</p>}

      {(resimler.length > 0 || !!yuklenen?.length) && (
        <div className="flex flex-wrap gap-2">
          {resimler.map((ad, i) => <SatirResmi key={ad} ad={ad} alt={`${s.code} görseli ${i + 1}`} onAc={a => onBuyut(a, `${s.code} · ${s.title}`)} />)}
          {yuklenen?.map(g => (
            <div key={g.ad} className="flex items-center gap-2 max-w-full">
              <img src={g.onizleme} alt={`${s.code} yüklenen görsel`} className="h-24 w-auto max-w-32 object-contain rounded-lg opacity-60" />
              {g.hata ? (
                <div className="space-y-1 min-w-0">
                  <p className={`text-[12px] ${YAZI}`}>Yüklenemedi: {g.hata}</p>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => void tablo.gorselYeniden(g.ad)} className={DUGME_BOS}><RotateCw className="w-3.5 h-3.5" /> Yeniden dene</button>
                    <button type="button" onClick={() => tablo.gorselBirak(g.ad)} aria-label="Görselden vazgeç" className={DUGME_BOS}><X className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              ) : <span className={`text-[12px] ${IKINCIL}`}>Yükleniyor…</span>}
            </div>
          ))}
        </div>
      )}
      {resimHatasi && <p className={`text-[12px] ${YAZI}`}>Görsel eklenemedi: {resimHatasi}</p>}

      <div className="flex gap-1.5 lg:items-center">
        <select value={s.phase || ''} onChange={e => tablo.satir(kimlik, { phase: e.target.value })} aria-label={`${s.code} fazı`} className={`${SECIM} flex-1 lg:flex-none lg:w-36`}>
          <option value="">Faz yok</option>
          {FAZLAR.map(([d, , ad]) => <option key={d} value={d}>{ad}</option>)}
        </select>
        <label className={`${DUGME_BOS} shrink-0 min-w-11 lg:min-h-9 focus-within:border-[#F26B6F]`}>
          <ImagePlus className="w-4 h-4" aria-hidden /> <span className="max-[379px]:sr-only">Görsel</span>
          <input type="file" accept="image/*" aria-label={`${s.code} için görsel ekle`} className="sr-only" onChange={e => { void resimSec(e.target.files?.[0]); e.target.value = ''; }} />
        </label>
        <span className="hidden lg:block flex-1" />
        {kol ? null : s.sent
          ? <button type="button" onClick={() => tablo.satir(kimlik, geriAlDegisikligi(), true)} className={`${DUGME_BOS} shrink-0 lg:min-h-9`}><Undo2 className="w-3.5 h-3.5" /> Geri al</button>
          : <button type="button" onClick={() => { tablo.satir(kimlik, gonderDegisikligi(new Date()), true); onGonderildi(s); }} className={`${DUGME_LAC} shrink-0 lg:min-h-9 px-4`}><Send className="w-3.5 h-3.5" /> Gönder</button>}
      </div>
      {s.sent && (
        <p className={`text-[12px] ${IKINCIL}`}>
          {s.handled ? `İşlendi${s.handledBy ? ` · ${s.handledBy}` : ''}` : s.takenBy ? `${s.takenBy} üstlendi` : 'Kol ve Kems\'in kutusunda'}
        </p>
      )}
      {konusma.length > 0 && (
        <ul className="border-l-2 border-[#F26B6F] pl-2.5 space-y-1">
          {konusma.map((l, i) => (
            <li key={i} className={`text-[12.5px] lg:text-[12px] leading-snug break-words ${YAZI}`}><b className="font-semibold">{l.who}</b> {l.text} {l.when && <span className={`text-[11px] ${IKINCIL}`}>{l.when}</span>}</li>
          ))}
        </ul>
      )}
      {kol && <KolAraclari satir={s} />}
    </li>
  );
});
YapilacakKarti.displayName = 'YapilacakKarti';
