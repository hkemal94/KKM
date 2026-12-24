import React, { useState } from 'react';
import { Copy, ExternalLink } from 'lucide-react';
import type { Item } from '../../types';
import { gonderiBilgisi, type TiktokBilgisi } from '../../lib/sosyal';
import {
  TICARI, TIKTOK_HESAPLARI, TIKTOK_ILERI_GUN, enErkenZamanlama, kolDegisenler, kolDurumu, kolEksikleri, kolGeriAl,
  kolaVer, tiktokYazisi, tiktokZamani, zamanlandiYap
} from '../../lib/tiktokKol';
import { zamanYazisi } from '../../lib/yayin';
import { DUGME_BOS, DUGME_LAC, ETIKET, IKINCIL, YAZI } from '../anasayfa/stil';
import { ALAN, BAG, EvetHayir, KUTU, UYARI } from './YoutubeZamanla';

/**
 * Gönderi kartında "TikTok · Kol" (24 Aralık, Kemal; A33). Kemal bilgileri tamamlayıp "Kol'a ver"e basar; Kol aynı
 * yerden okur, TikTok Studio'da zamanlar, "Zamanlandı"ya basar. Buradan TikTok'a hiçbir şey gitmez, aşama değişmez.
 * Yazı ve saat kartın kendi alanlarıdır; verildikten sonra değişirse Kol'un adımları kapanır, yeniden vermek gerekir.
 */
