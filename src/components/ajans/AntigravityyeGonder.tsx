import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, Send, X } from 'lucide-react';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { istekEkle } from '../../lib/kemalIstekleri';
import {
  ANTIGRAVITY_OYUNLARI, CALISMA_SAATLERI, TUR_ADLARI, antigravityyeGonder, siradakiCalisma, type AntigravityTuru
} from '../../lib/antigravityKutusu';
import { DUGME_BOS, DUGME_LAC, IKINCIL, YAZI } from '../anasayfa/stil';

/**
 * "Antigravity'ye gönder" (9 Aralık, Kemal: araçlar arası entegrasyon). Kimde ne var'ın
 * başında ve oradaki iş kartında. Küçük pencere: başlık (zorunlu),
 * ne istendiği, tür, isteğe bağlı oyun. "Gönder" işi Antigravity'nin kutusuna yazar
 * (`lib/antigravityKutusu.ts`); istenirse Kems görsün diye `kkm/istekler.json`'a da kayıt düşer.
 * Yazma yalnız "Gönder"e basınca; KKM kayıtlarına hiçbir şey yazılmaz.
 */
interface Props {
  /** Pencere açılınca başlığa yazılacak (iş kartından) */
  baslik?: string;
  /** Düğmenin görünüşü: ana düğme (lacivert) ya da kart içi (çerçeveli) */
  gorunum?: 'ana' | 'kart';
  /** İş kutuya yazılınca (liste yenilensin) */
  onGonderildi?: () => void;
}

const ALAN = `w-full min-h-11 lg:min-h-9 px-3 rounded-lg text-[13px] bg-[#FAF8F5] dark:bg-[#262626] ${YAZI} border border-[#CFC5B4] dark:border-[#3A3A3A] focus:outline-hidden focus:border-[#F26B6F]`;
const saatListesi = CALISMA_SAATLERI.map(h => `${String(h).padStart(2, '0')}:00`).join(' · ');

