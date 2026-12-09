import React, { useEffect, useState } from 'react';
import { Check, ExternalLink, RefreshCw, Send } from 'lucide-react';
import { BolumBasligi } from '../kabuk/Parcalar';
import { DUGME_BOS, DUGME_LAC, IKINCIL, YAZI } from '../anasayfa/stil';
import { depoSayfasi } from '../../lib/depoBelgesi';
import { tarihYazisi } from '../../lib/ekranGoruntuleri';
import { anahtariOku } from '../../lib/oyunAyarlari';
import { istekEkle } from '../../lib/kemalIstekleri';
import { bolumleriOku, BOLUMLER_YOLU, delikNotu, type BolumDeligi, type BolumTuru } from '../../lib/minigolfBolumleri';
import { BuyukGorsel } from './PlanGalerisi';

/**
 * Bölümler (9 Aralık, Kemal): minigolfün her deliği bir kart. Solda kroki,
 * sağda oyundan görüntü; başta tur, delik no, yer adı, par, zorluk. Oyunun
 * deposundaki `docs/bolumler.json`'dan (`lib/minigolfBolumleri.ts`); dosya yoksa
 * "henüz hazır değil" der. Kartın not alanı yalnız Kemal "Gönder"e basınca
 * ajansa istek yazar (`kkm/istekler.json`, Ajana yaptır'ın yolu).
 */

type Acik = { adres: string; baslik: string; svg: boolean; satir: string };

/** Kroki ya da oyun görüntüsü kutusu; altında küçük etiket şeridi */
const GorselKutusu: React.FC<{ g?: { yol: string; adres: string }; etiket: string; ek?: string; bos: string; baslik: string; onAc: (a: Acik) => void }> = ({ g, etiket, ek, bos, baslik, onAc }) => {
  const icerik = g ? (
    <img src={g.adres} alt={`${baslik} · ${etiket}`} loading="lazy" className="w-full h-full object-contain" />
  ) : (
    <span className={`px-2 text-center text-[11px] leading-snug ${IKINCIL}`}>{bos}</span>
  );
  const kutu = 'aspect-[3/4] w-full flex items-center justify-center overflow-hidden bg-white';
  return (
    <div className="min-w-0 rounded-xl overflow-hidden border border-[#E4DCCF] dark:border-[#2C3C72] bg-white dark:bg-[#0B132B]">
      {g ? (
        <button type="button" title={g.yol} onClick={() => onAc({ adres: g.adres, baslik: `${baslik} · ${etiket}`, svg: g.yol.endsWith('.svg'), satir: ek || '' })}
          className={`${kutu} cursor-zoom-in hover:opacity-90`}>{icerik}</button>
      ) : (
        <div className={`${kutu} dark:bg-[#0B132B]`}>{icerik}</div>
      )}
      <div className="flex items-center justify-between gap-1 px-2 py-1 bg-[#F3EFE8] dark:bg-[#1A2A5E] border-t border-[#E4DCCF] dark:border-[#2C3C72]">
        <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#0E1C4F] dark:text-[#F3EFE8]">{etiket}</span>
        {ek && <span className={`text-[10px] truncate ${IKINCIL}`}>{ek}</span>}
      </div>
    </div>
  );
};

