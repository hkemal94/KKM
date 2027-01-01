import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import type { Icerik } from '../../lib/icerikProfilleri';
import { akis, ayGunleri, ayinUzunlari, ayKaydir, gunKaydir, gununOzelleri, gunuGecti, haftaninGunu, ilkBosGun, takvimGunu, yaklasanlar } from '../../lib/icerikMasasi';
import { kisaTarih, ozelGunleriAyikla, tarihAraligi, type OzelGun } from '../../lib/ozelGunler';
import { DUGME_ANA, DUGME_SADE, IC_KUTU, IKINCIL, KUTU, KUTU_BASLIK, YAZI } from '../anasayfa/stil';
import { ALAN, BOS, durumYazisi, Gorsel, IcerikKarti, KIRMIZI } from './StudyoOrtak';

/**
 * Stüdyo → Akış ve takvim (1 Ocak 2027, Kemal'in onayladığı örnek; istediği iki ekle: takvimde özel günler, günü geçeni yeni
 * güne alma). Solda ay, sağda hesabın sayfası sıradakiler çıkınca nasıl görünecek. Yazmayı dışarı bırakır: gün yalnız
 * düğmeye basınca değişir. Özel günler `public/ozel-gunler.json`'dan, yalnız okunur. Mantık `lib/icerikMasasi.ts`.
 */
const GUN_KISA = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const OZEL_YAZI = 'text-[#2F6B4A] dark:text-[#8FC4A8]';
const ILK_YAKLASAN = 4;
const ayYazisi = (ay: string) => new Date(`${ay}-01T00:00:00Z`).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export function useOzelGunler(): OzelGun[] {
  const [l, setL] = useState<OzelGun[]>([]);
  useEffect(() => {
    let iptal = false;
    fetch('/ozel-gunler.json', { cache: 'no-cache' }).then(y => y.json()).then(v => { if (!iptal) setL(ozelGunleriAyikla(v)); }).catch(() => { /* özel gün yazmaz */ });
    return () => { iptal = true; };
  }, []);
  return l;
}

interface Props {
  anahtar: string;
  /** Seçili hesabın içerikleri */
  liste: Icerik[];
  ozel: OzelGun[];
  bugun: string;
  mesgul: string | null;
  onAc: (i: Icerik) => void;
  onGun: (gun: string) => void;
  /** Günü değiştirir; boş gün takvimden kaldırır */
  onTasi: (i: Icerik, gun: string) => void;
  onPaylasildi: (i: Icerik) => void;
}