export const AntigravityyeGonder: React.FC<Props> = ({ baslik: ilkBaslik = '', gorunum = 'ana', onGonderildi }) => {
  const anahtar = anahtariOku();
  const [acik, setAcik] = useState(false);
  const [baslik, setBaslik] = useState(ilkBaslik);
  const [metin, setMetin] = useState('');
  const [tur, setTur] = useState<AntigravityTuru>('diger');
  const [oyun, setOyun] = useState('');
  const [kemsGorsun, setKemsGorsun] = useState(true);
  const [calisiyor, setCalisiyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const [sonuc, setSonuc] = useState<{ saat: string; yarin: boolean; yol: string; adres: string; uyari?: string } | null>(null);

  if (!anahtar) return null; // anahtar yoksa ajansın deposuna yazılamaz; sayfa bunu zaten söylüyor

  const ac = () => { setBaslik(ilkBaslik); setMetin(''); setTur('diger'); setOyun(''); setHata(null); setSonuc(null); setAcik(true); };
  const siradaki = siradakiCalisma(new Date());

  const gonder = async () => {
    setCalisiyor(true);
    setHata(null);
    try {
      const is = { baslik, metin, tur, ...(oyun ? { oyun } : {}) };
      const r = await antigravityyeGonder(anahtar, is);
      let uyari: string | undefined;
      if (kemsGorsun) {
        try {
          await istekEkle(anahtar, {
            tur: 'antigravity', ajan: 'antigravity', ekran: 'Antigravity',
            metin: `Antigravity'ye gönderildi (${TUR_ADLARI[tur]}${oyun ? ` · ${oyun}` : ''}): ${baslik.trim()}${metin.trim() ? ` · ${metin.trim().slice(0, 300)}` : ''} [${r.yol}]`
          });
        } catch (e) {
          uyari = `İş kutuya yazıldı ama Kems'in listesine düşmedi: ${e instanceof Error ? e.message : String(e)}`;
        }
      }
      setSonuc({ saat: r.calisma.saat, yarin: r.calisma.yarin, yol: r.yol, adres: r.adres, ...(uyari ? { uyari } : {}) });
      onGonderildi?.();
    } catch (e) {
      setHata(`Gönderilemedi: ${e instanceof Error ? e.message : String(e)}`);
    } finally { setCalisiyor(false); }
  };

  return (
    <>
      <button type="button" onClick={ac} className={gorunum === 'ana' ? DUGME_LAC : DUGME_BOS}>
        <Send className="w-3.5 h-3.5" /> Antigravity'ye gönder
      </button>
      {acik && createPortal(
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0E1C4F]/40 dark:bg-black/60 backdrop-blur-xs p-3"
          onClick={() => { if (!calisiyor) setAcik(false); }}>
          <div role="dialog" aria-modal="true" aria-label="Antigravity'ye gönder" onClick={e => e.stopPropagation()}
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-[#CFC5B4] dark:border-[#3A3A3A] bg-[#F3EFE8] dark:bg-[#262626] shadow-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className={`text-[15px] font-semibold ${YAZI}`}>Antigravity'ye gönder</p>
              <button type="button" onClick={() => setAcik(false)} disabled={calisiyor} aria-label="Kapat"
                className="w-11 h-11 lg:w-8 lg:h-8 inline-flex items-center justify-center rounded-lg text-[#6A5E4C] dark:text-[#B8B6B2] hover:text-[#F26B6F] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {sonuc ? (
              <div className="space-y-2">
                <p className={`text-[13px] leading-snug ${YAZI}`}>
                  İş Antigravity'nin kutusuna yazıldı. Antigravity'nin sıradaki çalışması ({sonuc.yarin ? 'yarın ' : 'bugün '}<b>{sonuc.saat}</b>) bu işi alacak.
                </p>
                <p className={`text-[11px] ${IKINCIL}`}>Çalışma saatleri: {saatListesi}. Teslim Kems'in ön elemesinden geçip Onay bekleyenler'e düşer.</p>
                {sonuc.uyari && <p className="text-[12px] text-[#F26B6F]">{sonuc.uyari}</p>}
                <div className="flex flex-wrap gap-2">
                  <a href={sonuc.adres} target="_blank" rel="noreferrer" className={DUGME_BOS}><ExternalLink className="w-3.5 h-3.5" /> Kutuyu aç</a>
                  <button type="button" onClick={() => setAcik(false)} className={DUGME_LAC}>Tamam</button>
                </div>
              </div>
            ) : (
              <>
                <label className="block space-y-1">
                  <span className={`text-[11px] font-semibold ${IKINCIL}`}>Başlık</span>
                  <input value={baslik} onChange={e => setBaslik(e.target.value)} maxLength={120} className={ALAN} placeholder="Kısa: ne yapılacak" />
                </label>
                <label className="block space-y-1">
                  <span className={`text-[11px] font-semibold ${IKINCIL}`}>Ne istiyorsun</span>
                  <textarea value={metin} onChange={e => setMetin(e.target.value)} rows={4}
                    className={`${ALAN} py-2 leading-snug resize-y`} placeholder="Konu, kaç görsel, ölçü, dikkat edilecekler" />
                </label>
                <div className="space-y-1">
                  <span className={`text-[11px] font-semibold ${IKINCIL}`}>Tür</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(Object.keys(TUR_ADLARI) as AntigravityTuru[]).map(t => (
                      <button key={t} type="button" onClick={() => setTur(t)} aria-pressed={tur === t}
                        className={`min-h-11 lg:min-h-9 px-2 rounded-lg text-[12px] font-semibold border cursor-pointer ${tur === t ? 'bg-[#0E1C4F] dark:bg-[#525252] text-[#F3EFE8] border-[#0E1C4F] dark:border-[#3A3A3A]' : `border-[#CFC5B4] dark:border-[#3A3A3A] ${YAZI} hover:border-[#F26B6F]`}`}>
                        {TUR_ADLARI[t]}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="block space-y-1">
                  <span className={`text-[11px] font-semibold ${IKINCIL}`}>Oyun (isteğe bağlı)</span>
                  <select value={oyun} onChange={e => setOyun(e.target.value)} className={`${ALAN} px-2`}>
                    <option value="">Oyunla ilgili değil</option>
                    {ANTIGRAVITY_OYUNLARI.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </label>
                <label className={`flex items-center gap-2 min-h-11 lg:min-h-0 text-[12px] ${YAZI} cursor-pointer`}>
                  <input type="checkbox" checked={kemsGorsun} onChange={e => setKemsGorsun(e.target.checked)} className="w-4 h-4 accent-[#F26B6F]" />
                  Kems de görsün (istekler listesine kayıt)
                </label>
                <p className={`text-[11px] leading-snug ${IKINCIL}`}>
                  Sıradaki çalışma: {siradaki.yarin ? 'yarın ' : 'bugün '}<b className={YAZI}>{siradaki.saat}</b> (çalışma saatleri {saatListesi}).
                </p>
                {hata && <p className="text-[12px] text-[#F26B6F]">{hata}</p>}
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setAcik(false)} disabled={calisiyor} className={DUGME_BOS}>Vazgeç</button>
                  <button type="button" onClick={() => void gonder()} disabled={calisiyor || !baslik.trim()} className={DUGME_LAC}>
                    <Send className="w-3.5 h-3.5" /> {calisiyor ? 'Gönderiliyor…' : 'Gönder'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
};
