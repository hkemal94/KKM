import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, RefreshCw, Undo2, X } from 'lucide-react';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { DURUM_ADI, isleriOku, kimdeAdi, type AjansIsi } from '../../lib/isler';
import { istekEkle, istekleriOku, type KemalIstegi } from '../../lib/kemalIstekleri';
import { onerileriOku, type AjanOnerisi } from '../../lib/ajanOnerileri';
import { ajansOnbelleginiTemizle } from '../../lib/ajansOkuma';
import { kemaldeBekletilenler } from '../../lib/ajansBaglantisi';
import {
  KAPATMA_ADI, bekleyisSuresi, enEskiUstte, ilgiliAjan, kapatmaMetni, kaynakAdi, sendenBekleyenler, type KapatmaSonucu
} from '../../lib/sendenBeklenen';
import { DUGME_BOS, DUGME_LAC, ETIKET, IKINCIL, KART, YAZI, neZaman } from '../anasayfa/stil';

/**
 * İşler ve takvim → Senden beklenenler (3 Aralık, Kemal: Ana sayfa kutusunda "Tümünü gör";
 * "zaten bitirdiğim işler olabilir").
 *
 * Ajansın iş listesinde Kemal'de duran açık işlerin hepsi: ne istendiği, nereden geldiği,
 * ne zamandan beri beklediği, bağlı ajan (yalnız dosyalarda yazıyorsa). Her satırda
 * "Bitti" ve "Artık gerekmiyor": basınca satır düşer, 5 sn "Geri al" görünür; süre dolunca
 * (ya da sayfadan çıkınca) `kkm/istekler.json`'a bir `kapat` satırı yazılır. İş listesine
 * (`kkm/isler.json`) KKM yazmaz; işi Kems kapatır. Kayda (Firestore) hiçbir şey yazılmaz.
 */

/** "Geri al" süresi; Kemal'in isteği (~5 sn) */
const GERI_AL_SURESI = 5_000;

interface Veri { isler: AjansIsi[]; istekler: KemalIstegi[]; oneriler: AjanOnerisi[] }
interface Bekleyen { is: AjansIsi; sonuc: KapatmaSonucu }

const tarihYazisi = (iso?: string) => {
  const t = Date.parse(iso || '');
  return t ? new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) : '';
};