/** Günü geçenler: paylaşıldıysa işaretlenir, değilse tek dokunuşla ilk boş güne, istenirse başka güne ya da takvimden çıkar */
const GunuGecenler: React.FC<Pick<Props, 'anahtar' | 'liste' | 'bugun' | 'mesgul' | 'onAc' | 'onTasi' | 'onPaylasildi'>> = ({ anahtar, liste, bugun, mesgul, onAc, onTasi, onPaylasildi }) => {
  const [secilen, setSecilen] = useState<string | null>(null);
  const gecen = liste.filter(i => gunuGecti(i, bugun));
  if (!gecen.length) return null;
  return (
    <section aria-label="Günü geçenler" className={`${KUTU} space-y-4`}>
      <h2 className={KUTU_BASLIK}>{gecen.length === 1 ? 'Bir içeriğin günü geçti' : `${gecen.length} içeriğin günü geçti`}</h2>
      <p className={`-mt-3 text-[14px] leading-relaxed ${IKINCIL}`}>Paylaştıysan işaretle; paylaşmadıysan yeni bir güne al.</p>
      <ul className="space-y-4">
        {gecen.map(i => {
          const bos = ilkBosGun(liste, i.profil, bugun);
          return (
            <li key={i.id} className="grid gap-3 md:grid-cols-[1fr_auto] md:items-center">
              <IcerikKarti anahtar={anahtar} i={i} bugun={bugun} duz onAc={() => onAc(i)} />
              {secilen === i.id ? (
                <span className="flex flex-wrap items-center gap-2">
                  <input type="date" autoFocus min={bugun} aria-label={`${i.baslik} için yeni gün`} className={`${ALAN} min-h-11`}
                    onKeyDown={e => { if (e.key === 'Enter' && e.currentTarget.value >= bugun) { onTasi(i, e.currentTarget.value); setSecilen(null); } }} id={`gun-${i.id}`} />
                  <button type="button" disabled={!!mesgul} className={DUGME_ANA}
                    onClick={() => { const g = (document.getElementById(`gun-${i.id}`) as HTMLInputElement | null)?.value || ''; if (g >= bugun) { onTasi(i, g); setSecilen(null); } }}>Bu güne al</button>
                  <button type="button" onClick={() => setSecilen(null)} className={DUGME_SADE}>Vazgeç</button>
                </span>
              ) : (
                <span className="flex flex-wrap gap-2">
                  <button type="button" disabled={!!mesgul} onClick={() => onTasi(i, bos)} className={DUGME_ANA}>{mesgul === i.id ? 'Yazılıyor…' : bos === bugun ? 'Bugüne al' : `${kisaTarih(bos)} gününe al`}</button>
                  <button type="button" disabled={!!mesgul} onClick={() => setSecilen(i.id)} className={DUGME_SADE}>Başka gün</button>
                  <button type="button" disabled={!!mesgul} onClick={() => onPaylasildi(i)} className={DUGME_SADE}>Paylaşıldı</button>
                  <button type="button" disabled={!!mesgul} onClick={() => onTasi(i, '')} className={DUGME_SADE} title="İçerik silinmez, yalnız günü kalkar">Takvimden kaldır</button>
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
};

/** Yaklaşan özel günler: içeriği olmayan belli olur, dokununca o güne uygun fikirler gelir */
const Yaklasanlar: React.FC<Pick<Props, 'liste' | 'ozel' | 'bugun' | 'onAc' | 'onGun'>> = ({ liste, ozel, bugun, onAc, onGun }) => {
  const l = useMemo(() => yaklasanlar(ozel, liste, bugun), [ozel, liste, bugun]);
  const [hepsi, setHepsi] = useState(false);
  if (!l.length) return null;
  return (
    <section aria-label="Yaklaşan özel günler" className={KUTU}>
      <h2 className={`${KUTU_BASLIK} mb-2`}>Yaklaşan özel günler</h2>
      <ul>
        {(hepsi ? l : l.slice(0, ILK_YAKLASAN)).map(({ gun, icerik }) => (
          <li key={gun.id} className="border-t first:border-t-0 border-[#CFC5B4]/60 dark:border-[#3A3A3A]">
            <button type="button" onClick={() => (icerik ? onAc(icerik) : onGun(gun.baslangic > bugun ? gun.baslangic : bugun))} className="w-full min-h-14 py-2 flex items-center gap-3 text-left cursor-pointer group">
              <span className="min-w-0 flex-1">
                <span className={`block text-[14px] font-medium leading-snug group-hover:underline ${YAZI}`}>{gun.ad}</span>
                <span className={`block text-[13px] ${IKINCIL}`}>{tarihAraligi(gun.baslangic, gun.bitis)}</span>
              </span>
              <span className={`shrink-0 text-[13px] font-medium ${icerik ? IKINCIL : KIRMIZI}`}>{icerik ? durumYazisi(icerik, bugun) : 'Boş'}</span>
            </button>
          </li>
        ))}
      </ul>
      {l.length > ILK_YAKLASAN && <button type="button" onClick={() => setHepsi(h => !h)} aria-expanded={hepsi} className={`min-h-11 text-[13px] cursor-pointer hover:underline ${IKINCIL}`}>{hepsi ? 'Daha az' : `${l.length - ILK_YAKLASAN} gün daha`}</button>}
    </section>
  );
};

export const StudyoTakvim: React.FC<Props & { /** Akışın başlığındaki hesap adı */ hesapAdi: string }> = ({ anahtar, liste, ozel, bugun, mesgul, hesapAdi, onAc, onGun, onTasi, onPaylasildi }) => {
  const [ay, setAy] = useState(bugun.slice(0, 7));
  const gunluk = useMemo(() => {
    const m = new Map<string, Icerik[]>();
    for (const i of liste) { const g = takvimGunu(i); if (g) m.set(g, [...(m.get(g) || []), i]); }
    return m;
  }, [liste]);
  const gunler = useMemo(() => ayGunleri(ay), [ay]);
  const sayfa = useMemo(() => akis(liste, bugun), [liste, bugun]);
  const uzun = ayinUzunlari(ozel, ay);
  const sirada = liste.filter(i => i.asama === 'hazir' && takvimGunu(i) >= bugun).length;
  const buAy = bugun.startsWith(ay);
  /** Telefon: içeriği ya da özel günü olanlar; bu ayda önümüzdeki on gün de */
  const telefonGunleri = gunler.filter(g => g.startsWith(ay) && (gunluk.has(g) || gununOzelleri(ozel, g).some(o => o.baslangic === g) || (g >= bugun && g < gunKaydir(bugun, 10))));
  const dokun = (g: string) => { const l = gunluk.get(g); if (l?.length === 1) onAc(l[0]); else onGun(g); };
  const gunAdi = (g: string) => [kisaTarih(g), ...gununOzelleri(ozel, g).map(o => o.ad), ...(gunluk.get(g) || []).map(i => i.baslik)].join(', ');
  const ok = (n: 1 | -1) => (
    <button type="button" onClick={() => setAy(a => ayKaydir(a, n))} aria-label={n === 1 ? 'Sonraki ay' : 'Önceki ay'} className={`w-11 h-11 shrink-0 grid place-items-center rounded-[13px] cursor-pointer ${IC_KUTU} ${YAZI} hover:bg-[#E4DCCD] dark:hover:bg-[#3A3A3A]`}>
      {n === 1 ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
    </button>
  );

  return (
    <div className="space-y-4">
      <GunuGecenler {...{ anahtar, liste, bugun, mesgul, onAc, onTasi, onPaylasildi }} />
      <div className="grid gap-4 xl:grid-cols-[1fr_330px] items-start">
        <section aria-label="Takvim" className={KUTU}>
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <h2 className={KUTU_BASLIK}>{ayYazisi(ay)}</h2>
            <span className={`text-[13px] ${IKINCIL}`}>{sirada ? `${sirada} içerik sırada` : 'Sırada içerik yok'}</span>
            {!buAy && <button type="button" onClick={() => setAy(bugun.slice(0, 7))} className={DUGME_SADE}>Bu ay</button>}
            {ok(-1)}{ok(1)}
          </div>
          {uzun.length > 0 && <p className={`-mt-2 mb-4 text-[13px] leading-relaxed ${OZEL_YAZI}`}>{uzun.map(o => `${o.ad}, ${tarihAraligi(o.baslangic, o.bitis)}`).join(' · ')}</p>}

          <div className="hidden md:grid grid-cols-7 gap-2">
            {GUN_KISA.map(g => <span key={g} className={`px-1 text-[13px] ${IKINCIL}`}>{g}</span>)}
            {gunler.map(g => {
              const l = gunluk.get(g) || [], n = Number(g.slice(8)), i = l.find(x => x.asama === 'paylasildi' || x.asama === 'hazir') || l[0];
              const o = gununOzelleri(ozel, g), gecmis = g < bugun, kenar = g === bugun ? 'ring-2 ring-inset ring-[#F26B6F]' : '', komsu = g.startsWith(ay) ? '' : 'opacity-55';
              const ozelSatiri = o.length > 0 && <span className={`block text-[13px] leading-tight font-medium break-words line-clamp-2 ${i ? 'text-[#8FC4A8]' : OZEL_YAZI}`}>{o.map(x => x.ad).join(', ')}</span>;
              if (i) return (
                <button key={g} type="button" onClick={() => dokun(g)} aria-label={gunAdi(g)} className={`relative min-h-[150px] rounded-[14px] overflow-hidden cursor-pointer ${IC_KUTU} ${komsu}`}>
                  <Gorsel anahtar={anahtar} i={i} className="absolute inset-0" />
                  <span className="absolute inset-x-0 bottom-0 bg-[#1C1C1C]/90 px-2.5 py-1.5 text-left text-[13px] leading-snug font-medium text-white">{ozelSatiri}<b className="text-[15px] font-semibold mr-1">{n}</b> {durumYazisi(i, bugun)}{l.length > 1 && `, +${l.length - 1}`}</span>
                  {g === bugun && <span aria-hidden className="absolute inset-0 rounded-[14px] ring-2 ring-inset ring-[#F26B6F]" />}
                </button>
              );
              if (gecmis) return <div key={g} className={`min-h-28 rounded-[14px] border border-[#CFC5B4] dark:border-[#3A3A3A] px-2.5 py-2 text-[14px] font-semibold ${IKINCIL} ${komsu}`}>{n}{ozelSatiri}</div>;
              return (
                <button key={g} type="button" onClick={() => onGun(g)} aria-label={`${gunAdi(g)}, boş. İçerik koy`} className={`group relative min-h-28 rounded-[14px] px-2.5 py-2 flex flex-col items-start text-left text-[14px] font-semibold cursor-pointer ${IC_KUTU} ${YAZI} ${kenar} ${komsu} hover:bg-[#E4DCCD] dark:hover:bg-[#3A3A3A]`}>
                  {n}{ozelSatiri}<Plus aria-hidden className={`absolute right-2 bottom-2 w-4 h-4 ${IKINCIL} group-hover:text-[#F26B6F]`} />
                </button>
              );
            })}
          </div>

          <ul className="md:hidden">
            {telefonGunleri.map(g => {
              const l = gunluk.get(g) || [], o = gununOzelleri(ozel, g);
              return (
                <li key={g} className="grid grid-cols-[48px_1fr] gap-3 items-center py-2.5 border-t first:border-t-0 border-[#CFC5B4]/60 dark:border-[#3A3A3A]">
                  <span className={`text-center text-[13px] ${IKINCIL}`}><b className={`block text-[22px] leading-tight font-semibold ${g === bugun ? KIRMIZI : YAZI}`}>{Number(g.slice(8))}</b>{GUN_KISA[haftaninGunu(g)]}</span>
                  <span className="min-w-0 space-y-2">
                    {o.length > 0 && <span className={`block text-[14px] font-medium ${OZEL_YAZI}`}>{o.map(x => x.ad).join(', ')}</span>}
                    {l.map(i => <IcerikKarti key={i.id} anahtar={anahtar} i={i} bugun={bugun} asamali duz onAc={() => onAc(i)} />)}
                    {!l.length && g >= bugun && <button type="button" onClick={() => onGun(g)} className={`w-full min-h-11 text-left text-[14px] cursor-pointer ${IKINCIL}`}>{g === bugun ? 'Bugün boş' : 'Boş'}, içerik koy</button>}
                  </span>
                </li>
              );
            })}
            {!telefonGunleri.length && <li className={`py-3 text-[14px] ${IKINCIL}`}>Bu ayda içerik yok.</li>}
          </ul>
        </section>

        <div className="space-y-4 min-w-0">
          <section aria-label="Akış" className={KUTU}>
            <div className="flex items-baseline gap-2 mb-4"><h2 className={KUTU_BASLIK}>Akış</h2><span className={`text-[13px] ${IKINCIL}`}>{hesapAdi}</span></div>
            {sayfa.length ? (<>
              <div className="grid grid-cols-3 md:max-xl:grid-cols-6 gap-[3px] rounded-[14px] overflow-hidden">
                {sayfa.slice(0, 18).map(i => (
                  <button key={i.id} type="button" onClick={() => onAc(i)} aria-label={i.baslik} className={`relative aspect-[4/5] cursor-pointer ${IC_KUTU}`}>
                    <Gorsel anahtar={anahtar} i={i} className="w-full h-full" />
                    <span className="absolute left-1 bottom-1 px-1.5 rounded-md bg-[#1C1C1C]/90 text-white text-[13px] leading-5 font-medium">{i.asama === 'paylasildi' ? 'Paylaşıldı' : kisaTarih(takvimGunu(i))}</span>
                  </button>
                ))}
              </div>
              <p className={`mt-3 text-[13px] leading-relaxed ${IKINCIL}`}>Hesap sayfası, sıradakiler çıkınca böyle görünecek. En yeni sol üstte.</p>
            </>) : <p className={BOS}>Günü belli hazır içerik yok. Takvimde boş bir güne dokun, içerik seç.</p>}
          </section>
          <Yaklasanlar {...{ liste, ozel, bugun, onAc, onGun }} />
        </div>
      </div>
    </div>
  );
};
