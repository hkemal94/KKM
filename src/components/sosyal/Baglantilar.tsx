import React, { useState } from 'react';
import { ChevronDown, Copy } from 'lucide-react';
import { auth } from '../../lib/firebase';
import { SAHIP_AYARI_YOK } from '../../lib/sahipliIstek';
import { YAYIN_PLATFORMLARI, YOL_YAZISI, type BagliKanal } from '../../lib/yayin';
import { useYayin, youtubeBagla, youtubeKes } from '../../lib/yayinTakibi';
import { DUGME_BOS, DUGME_LAC, ETIKET, IKINCIL, KART, YAZI } from '../anasayfa/stil';

/**
 * Sosyal medya → Bağlantılar (24 Aralık, Kemal). Her platform tek satır: bağlı (hesap adı), bağlı değil, sırada, elle,
 * sonra. Kapalı durur; başlığı YouTube'un hâlini yazar. Anahtar burada görünmez ve sorulmaz: bağlama Google'ın kendi
 * ekranında olur, anahtar yalnız sunucuda durur.
 */
const Kanal: React.FC<{ k: BagliKanal; onHata: (s: string) => void }> = ({ k, onHata }) => {
  const [onay, setOnay] = useState(false);
  const [bekle, setBekle] = useState(false);
  const kes = async () => {
    setBekle(true);
    try { if (!await youtubeKes(k.id)) onHata("KKM'den kalktı; Google'daki izin kaldırılamadı. Google hesabındaki bağlı uygulamalardan kaldır."); }
    catch (h) { onHata(h instanceof Error ? h.message : 'Olmadı'); setBekle(false); }
  };
  return (
    <li className="flex flex-wrap items-center gap-2 min-h-9">
      <span className={`flex-1 min-w-0 truncate text-[12.5px] font-semibold ${YAZI}`}>{k.ad}</span>
      {onay ? (<>
        <span className={`text-[11px] ${IKINCIL}`}>Bağlantı kesilsin mi?</span>
        <button type="button" onClick={() => setOnay(false)} disabled={bekle} className={DUGME_BOS}>Vazgeç</button>
        <button type="button" onClick={() => void kes()} disabled={bekle} className={DUGME_LAC}>{bekle ? 'Kesiliyor…' : 'Evet, kes'}</button>
      </>) : <button type="button" onClick={() => setOnay(true)} className={`min-h-11 lg:min-h-0 px-1 text-[11px] underline cursor-pointer ${IKINCIL}`}>Bağlantıyı kes</button>}
    </li>
  );
};

export const Baglantilar: React.FC = () => {
  const { durum, sorun } = useYayin();
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const [kopyalandi, setKopyalandi] = useState(false);
  const kanallar = durum?.youtube.kanallar || [];
  const youtube = sorun ? sorun.yazi : !durum ? 'okunuyor…' : durum.kasaSorunu || (!durum.youtube.ayarVar ? 'yükleme bağlantısı kurulmadı' : kanallar.length ? `bağlı · ${kanallar.map(k => k.ad).join(', ')}` : 'bağlı değil');
  const baglanir = !!durum && !durum.kasaSorunu && durum.youtube.ayarVar;
  const bagla = async () => {
    setBekle(true); setHata('');
    try { await youtubeBagla(); } catch (h) { setHata(h instanceof Error ? h.message : 'Olmadı'); setBekle(false); }
  };
  const uid = auth.currentUser?.uid;
  return (
    <details className={`group ${KART} px-3`}>
      <summary className="flex items-center gap-2 min-h-11 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        <span className={ETIKET}>Bağlantılar</span>
        <span className={`flex-1 min-w-0 truncate text-[12px] ${IKINCIL}`}>YouTube: {youtube}</span>
        <ChevronDown className={`w-4 h-4 shrink-0 transition-transform group-open:rotate-180 ${IKINCIL}`} />
      </summary>
      <div className="pb-3">
        {sorun?.kod === SAHIP_AYARI_YOK && uid && (
          <div className="mb-2 rounded-lg bg-[#F3EFE8] dark:bg-[#1C1C1C] px-2.5 py-2 space-y-1.5">
            <p className={`text-[12px] leading-snug ${YAZI}`}>Sunucu KKM'nin sahibini henüz bilmiyor. Aşağıdaki kimlik, Cloud Run'daki <b>KKM_SAHIP_UID</b> ayarına yazılınca bağlantılar ve sayılar açılır.</p>
            <button type="button" onClick={() => void navigator.clipboard.writeText(uid).then(() => setKopyalandi(true)).catch(() => setHata('Kopyalanamadı'))} className={DUGME_BOS}><Copy className="w-3 h-3" /> {kopyalandi ? 'Kopyalandı' : 'Kimliğimi kopyala'}</button>
          </div>
        )}
        <ul className="divide-y divide-[#CFC5B4]/60 dark:divide-[#3A3A3A]">
          {YAYIN_PLATFORMLARI.map(p => (
            <li key={p.id} className="py-1">
              <div className="flex items-center gap-2 min-h-9">
                <span className={`w-20 shrink-0 text-[12.5px] font-semibold ${YAZI}`}>{p.ad}</span>
                <span className={`flex-1 min-w-0 text-[12px] ${IKINCIL}`}>{p.yol === 'api' ? (kanallar.length ? 'bağlı' : youtube) : YOL_YAZISI[p.yol]}</span>
                {p.id === 'youtube' && baglanir && <button type="button" onClick={() => void bagla()} disabled={bekle} className={kanallar.length ? DUGME_BOS : DUGME_LAC}>{bekle ? 'Açılıyor…' : kanallar.length ? 'Kanal ekle' : 'Bağla'}</button>}
              </div>
              {p.id === 'youtube' && kanallar.length > 0 && <ul className="pl-3 border-l-2 border-[#CFC5B4] dark:border-[#3A3A3A]">{kanallar.map(k => <Kanal key={k.id} k={k} onHata={setHata} />)}</ul>}
              {p.id === 'youtube' && baglanir && <p className={`pb-1 text-[11px] leading-snug ${IKINCIL}`}>Google'ın ekranı açılır; yönettiğin kanallardan bağlanacak olanı orada seç.</p>}
            </li>
          ))}
        </ul>
        {hata && <p role="alert" className="mt-2 text-[12px] text-[#B23A40] dark:text-[#F26B6F]">{hata}</p>}
      </div>
    </details>
  );
};