export const TiktokKol: React.FC<{ item: Item; /** Alan değişikliği; kart gibi biriktirip kaydeder */ onAlan: (t: TiktokBilgisi) => void; /** Durum düğmesi; hemen kaydeder */ onHemen: (t: TiktokBilgisi) => Promise<void> }> = ({ item, onAlan, onHemen }) => {
  const [bekle, setBekle] = useState(false);
  const [hata, setHata] = useState('');
  const [kopyalanan, setKopyalanan] = useState('');

  const t = gonderiBilgisi(item).tiktok || {};
  const durum = kolDurumu(item);
  const simdi = Date.now();
  const zaman = tiktokZamani(item);
  const yazi = tiktokYazisi(item);
  const eksik = kolEksikleri(item, simdi);
  const degisen = kolDegisenler(item);
  const erken = enErkenZamanlama(zaman, simdi);
  const gecti = !!zaman && new Date(zaman).getTime() <= simdi;

  const bas = async (yeni: TiktokBilgisi) => {
    setBekle(true); setHata('');
    try { await onHemen(yeni); } catch { setHata('Kaydedilemedi, yeniden dene.'); }
    setBekle(false);
  };
  const kopyala = async () => {
    setHata('');
    try { await navigator.clipboard.writeText(yazi); setKopyalanan(yazi); } catch { setHata('Kopyalanamadı; yazıyı seçip kopyala.'); }
  };

  const Eksik = eksik.length > 0 && <p className={`text-[11.5px] leading-snug ${IKINCIL}`}>Eksik: {eksik.join(', ')}.</p>;
  const Erken = erken && <p className={`text-[11.5px] leading-snug ${IKINCIL}`}>TikTok yaklaşık {TIKTOK_ILERI_GUN} gün sonrasına kadar zamanlıyor. Kol bunu en erken {erken} girebilir.</p>;
  const Yeniden = t.yeniden && <p className={UYARI}>Daha önce Kol'a verilmişti. TikTok Studio'da zamanlanmışı duruyorsa önce oradan silinmeli.</p>;
  const Hata = hata && <p role="alert" className={UYARI}>{hata}</p>;

  if (durum === 'verilmedi') return (
    <div className={KUTU}>
      <div className={ETIKET}>TikTok · Kol</div>
      <label className="block"><span className={`block mb-1 text-[11px] ${IKINCIL}`}>Videonun Drive bağlantısı</span>
        <input type="url" value={t.video || ''} onChange={e => onAlan({ ...t, video: e.target.value })} className={ALAN} /></label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block min-w-0"><span className={`block mb-1 text-[11px] ${IKINCIL}`}>Hesap</span>
          <select value={t.hesap || ''} onChange={e => onAlan({ ...t, hesap: e.target.value })} className={ALAN}>
            <option value="">Seç…</option>{TIKTOK_HESAPLARI.map(h => <option key={h.id} value={h.id}>{h.ad}</option>)}
          </select></label>
        <label className="block min-w-0"><span className={`block mb-1 text-[11px] ${IKINCIL}`}>Ticari içerik mi?</span>
          <select value={t.ticari || ''} onChange={e => onAlan({ ...t, ticari: TICARI.find(x => x.id === e.target.value)?.id || '' })} className={ALAN}>
            <option value="">Seç…</option>{TICARI.map(x => <option key={x.id} value={x.id}>{x.ad}</option>)}
          </select></label>
      </div>
      <EvetHayir soru="Yapay zekâ etiketi konsun mu?" not="Yapay zekâyla üretilmiş görüntü ya da ses" deger={t.yapay ?? null} onSec={v => onAlan({ ...t, yapay: v })} />
      {Yeniden}{Erken}
      {Eksik || <p className={`text-[11.5px] leading-snug ${IKINCIL}`}>Yazı, etiketler, gün ve saat karttan alınır.</p>}
      <button type="button" disabled={bekle || eksik.length > 0} onClick={() => void bas(kolaVer(item, Date.now()))} className={`${DUGME_LAC} w-full lg:min-h-9`}>Kol'a ver</button>
      {Hata}
    </div>
  );

  const hesap = TIKTOK_HESAPLARI.find(h => h.id === t.hesap);
  const satirlar: Array<[string, React.ReactNode]> = [
    ['Hesap', hesap ? `${hesap.ad} · ${hesap.hesap}` : 'seçilmedi'],
    ['Yayın', zaman ? `${zamanYazisi(zaman)} (İstanbul)` : 'saat yok'],
    ['Video', <a href={t.video} target="_blank" rel="noreferrer" className={BAG}>Drive'da aç <ExternalLink className="w-3 h-3" /></a>],
    ['Yazı', yazi || 'boş'],
    ['Ticari içerik', TICARI.find(x => x.id === t.ticari)?.ad || 'seçilmedi'],
    ['Yapay zekâ', t.yapay ? 'Evet, etiketi aç' : 'Hayır']
  ];
  return (
    <div className={KUTU}>
      <div className={ETIKET}>TikTok · {durum === 'kolda' ? "Kol'da" : 'zamanlandı'}</div>
      {degisen.length > 0 ? (<>
        <p role="alert" className={UYARI}><b>{durum === 'kolda' ? "Kol'a verildikten sonra değişti" : 'Zamanlandıktan sonra değişti'}:</b> {degisen.join(', ')}. {durum === 'kolda' ? 'Yeniden vermeden Kol zamanlamaz.' : "TikTok'taki eski hâliyle duruyor."}</p>
        {Eksik}
      </>) : durum === 'kolda' ? (<>
        <dl className="grid grid-cols-[5.5rem_1fr] items-baseline gap-x-2 gap-y-1.5 text-[12px] leading-snug">
          {satirlar.map(([ad, d]) => <React.Fragment key={ad}><dt className={IKINCIL}>{ad}</dt><dd className={`min-w-0 break-words whitespace-pre-line max-h-28 overflow-y-auto ${YAZI}`}>{d}</dd></React.Fragment>)}
        </dl>
        {Yeniden}{Erken}
        {gecti && <p className={UYARI}>Yayın saati geçti. Zamanlanmadıysa karttan yeni saat seç.</p>}
      </>) : (
        <p className={`text-[12.5px] leading-snug ${YAZI}`}><b>{hesap?.ad}</b> · {zaman && zamanYazisi(zaman)}
          {gecti && <span className={`block text-[11.5px] ${IKINCIL}`}>Yayınlandığını TikTok'ta görünce yukarıdaki "Paylaşıldı mı?" düğmesine bas.</span>}</p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {degisen.length > 0 && <button type="button" disabled={bekle || eksik.length > 0} onClick={() => void bas(kolaVer(item, Date.now()))} className={`${DUGME_LAC} flex-1`}>Kol'a yeniden ver</button>}
        {!degisen.length && durum === 'kolda' && (<>
          <button type="button" onClick={() => void kopyala()} className={DUGME_BOS}><Copy className="w-3 h-3" /> {kopyalanan === yazi ? 'Kopyalandı' : 'Yazıyı kopyala'}</button>
          <button type="button" disabled={bekle} onClick={() => void bas(zamanlandiYap(item, Date.now()))} className={`${DUGME_LAC} flex-1`}>Zamanlandı</button>
        </>)}
        <button type="button" disabled={bekle} onClick={() => void bas(kolGeriAl(item))} className={`min-h-11 lg:min-h-0 px-1 text-[11px] underline cursor-pointer ${IKINCIL}`}>Geri al</button>
      </div>
      {Hata}
    </div>
  );
};