export const SendenBeklenenler: React.FC<{ onAjans: () => void }> = ({ onAjans }) => {
  const anahtar = anahtariOku();
  const [tur, setTur] = useState(0);
  const [veri, setVeri] = useState<Veri | 'yukleniyor' | { hata: string }>('yukleniyor');
  /** Bu ekranda kapatılan (yazılmayı bekleyen ya da yazılan) işler */
  const [gizli, setGizli] = useState<Set<string>>(new Set());
  const [bekleyen, setBekleyen] = useState<Bekleyen | null>(null);
  const [mesaj, setMesaj] = useState<string | null>(null);
  const bekleyenRef = useRef<Bekleyen | null>(null);
  const zamanlayici = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!anahtar) return;
    let iptal = false;
    setVeri('yukleniyor');
    Promise.all([isleriOku(anahtar), istekleriOku(anahtar), onerileriOku(anahtar).catch(() => [] as AjanOnerisi[])])
      .then(([d, istekler, oneriler]) => { if (!iptal) setVeri({ isler: d?.isler || [], istekler, oneriler }); })
      .catch(e => { if (!iptal) setVeri({ hata: e instanceof Error ? e.message : String(e) }); });
    return () => { iptal = true; };
  }, [anahtar, tur]);

  /** Kapatma satırını ajansa yazar (yalnız Kemal bastıktan sonra) */
  const gonder = useCallback((b: Bekleyen) => {
    if (!anahtar) return;
    istekEkle(anahtar, {
      tur: 'kapat', metin: kapatmaMetni(b.is, b.sonuc), isId: b.is.id, sonuc: b.sonuc, ekran: 'Senden beklenenler'
    })
      .then(istekler => setVeri(v => (v && typeof v === 'object' && 'isler' in v ? { ...v, istekler } : v)))
      .catch(e => {
        setGizli(g => { const y = new Set(g); y.delete(b.is.id); return y; });
        setMesaj(`"${b.is.metin.slice(0, 60)}" ajansa gönderilemedi, listeye geri döndü (${e instanceof Error ? e.message : String(e)}).`);
      });
  }, [anahtar]);

  /** Bekleyen kapatmayı hemen gönderir */
  const simdiGonder = useCallback(() => {
    if (zamanlayici.current) clearTimeout(zamanlayici.current);
    zamanlayici.current = null;
    const b = bekleyenRef.current;
    bekleyenRef.current = null;
    setBekleyen(null);
    if (b) gonder(b);
  }, [gonder]);

  // Sayfadan çıkılırsa Kemal'in bastığı kapatma kaybolmasın
  useEffect(() => () => {
    if (zamanlayici.current) clearTimeout(zamanlayici.current);
    const b = bekleyenRef.current;
    bekleyenRef.current = null;
    if (b) gonder(b);
  }, [gonder]);

  const liste = useMemo(() => (veri && typeof veri === 'object' && 'isler' in veri ? enEskiUstte(sendenBekleyenler(veri.isler, veri.istekler, gizli)) : []), [veri, gizli]);
  const bekletilenler = useMemo(() => (veri && typeof veri === 'object' && 'isler' in veri ? kemaldeBekletilenler(veri.isler) : []), [veri]);
  const kapatilanlar = useMemo(() => {
    if (!(veri && typeof veri === 'object' && 'isler' in veri)) return [];
    const isler = new Map(veri.isler.map(i => [i.id, i]));
    return veri.istekler.filter(i => i.tur === 'kapat').map(i => ({ istek: i, is: i.isId ? isler.get(i.isId) : undefined })).reverse();
  }, [veri]);

  if (!anahtar) {
    return (
      <section className={`${KART} p-4 space-y-2`}>
        <p className={`text-[13px] font-semibold ${YAZI}`}>Senden beklenenler</p>
        <p className={`text-[12px] ${IKINCIL}`}>Bu tarayıcıda GitHub anahtarı yok; ajansın iş listesi okunamıyor. Anahtar Ajanlar ve otomasyonlar → Ajans bağlantısı'nda bir kez girilir.</p>
        <button type="button" onClick={onAjans} className={DUGME_BOS}>Ajans bağlantısı</button>
      </section>
    );
  }

  const kapat = (is: AjansIsi, sonuc: KapatmaSonucu) => {
    if (bekleyenRef.current) simdiGonder(); // önceki "Geri al" süresi beklenmez
    setMesaj(null);
    setGizli(g => new Set(g).add(is.id));
    const b = { is, sonuc };
    bekleyenRef.current = b;
    setBekleyen(b);
    zamanlayici.current = setTimeout(simdiGonder, GERI_AL_SURESI);
  };

  const geriAl = () => {
    if (zamanlayici.current) clearTimeout(zamanlayici.current);
    zamanlayici.current = null;
    const b = bekleyenRef.current;
    bekleyenRef.current = null;
    setBekleyen(null);
    if (b) setGizli(g => { const y = new Set(g); y.delete(b.is.id); return y; });
  };

  const veriVar = veri && typeof veri === 'object' && 'isler' in veri ? veri : null;

  const satir = (i: AjansIsi) => {
    const sure = bekleyisSuresi(i.tarih);
    const ajan = veriVar ? ilgiliAjan(i, veriVar.istekler, veriVar.oneriler) : undefined;
    return (
      <li key={i.id} className="py-2.5 border-t border-[#CFC5B4]/70 dark:border-[#3A3A3A] first:border-t-0 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-3">
        <div className="flex-1 min-w-0 space-y-0.5">
          <p className={`text-[13px] leading-snug ${YAZI} break-words`}>{i.metin}</p>
          <p className={`text-[11px] ${IKINCIL}`}>
            {sure && <b className="text-[#F26B6F] font-semibold">{sure} bekliyor</b>}
            {sure && tarihYazisi(i.tarih) ? ` · ${tarihYazisi(i.tarih)}` : ''}
            {i.durum !== 'yeni' ? `${sure ? ' · ' : ''}${DURUM_ADI[i.durum]}` : ''}
          </p>
          <p className={`text-[11px] ${IKINCIL}`}>
            Nereden: <span className={YAZI}>{kaynakAdi(i)}</span> · Listeye yazan: Kems{ajan ? ` · ilgili ajan: ${kimdeAdi(ajan)}` : ''}
          </p>
          {i.not && <p className={`text-[11px] leading-snug ${IKINCIL} line-clamp-2 break-words`} title={i.not}>Ajansın notu: {i.not}</p>}
        </div>
        <div className="flex gap-1.5 shrink-0">
          <button type="button" onClick={() => kapat(i, 'bitti')} className={`${DUGME_LAC} flex-1 sm:flex-none`}><Check className="w-3.5 h-3.5" /> Bitti</button>
          <button type="button" onClick={() => kapat(i, 'gereksiz')} className={`${DUGME_BOS} flex-1 sm:flex-none`}><X className="w-3.5 h-3.5" /> Artık gerekmiyor</button>
        </div>
      </li>
    );
  };

  return (
    <div className="space-y-3">
      <section className={`${KART} p-4`}>
        <div className="flex items-center gap-2">
          <div className={`flex-1 ${ETIKET}`}>Senden beklenenler{veriVar ? ` · ${liste.length}` : ''}</div>
          <button type="button" onClick={() => { ajansOnbelleginiTemizle(); setTur(t => t + 1); }} className={`${DUGME_BOS} shrink-0`}><RefreshCw className="w-3.5 h-3.5" /> Yenile</button>
        </div>
        <p className={`mt-1 text-[11px] ${IKINCIL}`}>
          Ajansın iş listesinde senin üzerinde duran işler; en uzun bekleyen üstte. Bitirdiğin ya da artık gerekmeyen işe bas: satır düşer, haber Kems'e gider; Kems işi listeden kapatır.
        </p>
        {mesaj && <p className={`mt-2 text-[12px] ${YAZI}`}>{mesaj}</p>}
        {veri === 'yukleniyor' && <p className={`mt-2 text-[12px] ${IKINCIL}`}>Okunuyor…</p>}
        {veri && typeof veri === 'object' && 'hata' in veri && (
          <p className={`mt-2 text-[12px] ${YAZI}`}>Okunamadı ({veri.hata}). <button type="button" onClick={onAjans} className="underline cursor-pointer">Ajans bağlantısı</button></p>
        )}
        {veriVar && (liste.length
          ? <ul className="mt-1">{liste.map(satir)}</ul>
          : <p className={`mt-2 text-[12px] ${IKINCIL}`}>Senden beklenen iş yok.</p>)}
      </section>

      {bekletilenler.length > 0 && (
        <details className={`${KART} p-4`}>
          <summary className={`${ETIKET} cursor-pointer`}>Bekletilen · {bekletilenler.length} · sayıya girmez</summary>
          <p className={`mt-1 text-[11px] ${IKINCIL}`}>"Sonra", "beklesin" dediğin işler. Açmak istediğini Kems'e söyle; Kems yeniden senin listene alır.</p>
          <ul className="mt-1">
            {bekletilenler.map(i => (
              <li key={i.id} className="py-1.5 border-t border-[#CFC5B4]/70 dark:border-[#3A3A3A] first:border-t-0">
                <span className={`text-[12px] leading-snug ${YAZI} line-clamp-2`}>{i.metin}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {kapatilanlar.length > 0 && (
        <section className={`${KART} p-4`}>
          <div className={ETIKET}>Kapattıkların · Kems'e gitti · {kapatilanlar.length}</div>
          <p className={`mt-1 text-[11px] ${IKINCIL}`}>Kems sıradaki çalışmasında işi kapatır; kapatınca buradan kalkar.</p>
          <ul className="mt-1">
            {kapatilanlar.map(({ istek, is }) => (
              <li key={istek.id} className="py-1.5 border-t border-[#CFC5B4]/70 dark:border-[#3A3A3A] first:border-t-0 flex items-baseline gap-2">
                <i className="not-italic shrink-0 px-1.5 py-0.5 rounded bg-[#F3EFE8] dark:bg-[#2F2F2F] text-[9px] font-mono font-bold tracking-wider text-[#6A5E4C] dark:text-[#B8B6B2]">
                  {(istek.sonuc ? KAPATMA_ADI[istek.sonuc] : 'Kapatıldı').toLocaleUpperCase('tr')}
                </i>
                <span className={`flex-1 min-w-0 text-[12px] leading-snug ${YAZI} line-clamp-2`}>{is?.metin || istek.metin}</span>
                <span className={`shrink-0 text-[10px] ${IKINCIL}`}>{neZaman(Date.parse(istek.tarih))}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {bekleyen && (
        <div role="status" className="fixed bottom-20 lg:bottom-6 inset-x-3 lg:inset-x-auto lg:left-1/2 lg:-translate-x-1/2 z-40 lg:w-[min(92vw,520px)] flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[#0E1C4F] dark:bg-[#525252] text-[#F3EFE8] shadow-lg">
          <span className="flex-1 min-w-0 text-[12px] leading-snug truncate"><b>{KAPATMA_ADI[bekleyen.sonuc]}</b> · {bekleyen.is.metin}</span>
          <button type="button" onClick={geriAl} className="shrink-0 min-h-11 lg:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[#F3EFE8] text-[#0E1C4F] dark:text-[#1C1C1C] hover:opacity-90 cursor-pointer">
            <Undo2 className="w-3.5 h-3.5" /> Geri al
          </button>
        </div>
      )}
    </div>
  );
};

export default SendenBeklenenler;
