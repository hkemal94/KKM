import React, { useState } from 'react';
import { RotateCw, X } from 'lucide-react';
import { compressImageBase64, compressPngKeepAlpha, dosyayiOku } from '../../../lib/imageCompressor';
import type { YapilacakSatiri } from '../../../lib/yapilacaklar';
import type { GorselIsi } from '../../../lib/yapilacaklarDurumu';
import { DUGME_BOS } from '../../anasayfa/stil';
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

/** Satıra görsel ekleme; yüklenen ve yüklenemeyen resimler altında (Yapılacaklar ve Onay bekleyenler) */
export const GorselEki: React.FC<{ satir: YapilacakSatiri; yuklenen: GorselIsi[] | undefined }> = ({ satir: s, yuklenen }) => {
  const [resimHatasi, setResimHatasi] = useState<string | null>(null);
  const resimSec = async (dosya?: File) => {
    if (!dosya) return;
    setResimHatasi(null);
    try { await tablo.gorselEkle(s, await kucult(dosya)); }
    catch (e) { setResimHatasi(e instanceof Error ? e.message : String(e)); }
  };

  return (
    <div>
      {!!yuklenen?.length && (
        <div className="yt-resimler">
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
      )}
      <label className="yt-yukle">Görsel ekle <input type="file" accept="image/*" aria-label={`${s.code} için görsel ekle`} onChange={e => { void resimSec(e.target.files?.[0]); e.target.value = ''; }} /></label>
      {resimHatasi && <p className="yt-kucuk">Görsel eklenemedi: {resimHatasi}</p>}
    </div>
  );
};
