import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { PLATFORM_ADI, type Platform, type Profil } from '../../lib/icerikProfilleri';
import { bugunGunu, farkYazisi, kanalOzeti, olcumGunuYazisi, sayiOku, sayiYazisi, type Olcum, type SayiOzeti } from '../../lib/profilSayilari';
import { DUGME_BOS, DUGME_LAC, ETIKET, IKINCIL, YAZI } from '../anasayfa/stil';

/**
 * Profil kartında kanal başına takipçi ve erişim (2 Aralık, Kemal; not 21,
 * 4. adım). Sayıları Kemal "Sayı gir" ile elle girer; yoksa "veri yok".
 * Yazma yalnız "Kaydet"e basınca (`lib/profilSayilariDeposu.ts`).
 */

export type SayiDurumu = 'okunuyor' | 'hata' | 'hazir';

const Sayi: React.FC<{ ad: string; s?: SayiOzeti; sonTarih: string }> = ({ ad, s, sonTarih }) => (
  <span className="min-w-0">
    <span className={`block text-[10.5px] ${IKINCIL}`}>{ad}</span>
    {s ? (
      <span className={`block text-[13px] font-semibold tabular-nums ${YAZI}`}>
        {sayiYazisi(s.deger)}
        {s.fark !== undefined && <span className={`ml-1 text-[11px] font-normal ${IKINCIL}`} title="Önceki ölçüme göre">{farkYazisi(s.fark)}</span>}
        {s.tarih !== sonTarih && <span className={`block text-[10.5px] font-normal ${IKINCIL}`}>{olcumGunuYazisi(s.tarih)}</span>}
      </span>
    ) : <span className={`block text-[12px] ${IKINCIL}`}>veri yok</span>}
  </span>
);

export const ProfilSayilariKutusu: React.FC<{
  profil: Profil;
  olcumler?: Record<string, Olcum[]>;
  durum: SayiDurumu;
  onKaydet?: (kanal: Platform, o: Olcum) => Promise<string | null>;
}> = ({ profil, olcumler, durum, onKaydet }) => {
  const [form, setForm] = useState<{ kanal: Platform; takipci: string; erisim: string } | null>(null);
  const [mesgul, setMesgul] = useState(false);
  const [mesaj, setMesaj] = useState<string | null>(null);

  // Açık kanallar; kapalı kanalın sayısı girildiyse o da görünür
  const kanallar = profil.kanallar.filter(k => k.acik || olcumler?.[k.platform]?.length);
  if (!kanallar.length) return null;

  const takipci = form ? sayiOku(form.takipci) : undefined;
  const erisim = form ? sayiOku(form.erisim) : undefined;
  const gecersiz = takipci === null || erisim === null;
  const bos = takipci === undefined && erisim === undefined;

  const kaydet = async () => {
    if (!form || !onKaydet || gecersiz || bos) return;
    setMesgul(true); setMesaj(null);
    const hata = await onKaydet(form.kanal, { tarih: bugunGunu(), ...(takipci != null ? { takipci } : {}), ...(erisim != null ? { erisim } : {}) });
    setMesgul(false);
    if (hata) setMesaj(`Yazılamadı: ${hata}`); else { setForm(null); setMesaj('Kaydedildi.'); }
  };

  const kutu = `min-w-0 w-full min-h-11 lg:min-h-9 px-2.5 rounded-lg text-[13px] tabular-nums bg-[#F3EFE8] dark:bg-[#0B132B] ${YAZI} focus:outline-hidden`;

  return (
    <div className="border-t border-[#CFC5B4]/60 dark:border-[#2C3C72] pt-2 space-y-1.5">
      <div className="flex items-center gap-2">
        <span className={`flex-1 ${ETIKET}`}>Takipçi ve erişim</span>
        {durum === 'hazir' && onKaydet && !form && (
          <button type="button" onClick={() => { setForm({ kanal: kanallar[0].platform, takipci: '', erisim: '' }); setMesaj(null); }} className={DUGME_BOS}>
            <Plus className="w-3 h-3" /> Sayı gir
          </button>
        )}
      </div>
      {durum === 'okunuyor' && <p className={`text-[12px] ${IKINCIL}`}>Sayılar okunuyor…</p>}
      {durum === 'hata' && <p className={`text-[12px] ${IKINCIL}`}>Sayılar okunamadı; bir şey yazılmaz. Sayfayı yenileyip yeniden dene.</p>}
      {durum === 'hazir' && (
        <ul className="divide-y divide-[#CFC5B4]/50 dark:divide-[#2C3C72]">
          {kanallar.map(k => {
            const o = kanalOzeti(olcumler?.[k.platform]);
            return (
              <li key={k.platform} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] gap-2 py-1.5 items-start">
                <span className="min-w-0">
                  <span className={`block text-[12px] font-semibold truncate ${YAZI}`}>{PLATFORM_ADI[k.platform]}</span>
                  <span className={`block text-[10.5px] truncate ${IKINCIL}`}>{o ? olcumGunuYazisi(o.sonTarih) : 'ölçüm yok'}</span>
                </span>
                <Sayi ad="Takipçi" s={o?.takipci} sonTarih={o?.sonTarih || ''} />
                <Sayi ad="Erişim" s={o?.erisim} sonTarih={o?.sonTarih || ''} />
              </li>
            );
          })}
        </ul>
      )}
      {form && (
        <form className="rounded-xl bg-[#F3EFE8]/60 dark:bg-[#0B132B]/60 p-2 space-y-1.5" onSubmit={e => { e.preventDefault(); void kaydet(); }}>
          <div className="flex items-center gap-1.5">
            <select value={form.kanal} onChange={e => setForm({ ...form, kanal: e.target.value as Platform })} aria-label="Kanal" className={`${kutu} flex-1`}>
              {kanallar.map(k => <option key={k.platform} value={k.platform}>{PLATFORM_ADI[k.platform]}</option>)}
            </select>
            <span className={`shrink-0 text-[11px] ${IKINCIL}`}>{olcumGunuYazisi(bugunGunu())}</span>
            <button type="button" onClick={() => setForm(null)} aria-label="Vazgeç" className={`w-9 h-9 shrink-0 flex items-center justify-center ${IKINCIL} cursor-pointer`}><X className="w-4 h-4" /></button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <input inputMode="numeric" value={form.takipci} onChange={e => setForm({ ...form, takipci: e.target.value })} placeholder="Takipçi" aria-label="Takipçi" className={kutu} />
            <input inputMode="numeric" value={form.erisim} onChange={e => setForm({ ...form, erisim: e.target.value })} placeholder="Erişim" aria-label="Erişim" className={kutu} />
          </div>
          {gecersiz && <p className="text-[11px] text-[#D6484C]">Yalnız tam sayı (ör. 1.250).</p>}
          <div className="flex items-center gap-2">
            <button type="submit" disabled={mesgul || gecersiz || bos} className={DUGME_LAC}>{mesgul ? 'Kaydediliyor…' : 'Kaydet'}</button>
            <span className={`text-[11px] leading-snug ${IKINCIL}`}>Boş bıraktığın sayı yazılmaz; aynı gün yeniden girersen üstüne yazar.</span>
          </div>
        </form>
      )}
      {mesaj && <p className={`text-[11px] ${YAZI}`}>{mesaj}</p>}
    </div>
  );
};

export default ProfilSayilariKutusu;
