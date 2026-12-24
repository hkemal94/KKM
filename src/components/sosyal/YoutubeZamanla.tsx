import React, { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import type { Item } from '../../types';
import { asamasi, gonderiBilgisi } from '../../lib/sosyal';
import { BASLIK_SINIRI, aciklamaYap, dosyaSorunu, metinSorunu, yayinZamaniYap, zamanSorunu, zamanYazisi, type YayinIsi } from '../../lib/yayin';
import { ayniDosya, dosyaBilgisi, useYayin, yuklemeyeDevam, yuklemeyiSifirla, youtubeaZamanla, type Surec } from '../../lib/yayinTakibi';
import { DUGME_BOS, DUGME_LAC, ETIKET, IKINCIL, YAZI } from '../anasayfa/stil';

/**
 * Gönderi kartında YouTube'a zamanlama (24 Aralık, Kemal). Yalnız "Onaylandı" gönderi; iki adım: bilgiler, sonra özet
 * onayı. Video YouTube'a gizli yüklenir, kartın saatinde (İstanbul) herkese açılır; saati YouTube tutar. Sonuç burada
 * görünür, gönderinin kaydına yazılmaz: "Paylaşıldı"yı Kemal işaretler.
 */
export const KUTU = 'rounded-lg border border-[#CFC5B4] dark:border-[#3A3A3A] bg-white dark:bg-[#2F2F2F] px-2.5 py-2.5 space-y-2.5';
export const ALAN = `w-full text-[13px] bg-[#FAF8F5] dark:bg-[#262626] ${YAZI} border border-[#CFC5B4] dark:border-[#3A3A3A] rounded-lg px-2.5 py-2`;
export const UYARI = 'text-[12px] leading-snug text-[#B23A40] dark:text-[#F26B6F]';
export const BAG = 'inline-flex items-center gap-1 min-h-11 lg:min-h-0 text-[12px] font-semibold underline text-[#D6484C] dark:text-[#F26B6F]';

export const EvetHayir: React.FC<{ soru: string; not: string; deger: boolean | null; onSec: (v: boolean) => void }> = ({ soru, not, deger, onSec }) => (
  <fieldset className="flex items-center gap-2">
    <legend className="contents"><span className="flex-1 min-w-0"><span className={`block text-[12.5px] ${YAZI}`}>{soru}</span><span className={`block text-[11px] leading-snug ${IKINCIL}`}>{not}</span></span></legend>
    {[true, false].map(v => (
      <button key={String(v)} type="button" aria-pressed={deger === v} onClick={() => onSec(v)}
        className={`min-h-11 lg:min-h-8 px-3 rounded-lg text-[11.5px] font-semibold border cursor-pointer ${deger === v ? 'bg-[#0E1C4F] dark:bg-[#525252] text-white border-transparent' : `border-[#CFC5B4] dark:border-[#3A3A3A] ${YAZI}`}`}>{v ? 'Evet' : 'Hayır'}</button>
    ))}
  </fieldset>
);

const DosyaSec: React.FC<{ yazi: string; dugme?: string; onDosya: (f: File) => void }> = ({ yazi, dugme = DUGME_BOS, onDosya }) => (
  <label className={`${dugme} focus-within:ring-2 focus-within:ring-[#F26B6F]`}>{yazi}
    <input type="file" accept="video/*" className="sr-only" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onDosya(f); }} />
  </label>
);

const Cubuk: React.FC<{ s: Surec }> = ({ s }) => (
  <div className="space-y-1">
    <div className="h-2 rounded-full bg-[#F3EFE8] dark:bg-[#1C1C1C] overflow-hidden" role="progressbar" aria-label="Yükleme" aria-valuenow={s.yuzde || 0} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full bg-[#0E1C4F] dark:bg-[#B8B6B2] transition-[width]" style={{ width: `${s.yuzde || 0}%` }} />
    </div>
    <p className={`text-[12px] ${IKINCIL}`}>%{s.yuzde || 0} · bu sekmeyi kapatma</p>
  </div>
);

/** Deftere girmiş gönderi: yükleniyor, yarım, zamanlandı, sonucu belirsiz, reddedildi */
const Is: React.FC<{ is: YayinIsi; surec?: Surec; kartZamani: string | null }> = ({ is, surec, kartZamani }) => {
  const [onay, setOnay] = useState(false);
  const [uyari, setUyari] = useState('');
  const suruyor = !!surec && !surec.hata;
  const gecti = new Date(is.yayinZamani).getTime() <= Date.now();
  const devam = (f: File) => { if (ayniDosya(dosyaBilgisi(f), is.dosya)) { setUyari(''); void yuklemeyeDevam(is.gonderiId, f); } else setUyari(`Bu başka bir dosya. Yarım kalan: ${is.dosya.ad}`); };
  const baslik = is.durum === 'zamanlandi' ? (gecti ? 'YouTube · yayın saati geldi' : 'YouTube · zamanlandı')
    : is.durum === 'belirsiz' ? 'YouTube · sonucu belli değil' : is.durum === 'olmadi' ? 'YouTube · olmadı' : suruyor ? 'YouTube · yükleniyor' : 'YouTube · yarım kaldı';
  return (
    <div className={KUTU}>
      <div className={ETIKET}>{baslik}</div>
      <p className={`text-[12.5px] leading-snug ${YAZI}`}><b>{is.kanalAdi}</b> · {zamanYazisi(is.yayinZamani)}<br />{is.baslik}</p>
      {suruyor && <Cubuk s={surec} />}
      {is.durum === 'zamanlandi' && (<>
        {is.saatTutmadi && <p className={UYARI}>Video yüklendi ama YouTube saati ya da görünürlüğü istediğimiz gibi yazmadı. Studio'da kontrol et.</p>}
        {!gecti && kartZamani !== is.yayinZamani && <p className={UYARI}>Kartın saati değişti; YouTube'daki saat aynı kaldı. Studio'dan değiştir.</p>}
        {is.videoId && <div className="flex flex-wrap gap-x-4">
          <a href={`https://youtu.be/${is.videoId}`} target="_blank" rel="noreferrer" className={BAG}>Videoyu aç <ExternalLink className="w-3 h-3" /></a>
          <a href={`https://studio.youtube.com/video/${is.videoId}/edit`} target="_blank" rel="noreferrer" className={BAG}>Studio'da aç <ExternalLink className="w-3 h-3" /></a>
        </div>}
        {gecti && <p className={`text-[11.5px] leading-snug ${IKINCIL}`}>Yayınlandığını YouTube'da görünce yukarıdaki "Paylaşıldı mı?" düğmesine bas.</p>}
      </>)}
      {is.durum === 'belirsiz' && <p className={UYARI}>Yükleme adresi eskidi; video YouTube'a ulaşmış da olabilir. Studio'ya bak, yoksa baştan yükle.</p>}
      {is.durum === 'olmadi' && <p className={UYARI}>{is.hata}</p>}
      {surec?.hata && <p role="alert" className={UYARI}>{surec.hata}</p>}
      {uyari && <p role="alert" className={UYARI}>{uyari}</p>}
      {!suruyor && (onay ? (
        <div className="space-y-2">
          <p className={UYARI}>{is.durum === 'zamanlandi' || is.durum === 'belirsiz' ? "Video YouTube'da duruyorsa oradan silinmez, ikincisi yüklenir. Önce Studio'dan sil." : 'Yarım yükleme bırakılır, dosyayı yeniden seçersin.'}</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setOnay(false)} className={DUGME_BOS}>Vazgeç</button>
            <button type="button" onClick={() => { setOnay(false); setUyari(''); void yuklemeyiSifirla(is); }} className={DUGME_LAC}>Evet, baştan</button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {is.durum === 'yukleniyor' && <DosyaSec yazi="Aynı dosyayla devam et" dugme={DUGME_LAC} onDosya={devam} />}
          {is.durum === 'yukleniyor' && <button type="button" onClick={() => void yuklemeyeDevam(is.gonderiId)} className={DUGME_BOS}>Durumuna bak</button>}
          <button type="button" onClick={() => setOnay(true)} className={`min-h-11 lg:min-h-0 text-[11px] underline cursor-pointer ${IKINCIL}`}>Baştan yükle…</button>
        </div>
      ))}
    </div>
  );
};

export const YoutubeZamanla: React.FC<{ item: Item; /** Kartın son hâli kayda geçti mi */ kaydedildi: boolean }> = ({ item, kaydedildi }) => {
  const { durum, sorun, surecler } = useYayin();
  const [adim, setAdim] = useState<'kapali' | 'bilgi' | 'ozet'>('kapali');
  const [dosya, setDosya] = useState<File | null>(null);
  const [baslik, setBaslik] = useState(item.title);
  const [kanalId, setKanalId] = useState('');
  const [cocuk, setCocuk] = useState<boolean | null>(null);
  const [yapay, setYapay] = useState<boolean | null>(null);

  const b = gonderiBilgisi(item);
  const zaman = yayinZamaniYap(b.tarih, b.saat);
  const is = durum?.isler.find(x => x.gonderiId === item.id);
  const surec = surecler[item.id];
  if (is) return <Is is={is} surec={surec} kartZamani={zaman} />;
  if (!b.kanallar.includes('youtube') || asamasi(item) === 'Paylaşıldı') return null;

  const kanallar = durum?.youtube.kanallar || [];
  if (!kanallar.length) {
    const neden = sorun ? sorun.yazi : !durum ? 'Okunuyor…' : durum.kasaSorunu || 'YouTube bağlı değil';
    return <p className={`text-[11.5px] leading-snug ${IKINCIL}`}>YouTube'a zamanlama: {neden}{durum || sorun ? '. Sosyal medya → Bağlantılar.' : ''}</p>;
  }

  const engel = asamasi(item) !== 'Onaylandı' ? 'Aşaması "Onaylandı" olunca zamanlanır.' : zamanSorunu(zaman, Date.now()) || (kaydedildi ? null : 'Kart kaydediliyor…');
  const kanal = kanallar.length === 1 ? kanallar[0] : kanallar.find(k => k.id === kanalId);
  const aciklama = aciklamaYap(item.notes, b.hashtag);
  const eksik = !kanal ? 'Kanalı seç.' : !dosya ? 'Videoyu seç.' : dosyaSorunu({ tur: dosya.type, boyut: dosya.size }) || metinSorunu(baslik, aciklama)
    || (cocuk === null || yapay === null ? 'İki soruyu cevapla.' : null);
  const suruyor = !!surec && !surec.hata;
  const hata = surec?.hata && <p role="alert" className={UYARI}>{surec.hata}</p>;

  if (suruyor) return <div className={KUTU}><div className={ETIKET}>YouTube · hazırlanıyor</div><Cubuk s={surec} /></div>;
  if (adim === 'kapali' || engel) return (
    <div className="space-y-1">
      <button type="button" disabled={!!engel} onClick={() => { setBaslik(item.title); setAdim('bilgi'); }} className={`${DUGME_LAC} w-full lg:min-h-9`}>YouTube'a zamanla</button>
      {engel && <p className={`text-[11.5px] ${IKINCIL}`}>{engel}</p>}
      {hata}
    </div>
  );
  if (adim === 'bilgi') return (
    <div className={KUTU}>
      <div className={ETIKET}>YouTube'a zamanla</div>
      {kanallar.length > 1 && <label className="block"><span className={`block mb-1 text-[11px] ${IKINCIL}`}>Kanal</span>
        <select value={kanalId} onChange={e => setKanalId(e.target.value)} className={ALAN}><option value="">Seç…</option>{kanallar.map(k => <option key={k.id} value={k.id}>{k.ad}</option>)}</select></label>}
      <div className="flex items-center gap-2">
        <DosyaSec yazi={dosya ? 'Değiştir' : 'Video seç'} onDosya={setDosya} />
        <span className={`flex-1 min-w-0 truncate text-[12px] ${dosya ? YAZI : IKINCIL}`}>{dosya ? dosya.name : 'Dosya seçilmedi'}</span>
      </div>
      <label className="block"><span className={`block mb-1 text-[11px] ${IKINCIL}`}>Başlık · {[...baslik].length}/{BASLIK_SINIRI}</span>
        <input value={baslik} onChange={e => setBaslik(e.target.value)} className={ALAN} /></label>
      <EvetHayir soru="Çocuklar için mi?" not="YouTube her videoda sorar" deger={cocuk} onSec={setCocuk} />
      <EvetHayir soru="Yapay ya da değiştirilmiş içerik mi?" not="Gerçek sanılabilecek görüntü ya da ses" deger={yapay} onSec={setYapay} />
      <p className={`text-[11.5px] ${IKINCIL}`}>{eksik || 'Açıklama kartın metni ve etiketleri olur.'}</p>
      <div className="flex gap-2">
        <button type="button" onClick={() => setAdim('kapali')} className={DUGME_BOS}>Vazgeç</button>
        <button type="button" disabled={!!eksik} onClick={() => setAdim('ozet')} className={`${DUGME_LAC} flex-1`}>Özete bak</button>
      </div>
    </div>
  );
  if (eksik || !kanal || !dosya || !zaman || cocuk === null || yapay === null) return null;
  const satirlar = [['Kanal', kanal.ad], ['Başlık', baslik.trim()], ['Açıklama', aciklama || 'boş'], ['Yayın', `${zamanYazisi(zaman)} (İstanbul)`],
    ['Görünürlük', 'O saate kadar gizli, sonra herkese açık'], ['Çocuklar için', cocuk ? 'Evet' : 'Hayır'], ['Yapay içerik', yapay ? 'Evet' : 'Hayır'], ['Dosya', dosya.name]];
  return (
    <div className={KUTU}>
      <div className={ETIKET}>Onaylıyor musun?</div>
      <dl className="grid grid-cols-[5.5rem_1fr] gap-x-2 gap-y-1.5 text-[12px] leading-snug">
        {satirlar.map(([ad, d]) => <React.Fragment key={ad}><dt className={IKINCIL}>{ad}</dt><dd className={`min-w-0 break-words whitespace-pre-line max-h-28 overflow-y-auto ${YAZI}`}>{d}</dd></React.Fragment>)}
      </dl>
      <p className={`text-[11px] leading-snug ${IKINCIL}`}>Onaylayınca video YouTube'a yüklenir. <a href="https://www.youtube.com/t/terms" target="_blank" rel="noreferrer" className="underline">YouTube şartları</a> geçerlidir.</p>
      <div className="flex gap-2">
        <button type="button" onClick={() => setAdim('bilgi')} className={DUGME_BOS}>Geri</button>
        <button type="button" onClick={() => { setAdim('kapali'); void youtubeaZamanla({ gonderiId: item.id, kanalId: kanal.id, baslik, aciklama, yayinZamani: zaman, cocuklarIcin: cocuk, yapayIcerik: yapay }, dosya); }} className={`${DUGME_LAC} flex-1`}>Onayla ve yükle</button>
      </div>
    </div>
  );
};
