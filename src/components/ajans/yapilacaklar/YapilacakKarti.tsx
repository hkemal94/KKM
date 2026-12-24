import React, { useEffect, useRef, useState } from 'react';
import { ImageOff, RotateCw, X } from 'lucide-react';
import {
  enYeniUstte, DURUM_ADLARI, DURUM_DUGMELERI, durumDegisikligi, FAZLAR, fazAdi, geriAlDegisikligi, gonderDegisikligi, gonderiKovasi, kemalAdimi, listeyeAlDegisikligi, NOT_SINIRI,
  satirDurumu, satirKimligi, satirYeri, sendenBekliyorMu, TUR_ADLARI, ustlenenAdi, yalnizAdimMi, type SatirDegisikligi, type YapilacakSatiri
} from '../../../lib/yapilacaklar';
import type { GorselIsi } from '../../../lib/yapilacaklarDurumu';
import { compressImageBase64, compressPngKeepAlpha, dosyayiOku } from '../../../lib/imageCompressor';
import { DUGME_BOS } from '../../anasayfa/stil';
import { useGorunur } from '../../../lib/gorunur';
import { KolAraclari } from './KolAraclari';
import { SatirCiktilari } from './SatirCiktilari';
import { resimAdresi } from './SatirBuyutme';
import { tablo } from './tablo';

/** Eklenen resmin uzun kenarı */
const RESIM_KENARI = 1600;

async function kucult(dosya: File): Promise<string> {
  const asil = await dosyayiOku(dosya);
  const saydamOlabilir = /^image\/(png|webp)$/.test(dosya.type);
  const kucuk = saydamOlabilir ? await compressPngKeepAlpha(asil, RESIM_KENARI, RESIM_KENARI) : await compressImageBase64(asil, RESIM_KENARI, RESIM_KENARI, 0.85);
  if (kucuk === asil) throw new Error('bu resim açılamadı; JPG ya da PNG dene'); // küçültücü açamadığını olduğu gibi döner
  return kucuk;
}

/** Satırın not kutusu: tek satır durur, dokununca yazıya göre büyür; yazarken arkadan gelen güncelleme kutuyu ezmez */
const NotAlani: React.FC<{ deger: string; etiket: string; onDegis: (v: string) => void }> = ({ deger, etiket, onDegis }) => {
  const kutu = useRef<HTMLTextAreaElement>(null);
  const odakta = useRef(false);
  const [metin, setMetin] = useState(deger);
  useEffect(() => { if (!odakta.current) setMetin(deger); }, [deger]);
  const boyla = () => { const k = kutu.current; if (k && k.scrollHeight > k.clientHeight) k.style.height = `${k.scrollHeight + 2}px`; };
  return (
    <textarea ref={kutu} rows={1} value={metin} maxLength={NOT_SINIRI} aria-label={etiket} placeholder="Not, yorum, değişiklik isteği…"
      onFocus={() => { odakta.current = true; boyla(); }} onBlur={() => { odakta.current = false; setMetin(deger); }}
      onChange={e => { setMetin(e.target.value); onDegis(e.target.value); boyla(); }}
      className="yt-yazi" />
  );
};

