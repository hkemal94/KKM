import React, { useEffect, useMemo, useState } from 'react';
import { Check, ExternalLink, Plus, RefreshCw, Send, Star, Trash2, Undo2, X } from 'lucide-react';
import { depoSayfasi } from '../../lib/depoBelgesi';
import { anahtariOku } from '../../lib/oyunAyarlari';
import {
  ETKINLIK_SAYISI, KOZMETIK_GRUPLARI, KOZMETIK_YOLU, acilisYazisi, grupOgeleri, kopyala, kozmetikDegisiklikleri,
  kozmetikDenetle, kozmetikGonder, kozmetikOku, odulTablosu, oyundaSayaci, renkEkle, varsayilanYap,
  type Acilis, type KozmetikDosyasi, type KozmetikGrubu, type KozmetikOge, type OdulOgesi
} from '../../lib/kartKozmetikleri';
import { useKaydedilmemis } from '../../lib/kaydedilmemis';
import { SekmeCipleri } from '../urunler/SekmeCipleri';
import { AnahtarKarti } from './OyunAyarlari';
import { DUGME_BOS, DUGME_LAC, ETIKET, IKINCIL, KART, YAZI } from '../anasayfa/stil';

/**
 * Oyunlar → Düzada Cards Club → Kozmetik ve ödüller (8 Aralık; `lib/kartKozmetikleri.ts`). Oyunun
 * deposundaki kozmetik dosyası her açılışta canlı okunur. Kemal öğeleri oyuna koyar ya da çıkarır, açılış
 * yolunu seçer, masaya yeni renk ekler; "Oyuna gönder" oyunun deposunda PR açar, birleştiren Kemal.
 * KKM kayıtlarına hiçbir şey yazılmaz.
 */

const kutu = 'text-[14px] bg-[#F3EFE8] dark:bg-[#0B132B] text-[#0E1C4F] dark:text-[#F3EFE8] rounded-xl px-3 py-2 focus:outline-hidden focus:ring-2 focus:ring-[#F26B6F]/50';
type Gorunum = KozmetikGrubu | 'odul';

/** "Oyunda" anahtarı */
const Anahtar: React.FC<{ acik: boolean; onDegis: (a: boolean) => void; etiket: string }> = ({ acik, onDegis, etiket }) => (
  <button
    type="button" role="switch" aria-checked={acik} aria-label={etiket} onClick={() => onDegis(!acik)}
    className="inline-flex items-center gap-2 min-h-9 cursor-pointer"
  >
    <span className={`relative w-10 h-6 rounded-full transition-colors ${acik ? 'bg-[#0E1C4F] dark:bg-[#F26B6F]' : 'bg-[#CFC5B4] dark:bg-[#2C3C72]'}`}>
      <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-[#FAF8F5] transition-all ${acik ? 'left-[1.125rem]' : 'left-0.5'}`} />
    </span>
    <span className={`text-[12px] font-semibold ${acik ? YAZI : IKINCIL}`}>{acik ? 'Oyunda' : 'Oyunda değil'}</span>
  </button>
);

/** Açılış seçimi: Baştan açık / N. etkinlik / N. büyük pul */
const AcilisSecimi: React.FC<{ acilis: Acilis; onDegis: (a: Acilis) => void; kilitli?: string; etiket: string }> = ({ acilis, onDegis, kilitli, etiket }) => {
  const sira = acilis.tur === 'hep' ? 1 : acilis.sira;
  const [pulYazi, setPulYazi] = useState(String(sira));
  useEffect(() => { if (acilis.tur === 'buyukPul' && Number.isFinite(acilis.sira) && Number(pulYazi) !== acilis.sira) setPulYazi(String(acilis.sira)); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acilis]);
  if (kilitli) return <span className={`text-[12px] ${IKINCIL}`}>{acilisYazisi(acilis)} · {kilitli}</span>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label={`${etiket}: açılış`} value={acilis.tur} className={kutu}
        onChange={e => {
          const t = e.target.value;
          onDegis(t === 'hep' ? { tur: 'hep' } : t === 'etkinlik' ? { tur: 'etkinlik', sira: Math.min(Math.max(sira, 1), ETKINLIK_SAYISI) } : { tur: 'buyukPul', sira: Math.max(sira, 1) });
        }}
      >
        <option value="hep">Baştan açık</option>
        <option value="etkinlik">Etkinlikle</option>
        <option value="buyukPul">Büyük pulla</option>
      </select>
      {acilis.tur === 'etkinlik' && (
        <select aria-label={`${etiket}: etkinlik`} value={acilis.sira} className={kutu} onChange={e => onDegis({ tur: 'etkinlik', sira: Number(e.target.value) })}>
          {Array.from({ length: ETKINLIK_SAYISI }, (_, i) => <option key={i} value={i + 1}>{i + 1}. etkinlik</option>)}
        </select>
      )}
      {acilis.tur === 'buyukPul' && (
        <label className="inline-flex items-center gap-1.5">
          <input
            inputMode="numeric" aria-label={`${etiket}: büyük pul sırası`} value={pulYazi}
            onChange={e => { setPulYazi(e.target.value); const n = /^\d+$/.test(e.target.value.trim()) ? Number(e.target.value) : NaN; onDegis({ tur: 'buyukPul', sira: n }); }}
            className={`${kutu} w-16 text-right ${/^[1-9]\d*$/.test(pulYazi.trim()) ? '' : 'ring-2 ring-[#D6484C]'}`}
          />
          <span className={`text-[12px] ${IKINCIL}`}>. büyük pul</span>
        </label>
      )}
    </div>
  );
};

