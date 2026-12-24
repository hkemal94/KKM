import React, { useEffect, useState } from 'react';
import { ChevronDown, Copy, ExternalLink } from 'lucide-react';
import { auth } from '../../lib/firebase';
import { SAHIP_AYARI_YOK } from '../../lib/sahipliIstek';
import { KAYIT_GUNU, YAYIN_PLATFORMLARI, YOL_YAZISI, eskiKayitlar, kesmeOzeti, sahipsizKanallar, zamanYazisi, type BagliKanal, type IzinDurumu, type YayinIsi } from '../../lib/yayin';
import { eskileriSil, izinlereBak, useYayin, yayinDurumunuOku, youtubeBagla, youtubeKes } from '../../lib/yayinTakibi';
import { DUGME_BOS, DUGME_LAC, ETIKET, IKINCIL, KART, YAZI } from '../anasayfa/stil';

/**
 * Sosyal medya → Bağlantılar (24 Aralık, Kemal). Her platform tek satır: bağlı (hesap adı), bağlı değil, sırada, Kol,
 * sonra. Kapalı durur; başlığı YouTube'un hâlini yazar. Anahtar burada görünmez ve sorulmaz: bağlama Google'ın kendi
 * ekranında olur, anahtar yalnız sunucuda durur. Bağlantı kesilince o kanalın gönderim kayıtları da silinir; ne
 * silineceği ve saati gelmemiş videolar basmadan önce yazar. Açılınca kanalların izni Google'a sorulur (yalnız okuma);
 * 30 günü geçmiş gönderim kaydı varsa silme düğmesi çıkar.
 */
const KIRMIZI = 'text-[#B23A40] dark:text-[#F26B6F]';

/** Onay ekranındaki gönderi: başlık, saat, varsa Studio bağlantısı */
const Satir: React.FC<{ is: YayinIsi }> = ({ is }) => (
  <li className={`flex items-center gap-2 text-[12px] leading-snug ${YAZI}`}>
    <span className="flex-1 min-w-0 break-words"><b>{is.baslik}</b> · {zamanYazisi(is.yayinZamani)}</span>
    {is.videoId && <a href={`https://studio.youtube.com/video/${is.videoId}/edit`} target="_blank" rel="noreferrer" className={`shrink-0 inline-flex items-center gap-1 min-h-11 lg:min-h-0 font-semibold underline ${KIRMIZI}`}>Studio <ExternalLink className="w-3 h-3" /></a>}
  </li>
);