/** Gizli depodaki resim; yalnız ekrana yaklaşınca iner */
const SatirResmi: React.FC<{ ad: string; alt: string; onAc: () => void }> = ({ ad, alt, onAc }) => {
  const kutu = useRef<HTMLButtonElement>(null);
  const gorunur = useGorunur(kutu);
  const [adres, setAdres] = useState<string | null>(() => tablo.yerelResim(ad) || null);
  const [hata, setHata] = useState(false);
  useEffect(() => {
    if (!gorunur || adres) return;
    let iptal = false;
    resimAdresi(ad).then(a => { if (!iptal) setAdres(a); }).catch(() => { if (!iptal) setHata(true); });
    return () => { iptal = true; };
  }, [gorunur, adres, ad]);
  return (
    <button ref={kutu} type="button" disabled={!adres} onClick={onAc} aria-label={`${alt}, büyüt`}
      className="yt-resim">
      {adres ? <img src={adres} alt={alt} /> : hata ? <ImageOff className="w-4 h-4" aria-label="Resim okunamadı" />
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
  /** Satırın yerini değiştirebilen basışlar (durum, Gönder, Geri al, Listeye al); ekran "Geri al"ı gösterir */
  onIslem: (s: YapilacakSatiri, d: SatirDegisikligi) => void;
  /** `dosya`: görselin deposundaki adı */
  onBuyut: (dosya: string, baslik: string) => void;
}

/** Tablonun bir satırı (22 Aralık). Değişmeyen satır yeniden çizilmez; ekran dışındakini tarayıcı çizmez. */
export const YapilacakKarti = React.memo<Props>(({ satir: s, yuklenen, kol, onIslem, onBuyut }) => {
  const [resimHatasi, setResimHatasi] = useState<string | null>(null);
  const kimlik = satirKimligi(s);
  const durum = satirDurumu(s);
  const yer = satirYeri(s), kova = gonderiKovasi(s);
  const gonder = (ad: string, sinif?: string) => <button type="button" onClick={() => onIslem(s, gonderDegisikligi(new Date(), s))} className={sinif}>{ad}</button>;
  const resimler = Array.isArray(s.images) ? s.images : [];
  const konusma = enYeniUstte(s.log);

  const resimSec = async (dosya?: File) => {
    if (!dosya) return;
    setResimHatasi(null);
    try { await tablo.gorselEkle(s, await kucult(dosya)); }
    catch (e) { setResimHatasi(e instanceof Error ? e.message : String(e)); }
  };

  return (
    <li id={`yapilacak-${s.code}`} data-kod={s.code} className={`yt-satir ${durum}`}>
      <div className="yt-kod">{s.code}</div>
      <div>
        <div className="yt-baslik">{s.title}</div>
        {s.desc && <div className="yt-tarif">{s.desc}</div>}
        {!s.handled && kemalAdimi(s) && <p className="yt-adim"><b>Senin adımın:</b> {kemalAdimi(s)}</p>}
        <div className="yt-etiketler">
          <span className="yt-etiket durum">{DURUM_ADLARI[durum]}</span>
          {s.kind && <span className={`yt-etiket ${s.kind}`}>{TUR_ADLARI[s.kind] || s.kind}</span>}
          {s.phase && <span className="yt-etiket">{fazAdi(s.phase)}</span>}
          {s.visual && <span className="yt-etiket">görsel</span>}
        </div>
      </div>

      <SatirCiktilari satir={s} onBuyut={onBuyut} />

      <div className="yt-dugmeler" role="group" aria-label={`${s.code} durumu`}>
        {DURUM_DUGMELERI.map(([d, ad]) => (
          <button key={d} type="button" aria-pressed={durum === d} onClick={() => onIslem(s, durumDegisikligi(s, d, new Date()))} className={`yt-dugme ${d === 'sil' ? 'sil' : ''}`}>{ad}</button>
        ))}
        <select value={s.phase || ''} onChange={e => tablo.satir(kimlik, { phase: e.target.value })} aria-label={`${s.code} fazı`}>
          <option value="">Faz yok</option>
          {FAZLAR.map(([d, ad]) => <option key={d} value={d}>{ad}</option>)}
        </select>
      </div>

      <div className="yt-ek">
        {!kol ? <NotAlani deger={s.comment || ''} etiket={`${s.code} notu`} onDegis={v => tablo.satir(kimlik, { comment: v })} />
          : s.comment && <p className="whitespace-pre-wrap break-words"><b className="font-semibold">Kemal'in notu:</b> {s.comment}</p>}
        <div className="yt-resimler">
          {resimler.map((ad, i) => <SatirResmi key={ad} ad={ad} alt={`${s.code} görseli ${i + 1}`} onAc={() => onBuyut(ad, `${s.code} · ${s.title}`)} />)}
          {yuklenen?.map(g => (
            <div key={g.ad} className="flex items-center gap-2 max-w-full">
              <img src={g.onizleme} alt={`${s.code} yüklenen görsel`} className="h-[90px] w-auto max-w-32 object-contain rounded-md opacity-60" />
              {g.hata ? (
                <div className="space-y-1 min-w-0">
                  <p className="yt-kucuk">Yüklenemedi: {g.hata}</p>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => void tablo.gorselYeniden(g.ad)} className={DUGME_BOS}><RotateCw className="w-3.5 h-3.5" /> Yeniden dene</button>
                    <button type="button" onClick={() => tablo.gorselBirak(g.ad)} aria-label="Görselden vazgeç" className={DUGME_BOS}><X className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              ) : <span className="yt-kucuk">Yükleniyor…</span>}
            </div>
          ))}
        </div>
        <label className="yt-yukle">Görsel ekle <input type="file" accept="image/*" aria-label={`${s.code} için görsel ekle`} onChange={e => { void resimSec(e.target.files?.[0]); e.target.value = ''; }} /></label>
        {resimHatasi && <p className="yt-kucuk">Görsel eklenemedi: {resimHatasi}</p>}
      </div>

      <div className="yt-gonder">
        {s.handled ? <small>İşlendi{s.handledBy ? ` · ${ustlenenAdi(s.handledBy)}` : ''}</small>
          : yer === 'liste' ? <small>{!sendenBekliyorMu(s) ? 'Göndermedin' : !yalnizAdimMi(s) ? 'Cevabını bekliyor' : s.takenBy ? `${ustlenenAdi(s.takenBy)} adımını bekliyor` : 'Adımını bekliyor'}</small>
          : yer === 'gonder' && <small>{kova === 'park' ? 'Park' : s.takenBy ? `${ustlenenAdi(s.takenBy)} üstlendi` : 'Kol / Kems kutusunda'}</small>}
        {!kol && (yer === 'liste' ? gonder('Gönder') : (
          <>
            {yer === 'gonder'
              ? s.sent && <button type="button" onClick={() => onIslem(s, geriAlDegisikligi())} className="geri">Geri al</button>
              : <button type="button" onClick={() => onIslem(s, listeyeAlDegisikligi(s, new Date()))} className="geri">Listeye al</button>}
            {yer === 'gonder' && !s.sent ? gonder('Gönder') : (kova === 'park' || yer === 'kapandi') && gonder('Yeniden gönder', 'geri')}
          </>
        ))}
      </div>
      {konusma.length > 0 && (
        <div className="yt-konusma">
          {konusma.map(l => <div key={l.i}><b>{ustlenenAdi(l.who)}</b> {l.text} {l.when && <span>{l.when}</span>}</div>)}
        </div>
      )}
      {kol && <div className="yt-kolkutu"><KolAraclari satir={s} /></div>}
    </li>
  );
});
YapilacakKarti.displayName = 'YapilacakKarti';