/** Ödül satırındaki öğe: grup · ad, oyunda değilse soluk */
const OdulCipi: React.FC<{ o: OdulOgesi }> = ({ o }) => (
  <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-[#CFC5B4] dark:border-[#2C3C72] text-[12px] ${o.oyunda ? YAZI : `${IKINCIL} opacity-60 line-through`}`} title={o.oyunda ? undefined : 'Oyunda değil'}>
    {o.renk && <span className="w-3 h-3 rounded-full border border-black/10" style={{ background: o.renk }} />}
    <span className={IKINCIL}>{o.grupAdi}</span> · {o.ad}
  </span>
);

export const KartKozmetikleri: React.FC<{ depo: string }> = ({ depo }) => {
  const [okunan, setOkunan] = useState<{ dosya: KozmetikDosyasi; ham: string } | 'yok' | 'yukleniyor' | { hata: string }>('yukleniyor');
  const [tur, setTur] = useState(0);
  const [taslak, setTaslak] = useState<KozmetikDosyasi | null>(null);
  const [gorunum, setGorunum] = useState<Gorunum>('masaRengi');
  const [yeniAd, setYeniAd] = useState('');
  const [yeniRenk, setYeniRenk] = useState('#2c3c72');
  const [anahtar, setAnahtar] = useState(anahtariOku);
  const [onayAcik, setOnayAcik] = useState(false);
  const [gonderim, setGonderim] = useState<'bos' | 'gidiyor' | { pr: string } | { hata: string }>('bos');

  useEffect(() => {
    let iptal = false;
    setOkunan('yukleniyor');
    kozmetikOku(depo)
      .then(o => { if (!iptal) { setOkunan(o); setTaslak(o === 'yok' ? null : kopyala(o.dosya)); } })
      .catch(e => { if (!iptal) setOkunan({ hata: e instanceof Error ? e.message : String(e) }); });
    return () => { iptal = true; };
  }, [depo, tur]);

  const dosya = typeof okunan === 'object' && 'dosya' in okunan ? okunan.dosya : null;
  const satirlar = useMemo(() => (dosya && taslak ? kozmetikDegisiklikleri(dosya, taslak) : []), [dosya, taslak]);
  const hatalar = useMemo(() => (dosya && taslak ? kozmetikDenetle(taslak, dosya) : []), [dosya, taslak]);
  const oduller = useMemo(() => (taslak ? odulTablosu(taslak) : null), [taslak]);
  useKaydedilmemis(satirlar.length > 0);

  const ust = (
    <div className="flex flex-wrap items-center gap-2">
      <span className={`text-[13px] ${IKINCIL} min-w-0 break-all`}>
        Depodan okunuyor: <span className={`font-semibold ${YAZI}`}>{depo}</span> · {KOZMETIK_YOLU}
      </span>
      <span className="flex-1" />
      <button type="button" className={DUGME_BOS} onClick={() => {
        if (satirlar.length && !window.confirm('Değişiklikler silinsin, dosya yeniden okunsun mu?')) return;
        setGonderim('bos'); setOnayAcik(false); setTur(t => t + 1);
      }}>
        <RefreshCw className="w-3.5 h-3.5" /> Yenile
      </button>
      {dosya && <a href={depoSayfasi(depo, KOZMETIK_YOLU)} target="_blank" rel="noreferrer" className={DUGME_BOS}><ExternalLink className="w-3.5 h-3.5" /> Depoda aç</a>}
    </div>
  );

  if (okunan === 'yukleniyor') return <div className="space-y-4">{ust}<p className={`text-[14px] ${IKINCIL}`}>Kozmetikler okunuyor…</p></div>;
  if (okunan === 'yok') return (
    <div className="space-y-4">{ust}
      <div className={`${KART} p-4 text-[14px] ${YAZI}`}>
        Oyunda kozmetik listesi henüz yok. <span className={IKINCIL}>Oyunun deposunda {KOZMETIK_YOLU} birleşince burada görünür.</span>
      </div>
    </div>
  );
  if (!dosya || !taslak || !oduller) return <div className="space-y-4">{ust}<p className={`text-[14px] ${IKINCIL}`}>Okunamadı: {typeof okunan === 'object' && 'hata' in okunan ? okunan.hata : ''}</p></div>;

  const ogeDegis = (g: KozmetikGrubu, id: string, degis: (o: KozmetikOge) => void) => {
    setTaslak(t => {
      if (!t) return t;
      const k = kopyala(t);
      degis(k.gruplar[g].ogeler[id]);
      return k;
    });
  };
  const renkCikar = (id: string) => setTaslak(t => {
    if (!t) return t;
    const k = kopyala(t);
    delete k.gruplar.masaRengi.ogeler[id];
    return k;
  });

  const gonder = async () => {
    if (!anahtar || !satirlar.length || hatalar.length || !('ham' in okunan)) return;
    setGonderim('gidiyor');
    try {
      const pr = await kozmetikGonder(anahtar, depo, okunan.ham, taslak, satirlar);
      setGonderim({ pr });
      setOnayAcik(false);
      setTaslak(kopyala(dosya));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setGonderim({ hata: e instanceof Error ? e.message : String(e) });
    }
  };

  const sekmeler: Array<{ id: Gorunum; ad: string }> = [
    ...KOZMETIK_GRUPLARI.filter(g => taslak.gruplar[g]).map(g => {
      const s = oyundaSayaci(taslak, g);
      return { id: g as Gorunum, ad: `${taslak.gruplar[g].ad} · ${s.oyunda}/${s.toplam}` };
    }),
    { id: 'odul', ad: 'Ödüller' }
  ];

  const grupGorunumu = (g: KozmetikGrubu) => {
    const grup = taslak.gruplar[g];
    if (!grup) return null;
    const s = oyundaSayaci(taslak, g);
    const eskiler = dosya.gruplar[g]?.ogeler || {};
    return (
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline gap-2">
          <h3 className={`text-[15px] font-bold ${YAZI}`}>{grup.ad}</h3>
          <span className={ETIKET}>{s.oyunda} / {s.toplam} oyunda</span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {grupOgeleri(taslak, g).map(([id, o]) => {
            const eski = eskiler[id];
            const degisti = !eski || JSON.stringify(eski) !== JSON.stringify(o);
            const etkinlikArkasi = g === 'kartArkasi' && /^etkinlik-\d+$/.test(id);
            return (
              <div key={id} className={`${KART} p-3 space-y-2 ${degisti ? 'ring-2 ring-[#F26B6F]/50' : ''} ${o.oyunda ? '' : 'opacity-80'}`}>
                <div className="flex items-start gap-2">
                  {g === 'masaRengi' && (
                    <span className="w-8 h-8 shrink-0 rounded-lg border border-black/10 dark:border-white/20" style={{ background: o.renk }} title={o.renk} />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className={`text-[14px] font-semibold ${YAZI} break-words`}>{o.ad}</div>
                    <div className={`text-[11px] ${IKINCIL} font-mono break-all`}>{id}{o.renk ? ` · ${o.renk}` : ''}{!eski ? ' · yeni' : ''}</div>
                  </div>
                  {o.varsayilan
                    ? <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D6484C] dark:text-[#F26B6F]"><Star className="w-3.5 h-3.5 fill-current" /> Varsayılan</span>
                    : <button type="button" className={`${DUGME_BOS} !min-h-9`} title="Oyuncu bu öğeyle başlar" onClick={() => setTaslak(t => (t ? varsayilanYap(t, g, id) : t))}><Star className="w-3.5 h-3.5" /> Varsayılan yap</button>}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <Anahtar acik={o.oyunda} etiket={`${o.ad}: oyunda`} onDegis={a => ogeDegis(g, id, x => { x.oyunda = a; })} />
                  <AcilisSecimi
                    acilis={o.acilis} etiket={o.ad}
                    kilitli={etkinlikArkasi ? 'etkinliğin kendi ödülü' : undefined}
                    onDegis={a => ogeDegis(g, id, x => { x.acilis = a; })}
                  />
                  {g === 'masaRengi' && !eski && (
                    <button type="button" className={`${DUGME_BOS} !min-h-9`} onClick={() => renkCikar(id)}><Trash2 className="w-3.5 h-3.5" /> Çıkar</button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        {g === 'masaRengi' ? (
          <div className={`${KART} p-3 space-y-2`}>
            <div className={ETIKET}>Yeni masa rengi</div>
            <div className="flex flex-wrap items-center gap-2">
              <input value={yeniAd} onChange={e => setYeniAd(e.target.value)} placeholder="Renk adı (ör. Gece mavisi)" aria-label="Yeni rengin adı" className={`${kutu} flex-1 min-w-[10rem]`} />
              <input type="color" value={yeniRenk} onChange={e => setYeniRenk(e.target.value)} aria-label="Yeni renk" className="w-11 h-11 rounded-lg cursor-pointer bg-transparent" />
              <span className={`text-[12px] font-mono ${IKINCIL}`}>{yeniRenk}</span>
              <button type="button" className={DUGME_LAC} disabled={!yeniAd.trim()} onClick={() => { setTaslak(t => (t ? renkEkle(t, yeniAd, yeniRenk) : t)); setYeniAd(''); }}>
                <Plus className="w-3.5 h-3.5" /> Ekle
              </button>
            </div>
            <p className={`text-[12px] ${IKINCIL}`}>Yeni renk oyunda ve baştan açık eklenir; kimliği addan çıkar. Ad yalnız burada görünür.</p>
          </div>
        ) : (
          <p className={`text-[12px] ${IKINCIL}`}>Bu grupta öğeler oyunun kodunda çiziliyor; buradan yeni öğe eklenmez. Yeni çizim ajansa iş: oyunun sayfasından "Ajansa gönder".</p>
        )}
      </section>
    );
  };

  const odulGorunumu = (
    <section className="space-y-4">
      <p className={`text-[13px] ${IKINCIL}`}>Hangi etkinlik ve büyük pulla ne açılıyor. Öğelerin açılış seçiminden çıkar; değiştirmek için ilgili gruba geç. Üstü çizili öğe oyunda değil.</p>
      <div className={`${KART} p-3 space-y-1`}>
        <h3 className={`text-[15px] font-bold ${YAZI} pb-1`}>Kulüp etkinlikleri</h3>
        <div className="divide-y divide-[#E4DCCD] dark:divide-[#2C3C72]">
          {oduller.etkinlik.map((l, i) => (
            <div key={i} className="py-2 flex flex-wrap items-center gap-2">
              <span className={`${ETIKET} w-24 shrink-0`}>{i + 1}. etkinlik</span>
              {l.length ? l.map(o => <OdulCipi key={`${o.grup}.${o.id}`} o={o} />) : <span className={`text-[12px] ${IKINCIL}`}>ödül yok</span>}
            </div>
          ))}
        </div>
      </div>
      <div className={`${KART} p-3 space-y-1`}>
        <h3 className={`text-[15px] font-bold ${YAZI} pb-1`}>Büyük pullar</h3>
        {oduller.buyukPul.length ? (
          <div className="divide-y divide-[#E4DCCD] dark:divide-[#2C3C72]">
            {oduller.buyukPul.map((l, i) => (
              <div key={i} className="py-2 flex flex-wrap items-center gap-2">
                <span className={`${ETIKET} w-24 shrink-0`}>{i + 1}. büyük pul</span>
                {l.length ? l.map(o => <OdulCipi key={`${o.grup}.${o.id}`} o={o} />) : <span className={`text-[12px] ${IKINCIL}`}>ödül yok</span>}
              </div>
            ))}
          </div>
        ) : <p className={`text-[12px] ${IKINCIL}`}>Büyük pulla açılan öğe yok.</p>}
      </div>
    </section>
  );

  const hataGonderim = typeof gonderim === 'object' && 'hata' in gonderim ? gonderim.hata : '';
  const gonderilemez = !satirlar.length ? '' : hatalar.length ? 'Kural bozuluyor; aşağıdakiler düzelince gönderilir.' : !anahtar ? 'Göndermek için yukarıya GitHub anahtarı gir.' : '';

  return (
    <div className="space-y-4 pb-28">
      {ust}
      <p className={`text-[13px] ${IKINCIL}`}>
        Oyundaki bütün kart kozmetikleri. Bir öğeyi oyuna koy ya da çıkar, nasıl açılacağını seç; en altta <b>Oyuna gönder</b>:
        oyunun deposunda PR açılır, GitHub'da birleştirince oyun yeni listeyle kurulur. Birleşene kadar burada depodaki hâli görünür.
      </p>
      <AnahtarKarti anahtar={anahtar} onDegis={setAnahtar} />
      {typeof gonderim === 'object' && 'pr' in gonderim && (
        <div className={`${KART} p-3 text-[14px] ${YAZI}`}>
          PR açıldı: <a href={gonderim.pr} target="_blank" rel="noreferrer" className="underline decoration-[#F26B6F] underline-offset-2 break-all">{gonderim.pr}</a>. Birleştirince oyuna geçer.
        </div>
      )}
      <SekmeCipleri sekmeler={sekmeler} aktif={gorunum} onSec={setGorunum} etiket="Kozmetik grupları" />
      {gorunum === 'odul' ? odulGorunumu : grupGorunumu(gorunum)}

      {onayAcik && satirlar.length > 0 && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-3" onClick={() => setOnayAcik(false)}>
          <div className={`${KART} p-4 w-full max-w-xl max-h-[85vh] overflow-y-auto space-y-3`} onClick={e => e.stopPropagation()} role="dialog" aria-label="Oyuna gönderilecek değişiklikler">
            <div className="flex items-center gap-2">
              <h3 className={`text-[15px] font-bold ${YAZI} flex-1`}>Oyuna gidecek {satirlar.length} değişiklik</h3>
              <button type="button" className={`${DUGME_BOS} !min-h-9`} aria-label="Kapat" onClick={() => setOnayAcik(false)}><X className="w-3.5 h-3.5" /></button>
            </div>
            <ul className="divide-y divide-[#E4DCCD] dark:divide-[#2C3C72]">
              {satirlar.map((s, i) => (
                <li key={i} className="py-2 text-[13px]">
                  <div className={YAZI}><span className={IKINCIL}>{s.grup} ·</span> <b>{s.oge}</b> <span className={IKINCIL}>· {s.alan}</span></div>
                  <div className={IKINCIL}>{s.eski} → <span className="font-semibold text-[#D6484C] dark:text-[#F26B6F]">{s.yeni}</span></div>
                </li>
              ))}
            </ul>
            <p className={`text-[12px] ${IKINCIL}`}>Onaylayınca oyunun deposunda yeni dal ve PR açılır. KKM kayıtlarına bir şey yazılmaz.</p>
            {hataGonderim && <p className="text-[12px] text-[#D6484C] dark:text-[#F26B6F]">{hataGonderim}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" className={DUGME_BOS} onClick={() => setOnayAcik(false)}>Vazgeç</button>
              <button type="button" className={DUGME_LAC} disabled={!anahtar || hatalar.length > 0 || gonderim === 'gidiyor'} onClick={gonder}>
                <Check className="w-3.5 h-3.5" /> {gonderim === 'gidiyor' ? 'Gönderiliyor…' : 'Onayla ve gönder'}
              </button>
            </div>
          </div>
        </div>
      )}

      {(satirlar.length > 0 || gonderim === 'gidiyor') && (
        <div className="fixed bottom-0 inset-x-0 z-40 p-3 lg:pl-16">
          <div className={`${KART} p-3 shadow-lg space-y-2 max-w-3xl mx-auto`}>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`${ETIKET} flex-1 min-w-0`}>
                {satirlar.length} değişiklik
                {gonderilemez && <span className="block normal-case tracking-normal font-sans text-[12px] text-[#D6484C] dark:text-[#F26B6F]">{gonderilemez}</span>}
                {hataGonderim && !onayAcik && <span className="block normal-case tracking-normal font-sans text-[12px] text-[#D6484C] dark:text-[#F26B6F]">{hataGonderim}</span>}
              </span>
              <button type="button" className={DUGME_BOS} onClick={() => { setTaslak(kopyala(dosya)); setGonderim('bos'); }}><Undo2 className="w-3.5 h-3.5" /> Geri al</button>
              <button type="button" className={DUGME_LAC} disabled={!anahtar || hatalar.length > 0 || gonderim === 'gidiyor'} onClick={() => setOnayAcik(true)}>
                <Send className="w-3.5 h-3.5" /> Oyuna gönder
              </button>
            </div>
            {hatalar.length > 0 && (
              <ul className="text-[12px] text-[#D6484C] dark:text-[#F26B6F] list-disc pl-5 max-h-28 overflow-y-auto">
                {hatalar.map((h, i) => <li key={i}>{h}</li>)}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