/** Bilgi çipi: par, zorluk, durum */
const Cip: React.FC<{ children: React.ReactNode; vurgu?: boolean }> = ({ children, vurgu }) => (
  <span className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-[11px] font-semibold whitespace-nowrap ${vurgu
    ? 'bg-[#F26B6F]/15 text-[#B8434A] dark:text-[#F26B6F]'
    : 'bg-[#F3EFE8] dark:bg-[#1A2A5E] text-[#0E1C4F] dark:text-[#F3EFE8]'}`}>{children}</span>
);

const DelikKarti: React.FC<{ tur: BolumTuru; d: BolumDeligi; onAc: (a: Acik) => void }> = ({ tur, d, onAc }) => {
  const [not, setNot] = useState('');
  const [durum, setDurum] = useState<'' | 'gidiyor' | 'gitti'>('');
  const [hata, setHata] = useState('');
  const baslik = `${tur.ad} · Delik ${d.no}`;
  const cekim = d.goruntuTarihi ? tarihYazisi(d.goruntuTarihi) : '';

  const gonder = async (e: React.FormEvent) => {
    e.preventDefault();
    const temiz = not.trim();
    if (!temiz || durum === 'gidiyor') return;
    const anahtar = anahtariOku();
    if (!anahtar) { setHata('Bu tarayıcıda GitHub anahtarı yok (Eksikler ve ayarlar).'); return; }
    setDurum('gidiyor'); setHata('');
    try {
      await istekEkle(anahtar, { tur: 'istek', metin: delikNotu(tur.ad, d.no, temiz), ekran: 'Oyunlar · Minigolf · Bölümler', ajan: 'oyun-gelistiricisi' });
      setNot(''); setDurum('gitti');
    } catch (err) {
      setDurum(''); setHata(`Gönderilemedi: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  return (
    <article className="rounded-2xl border border-[#E4DCCF] dark:border-[#2C3C72] bg-white dark:bg-[#13204A] p-2.5 space-y-2 min-w-0">
      <header className="space-y-1">
        <div className="flex items-baseline gap-2 min-w-0">
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6A5E4C] dark:text-[#A6B0C9] shrink-0">{tur.ad}</span>
          <span className={`text-[15px] font-semibold ${YAZI} shrink-0`}>Delik {d.no}</span>
          {d.yer && <span className={`text-[13px] truncate ${IKINCIL}`}>{d.yer}</span>}
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {d.par !== undefined && <Cip>Par {d.par}</Cip>}
          {d.zorluk && <Cip>{d.zorluk}</Cip>}
          {d.deneme && (d.par !== undefined || d.zorluk) && <Cip vurgu>deneme</Cip>}
          {d.durum === 'taslak' && <Cip>taslak</Cip>}
        </div>
      </header>
      <div className="grid grid-cols-2 gap-2">
        <GorselKutusu g={d.kroki} etiket="Kroki" bos="Kroki yok" baslik={baslik} onAc={onAc} />
        <GorselKutusu g={d.oyunda} etiket="Oyunda" ek={cekim} bos="Oyundan görüntü henüz yok" baslik={baslik} onAc={onAc} />
      </div>
      <form onSubmit={e => void gonder(e)} className="flex items-center gap-1.5">
        <input value={not} onChange={e => { setNot(e.target.value); if (durum === 'gitti') setDurum(''); }}
          placeholder="Bu deliğe not yaz…" aria-label={`${baslik} için not`}
          className={`flex-1 min-w-0 min-h-11 lg:min-h-0 px-2.5 py-1.5 rounded-lg text-[13px] border border-[#CFC5B4] dark:border-[#2C3C72] bg-[#FAF8F5] dark:bg-[#0B132B] ${YAZI} placeholder:text-[#9A8E7C] dark:placeholder:text-[#6B7699] focus:outline-none focus:border-[#F26B6F]`} />
        <button type="submit" disabled={!not.trim() || durum === 'gidiyor'} className={DUGME_LAC}>
          <Send className="w-3.5 h-3.5" /> {durum === 'gidiyor' ? 'Gidiyor…' : 'Gönder'}
        </button>
      </form>
      {durum === 'gitti' && <p className="flex items-center gap-1 text-[12px] font-semibold text-[#336659] dark:text-[#7FBFAE]"><Check className="w-3.5 h-3.5" /> Ajansa gitti</p>}
      {hata && <p className="text-[12px] text-[#B8434A] dark:text-[#F26B6F]">{hata}</p>}
    </article>
  );
};

export const MinigolfBolumleri: React.FC<{ depo: string }> = ({ depo }) => {
  const [turlar, setTurlar] = useState<BolumTuru[] | null | undefined>(undefined);
  const [yenile, setYenile] = useState(0);
  const [acik, setAcik] = useState<Acik | null>(null);

  useEffect(() => {
    let iptal = false;
    setTurlar(undefined);
    void bolumleriOku(depo).then(t => { if (!iptal) setTurlar(t); });
    return () => { iptal = true; };
  }, [depo, yenile]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`text-[13px] ${IKINCIL} min-w-0 break-all`}>
          Depodan okunuyor: <span className={`font-semibold ${YAZI}`}>{depo}</span> · {BOLUMLER_YOLU}
        </span>
        <span className="flex-1" />
        <button type="button" onClick={() => setYenile(t => t + 1)} className={DUGME_BOS}><RefreshCw className="w-3.5 h-3.5" /> Yenile</button>
        <a href={depoSayfasi(depo, BOLUMLER_YOLU)} target="_blank" rel="noreferrer" className={DUGME_BOS}><ExternalLink className="w-3.5 h-3.5" /> Depoda aç</a>
      </div>

      {turlar === undefined && <p className={`text-[14px] ${IKINCIL}`}>Okunuyor…</p>}
      {(turlar === null || (turlar && turlar.length === 0)) && (
        <p className={`rounded-2xl border border-[#CFC5B4] dark:border-[#2C3C72] bg-[#FAF8F5] dark:bg-[#13204A] px-4 py-3 text-[14px] ${IKINCIL}`}>Bölümler henüz hazır değil.</p>
      )}

      {(turlar || []).map(t => (
        <section key={t.id} className="space-y-2">
          <BolumBasligi baslik={t.ad} sayi={`${t.delikler.length} delik`} renk="lacivert" />
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {t.delikler.map(d => <DelikKarti key={`${t.id}-${d.no}`} tur={t} d={d} onAc={setAcik} />)}
          </div>
        </section>
      ))}

      {acik && <BuyukGorsel adres={acik.adres} baslik={acik.baslik} beyazZemin={acik.svg} satirlar={[acik.satir]} onKapat={() => setAcik(null)} />}
    </div>
  );
};

export default MinigolfBolumleri;
