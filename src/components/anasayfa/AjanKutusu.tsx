import React from 'react';
import type { OneriKarari } from '../../lib/ajanOnerileri';
import { VARSAYILAN_TUR_SAATI, siradakiTurGunu, gunYaz, type Zamanlayici } from '../../lib/ajanlar';
import { ajanAdi, turGunuYazi, type GeceTuruDosyasi } from '../../lib/geceTuru';
import { kimdeAdi, suAnMi, yanitYokMu } from '../../lib/isler';
import { kisaMetin } from '../../lib/kimdeNeVar';
import { onemliSonuclar, tekSatirUyari } from '../../lib/sabahTepsisi';
import { useIsler } from '../ajans/useIsler';
import { Kutu } from './Kutu';
import { IKINCIL, YAZI } from './stil';

const Satir: React.FC<{ canli?: boolean; baslik: string; onAc?: () => void; children?: React.ReactNode }> = ({ canli, baslik, onAc, children }) => {
  const ic = <>
    <span aria-hidden className={`w-2.5 h-2.5 mt-1.5 shrink-0 rounded-full ${canli ? 'bg-[#3C8D5A] dark:bg-[#8FC4A8]' : 'bg-[#CFC5B4] dark:bg-[#6b6b6b]'}`} />
    <span className="min-w-0 break-words"><span className={`block text-[15px] font-semibold leading-snug ${YAZI}`}>{baslik}</span>{children && <span className={`block mt-0.5 text-[14px] leading-snug ${IKINCIL}`}>{children}</span>}</span>
  </>;
  return onAc
    ? <button type="button" onClick={onAc} className="w-full min-h-11 flex gap-3 py-2 text-left cursor-pointer hover:opacity-80">{ic}</button>
    : <div className="flex gap-3 py-2">{ic}</div>;
};

/**
 * Ajanlar (1 Ocak 2027, Kemal: kısa ve sakin): şu an çalışan, son gecenin en önemli iki sonucu, sıradaki tur. Sabah
 * tepsisinin yerine geçti; gecenin görselleri Kütüphane → Görsel arşivi'nde. Yalnız okur.
 */
export const AjanKutusu: React.FC<{
  anahtar: string; tur: GeceTuruDosyasi | null | undefined; zaman: Zamanlayici | null; kararlar: Record<string, OneriKarari>;
  onAjans: () => void; onIsAc: (anahtar: string) => void;
}> = ({ anahtar, tur, zaman, kararlar, onAjans, onIsAc }) => {
  const { dosya } = useIsler(anahtar || null);
  const calisan = (dosya?.isler || []).filter(i => suAnMi(i) && !yanitYokMu(i.basladi!));
  const son = tur?.turlar[0];
  const { one, kalan } = onemliSonuclar(son?.ajanlar || [], kararlar, 2);
  const uyari = tekSatirUyari(son?.aracHaklari) || dosya?.limit?.uyari || '';
  const saat = zaman?.turSaati || VARSAYILAN_TUR_SAATI;
  const kapali = zaman && (zaman.turAcik === false || (zaman.atla || []).includes(gunYaz(siradakiTurGunu(saat))));
  return (
    <Kutu baslik="Ajanlar" git={onAjans} gitAdi="Ajansı aç">
      <div className="-my-2">
        {calisan.slice(0, 3).map(i => <Satir key={i.id} canli baslik={`${kimdeAdi(i.kimde)} çalışıyor`}>{i.suan || kisaMetin(i.metin)}</Satir>)}
        {calisan.length > 3 && <Satir canli baslik={`${calisan.length - 3} ajan daha çalışıyor`} />}
        {!calisan.length && <Satir baslik={dosya ? 'Şu an çalışan ajan yok' : 'Çalışan ajanlar okunamadı'} />}
        {one.map(a => <Satir key={a.ajan} baslik={`${turGunuYazi(son!.tarih)} gecesi · ${ajanAdi(a.ajan)}`} {...(a.oneri && !kararlar[a.oneri] ? { onAc: () => onIsAc(`ajan:${a.oneri}`) } : {})}><span className="line-clamp-2">{a.ozet}</span></Satir>)}
        {son && !one.length && <Satir baslik={`${turGunuYazi(son.tarih)} gecesi`}>Yeni sonuç yok.</Satir>}
        {kalan.length > 0 && <p className={`pl-[22px] text-[13px] ${IKINCIL}`}>{kalan.length} sonuç daha</p>}
        {zaman && <Satir baslik={kapali ? (zaman.turAcik === false ? 'Gece turu durduruldu' : 'Bu gece tur yok') : `Sıradaki tur ${saat}`} />}
        {uyari && <Satir baslik="Limit uyarısı">{uyari}</Satir>}
      </div>
    </Kutu>
  );
};