const Kanal: React.FC<{ k: BagliKanal; isler: YayinIsi[]; /** Bağlantısı eskiden kesilmiş, yalnız kaydı kalmış */ sahipsiz?: boolean; izin?: IzinDurumu; onBagla: () => void; baskaVar: boolean; onSonuc: (s: { hata?: string; bilgi?: string }) => void }> = ({ k, isler, sahipsiz, izin, onBagla, baskaVar, onSonuc }) => {
  const [onay, setOnay] = useState(false);
  const [bekle, setBekle] = useState(false);
  const o = kesmeOzeti(isler, k.id, Date.now());
  const ac = async () => { setBekle(true); onSonuc({}); await yayinDurumunuOku(); setBekle(false); setOnay(true); };
  const kes = async () => {
    setBekle(true); onSonuc({});
    try {
      const c = await youtubeKes(k.id, o.kayitlar);
      onSonuc({
        bilgi: `${k.ad}: ${sahipsiz ? '' : 'bağlantı kesildi, '}${c.silinen} gönderim kaydı silindi.`,
        ...(c.googledaKalkti ? {} : { hata: "Google'daki izin kaldırılamadı. Google hesabındaki bağlı uygulamalardan kaldır." })
      });
    } catch (h) { onSonuc({ hata: h instanceof Error ? h.message : 'Olmadı' }); }
    setBekle(false);
  };
  const kayit = `${o.kayitlar.length} gönderim kaydı (başlık, saat, dosya adı, video kimliği)`;
  return (
    <li className="py-1">
      <div className="flex flex-wrap items-center gap-2 min-h-9">
        <span className={`flex-1 min-w-0 truncate text-[12.5px] font-semibold ${YAZI}`}>{k.ad}{sahipsiz && <span className={`font-normal ${IKINCIL}`}> · bağlı değil, kaydı duruyor</span>}</span>
        {!onay && <button type="button" onClick={() => void ac()} disabled={bekle} className={`min-h-11 lg:min-h-0 px-1 text-[11px] underline cursor-pointer ${IKINCIL}`}>{bekle ? 'Bakılıyor…' : sahipsiz || izin === 'kalkmis' ? 'Kayıtlarını sil' : 'Bağlantıyı kes'}</button>}
      </div>
      {izin === 'kalkmis' && !onay && <div className="flex flex-wrap items-center gap-2 pb-1">
        <p className={`flex-1 min-w-[12rem] text-[12px] leading-snug ${KIRMIZI}`}>Google'daki izin kalkmış; kayıtlarını sil ya da yeniden bağla.</p>
        <button type="button" onClick={onBagla} className={DUGME_BOS}>Yeniden bağla</button>
      </div>}
      {izin === 'bakilamadi' && !onay && <p className={`pb-1 text-[11.5px] leading-snug ${IKINCIL}`}>Google'daki izne şu an bakılamadı.</p>}
      {onay && (
        <div className="mt-1 mb-2 rounded-lg bg-[#F3EFE8] dark:bg-[#1C1C1C] px-2.5 py-2.5 space-y-2">
          <p className={`text-[12px] leading-snug ${YAZI}`}><b>KKM'den silinecek:</b> {sahipsiz ? kayit : `kanalın adı ve bağlantı anahtarı${o.kayitlar.length ? `, ${kayit}` : ''}`}. Geri gelmez.</p>
          {o.bekleyen.length > 0 && <div className="space-y-1">
            <p className={`text-[12px] leading-snug ${KIRMIZI}`}><b>Saati gelmemiş {o.bekleyen.length} video</b> YouTube'da kalır ve saatinde yayınlanır. İstemiyorsan önce Studio'dan kaldır.</p>
            <ul className="space-y-1">{o.bekleyen.map(i => <Satir key={i.gonderiId} is={i} />)}</ul>
          </div>}
          {o.yarim.length > 0 && <div className="space-y-1">
            <p className={`text-[12px] leading-snug ${KIRMIZI}`}><b>Bitmemiş {o.yarim.length} yükleme</b> bırakılır. Son anda bitmişse video YouTube'da kalır; Studio'ya bak.</p>
            <ul className="space-y-1">{o.yarim.map(i => <Satir key={i.gonderiId} is={i} />)}</ul>
          </div>}
          {o.belirsiz.length > 0 && <div className="space-y-1">
            <p className={`text-[12px] leading-snug ${KIRMIZI}`}><b>Sonucu belli olmayan {o.belirsiz.length} yükleme:</b> video YouTube'da olabilir; Studio'ya bak.</p>
            <ul className="space-y-1">{o.belirsiz.map(i => <Satir key={i.gonderiId} is={i} />)}</ul>
          </div>}
          <p className={`text-[11.5px] leading-snug ${IKINCIL}`}>YouTube'daki videolar silinmez.{o.kayitlar.length > 0 && ' Kartlardaki YouTube bilgisi kalkar; aynı gönderiyi yeniden zamanlarsan ikinci video yüklenir.'}{baskaVar && ' Öbür kanalın bağlantısı ve kayıtları kalır.'}</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setOnay(false)} disabled={bekle} className={DUGME_BOS}>Vazgeç</button>
            <button type="button" onClick={() => void kes()} disabled={bekle} className={DUGME_LAC}>{bekle ? 'Siliniyor…' : sahipsiz ? 'Evet, sil' : 'Evet, kes ve sil'}</button>
          </div>
        </div>
      )}
    </li>
  );
};

/** YouTube'un 30 gün kuralı: süresi dolmuş gönderim kayıtları, önce liste sonra onay */
const Eskiler: React.FC<{ isler: YayinIsi[]; onSonuc: (s: { hata?: string; bilgi?: string }) => void }> = ({ isler, onSonuc }) => {
  const [onay, setOnay] = useState(false);
  const [bekle, setBekle] = useState(false);
  const l = eskiKayitlar(isler, Date.now());
  if (!l.length) return null;
  const ac = async () => { setBekle(true); onSonuc({}); await yayinDurumunuOku(); setBekle(false); setOnay(true); };
  const sil = async () => {
    setBekle(true); onSonuc({});
    try { onSonuc({ bilgi: `${await eskileriSil(l)} eski gönderim kaydı silindi.` }); setOnay(false); } catch (h) { onSonuc({ hata: h instanceof Error ? h.message : 'Olmadı' }); }
    setBekle(false);
  };
  if (!onay) return <button type="button" onClick={() => void ac()} disabled={bekle} className={`${DUGME_BOS} my-1`}>{bekle ? 'Bakılıyor…' : `${KAYIT_GUNU} günü geçen ${l.length} kaydı sil`}</button>;
  return (
    <div className="my-1 rounded-lg bg-[#F3EFE8] dark:bg-[#1C1C1C] px-2.5 py-2.5 space-y-2">
      <p className={`text-[12px] leading-snug ${YAZI}`}><b>KKM'den silinecek {l.length} gönderim kaydı.</b> YouTube, bu bilgilerin {KAYIT_GUNU} günden uzun saklanmamasını istiyor. Geri gelmez.</p>
      <ul className="space-y-1 max-h-60 overflow-y-auto">{l.map(i => <Satir key={i.gonderiId} is={i} />)}</ul>
      <p className={`text-[11.5px] leading-snug ${IKINCIL}`}>YouTube'daki videolar silinmez. Kartlardaki YouTube bilgisi kalkar; aynı gönderiyi yeniden zamanlarsan ikinci video yüklenir.</p>
      <div className="flex gap-2">
        <button type="button" onClick={() => setOnay(false)} disabled={bekle} className={DUGME_BOS}>Vazgeç</button>
        <button type="button" onClick={() => void sil()} disabled={bekle} className={DUGME_LAC}>{bekle ? 'Siliniyor…' : 'Evet, sil'}</button>
      </div>
    </div>
  );
};

export const Baglantilar: React.FC = () => {
  const { durum, sorun } = useYayin();
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const [bilgi, setBilgi] = useState('');
  const [acik, setAcik] = useState(false);
  const [izinler, setIzinler] = useState<Record<string, IzinDurumu>>({});
  const [kopyalandi, setKopyalandi] = useState(false);
  const kanallar = durum?.youtube.kanallar || [];
  const sahipsizler = durum ? sahipsizKanallar(durum) : [];
  const youtube = sorun ? sorun.yazi : !durum ? 'okunuyor…' : durum.kasaSorunu || (!durum.youtube.ayarVar ? 'yükleme bağlantısı kurulmadı' : kanallar.length ? `bağlı · ${kanallar.map(k => k.ad).join(', ')}` : 'bağlı değil');
  const baglanir = !!durum && !durum.kasaSorunu && durum.youtube.ayarVar;
  const bagla = async () => {
    setBekle(true); setHata('');
    try { await youtubeBagla(); } catch (h) { setHata(h instanceof Error ? h.message : 'Olmadı'); setBekle(false); }
  };
  const sonuc = (s: { hata?: string; bilgi?: string }) => { setHata(s.hata || ''); setBilgi(s.bilgi || ''); };
  // Yalnız bölüm açıkken sorulur; sorulamadıysa hiçbir kanala "kalkmış" denmez
  const kimlikler = kanallar.map(k => k.id).join();
  useEffect(() => {
    if (!acik || !kimlikler) return;
    let iptal = false;
    void izinlereBak().then(y => { if (!iptal) setIzinler(Object.fromEntries(kimlikler.split(',').map(id => [id, y?.[id] ?? 'bakilamadi']))); });
    return () => { iptal = true; };
  }, [acik, kimlikler]);
  const uid = auth.currentUser?.uid;
  return (
    <details className={`group ${KART} px-3`} onToggle={e => setAcik(e.currentTarget.open)}>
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
              {p.id === 'youtube' && kanallar.length + sahipsizler.length > 0 && <ul className="pl-3 border-l-2 border-[#CFC5B4] dark:border-[#3A3A3A]">
                {[...kanallar, ...sahipsizler].map((k, n, l) => <Kanal key={k.id} k={k} isler={durum?.isler || []} sahipsiz={n >= kanallar.length} izin={izinler[k.id]} onBagla={() => void bagla()} baskaVar={l.length > 1} onSonuc={sonuc} />)}
              </ul>}
              {p.id === 'youtube' && durum && <Eskiler isler={durum.isler} onSonuc={sonuc} />}
              {p.id === 'youtube' && baglanir && <p className={`pb-1 text-[11px] leading-snug ${IKINCIL}`}>Google'ın ekranı açılır; yönettiğin kanallardan bağlanacak olanı orada seç.</p>}
            </li>
          ))}
        </ul>
        {bilgi && <p role="status" className={`mt-2 text-[12px] ${YAZI}`}>{bilgi}</p>}
        {hata && <p role="alert" className="mt-2 text-[12px] text-[#B23A40] dark:text-[#F26B6F]">{hata}</p>}
      </div>
    </details>
  );
};
