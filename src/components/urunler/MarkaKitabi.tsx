import React, { useState } from 'react';
import { BookOpen, Check, ExternalLink, FileText, RefreshCw, Send } from 'lucide-react';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { markaKitiniOku } from '../../lib/markaKiti';
import { ajansPdfAc } from '../marka/BrandBoard';
import { istekEkle } from '../../lib/kemalIstekleri';
import { DUGME_BOS, DUGME_LAC, ETIKET, IKINCIL, KART, YAZI } from '../anasayfa/stil';

/**
 * Marka kitabı kartı (14 Kasım, Kemal: görünüş taslağı "Evet, bu hâliyle yap").
 * "Kitabı güncelle" ajan düğmesinin yolunu aynen kullanır: ajansın deposundaki
 * `kkm/istekler.json`'a tek istek yazar (`lib/kemalIstekleri.ts`). KKM
 * kayıtlarına hiçbir şey yazılmaz; yalnız Kemal düğmeye basınca istek gider.
 * Haftalık pazartesi kontrolü ajansın işidir, burada kod yok.
 * 10 Aralık: kitap artık ajansın marka kitinden üretilir; kart kitabın sayfasını
 * (claude.ai) ve PDF'ini açar. 22 Aralık: PDF'in KKM'deki kopyası kalktı; düğme ajansın deposundaki
 * güncel kitabı (kit.json → `markalarKitabi`) bu tarayıcıdaki anahtarla okur.
 */
const KITAP_SAYFASI = 'https://claude.ai/artifact/BtKNzvnSW9jEfGsFVzuDkP';
const ISTEK_METNI = "Marka kitabını ve PDF'ini marka kartlarının son hâline göre güncelle.";

export const MarkaKitabi: React.FC = () => {
  const [durum, setDurum] = useState<'bos' | 'gidiyor' | 'gitti'>('bos');
  const [hata, setHata] = useState<string | null>(null);
  const anahtar = anahtariOku();

  const gonder = async () => {
    if (!anahtar || durum !== 'bos') return;
    setDurum('gidiyor');
    setHata(null);
    try {
      await istekEkle(anahtar, { tur: 'istek', metin: ISTEK_METNI, ekran: 'Marka ve merch' });
      setDurum('gitti');
    } catch (e) {
      setHata(`Gönderilemedi: ${e instanceof Error ? e.message : String(e)}. Tekrar dene.`);
      setDurum('bos');
    }
  };

  const [pdfAciliyor, setPdfAciliyor] = useState(false);
  const pdfAc = async () => {
    if (!anahtar || pdfAciliyor) return;
    setPdfAciliyor(true);
    setHata(null);
    try {
      await ajansPdfAc(anahtar, async () => {
        const yol = (await markaKitiniOku(anahtar))?.markalarKitabi;
        if (!yol) throw new Error('kitte kitabın PDF\'i yok');
        return yol;
      });
    } catch (e) {
      setHata(`PDF açılamadı: ${e instanceof Error ? e.message : String(e)}.`);
    } finally { setPdfAciliyor(false); }
  };

  return (
    <section className={`${KART} p-3`}>
      <div className="flex items-center gap-2.5">
        <BookOpen className="w-5 h-5 shrink-0 text-[#F26B6F]" />
        <div className="flex-1 min-w-0">
          <p className={ETIKET}>Markalar Kitabı</p>
          <p className={`text-[13px] font-semibold ${YAZI}`}>Bütün markaların kitleri tek yerde</p>
        </div>
        <button type="button" onClick={() => void gonder()} disabled={!anahtar || durum !== 'bos'} className={DUGME_LAC}>
          {durum === 'gitti'
            ? <><Check className="w-3.5 h-3.5" /> Gönderildi</>
            : <><RefreshCw className="w-3.5 h-3.5" /> {durum === 'gidiyor' ? 'Gönderiliyor…' : 'Kitabı güncelle'}</>}
        </button>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-2">
        <a href={KITAP_SAYFASI} target="_blank" rel="noopener noreferrer" className={DUGME_BOS}>
          <ExternalLink className="w-3.5 h-3.5" /> Markalar Kitabı'nı aç
        </a>
        <button type="button" onClick={() => void pdfAc()} disabled={!anahtar || pdfAciliyor} className={DUGME_BOS}>
          <FileText className="w-3.5 h-3.5" /> {pdfAciliyor ? 'Açılıyor…' : 'PDF'}
        </button>
      </div>
      <p className={`mt-2 text-[11px] leading-relaxed ${IKINCIL}`}>
        Ajans, marka kartlarındaki son hâle göre Markalar Kitabı'nı ve PDF'ini marka kitinden yeniden üretir. Her pazartesi sabah turunda Pinterest markalar panosu ve marka kartları da kontrol edilir.
      </p>
      {!anahtar && (
        <p className={`mt-2 text-[12px] ${IKINCIL}`}>Bu tarayıcıda GitHub anahtarı yok; PDF açılamaz, istek ajansa gidemez. Anahtar Ajanlar ve otomasyonlar → Ajans bağlantısı'nda bir kez girilir.</p>
      )}
      {durum === 'gitti' && (
        <p className={`mt-2.5 px-3 py-2 rounded-lg bg-[#F3EFE8] dark:bg-[#2F2F2F] text-[12px] flex gap-2 items-start ${YAZI}`}>
          <Send className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span><b className="font-semibold">İstek ajansa gitti;</b> kitap güncellenince Onay bekleyenler'e düşer.</span>
        </p>
      )}
      {hata && <p className={`mt-2.5 px-3 py-2 rounded-lg bg-[#F3EFE8] dark:bg-[#2F2F2F] text-[12px] ${YAZI}`}>{hata}</p>}
    </section>
  );
};
