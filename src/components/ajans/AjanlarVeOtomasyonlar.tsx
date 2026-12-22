import React, { useEffect, useMemo, useState } from 'react';
import { KisaListe } from '../kabuk/KisaListe';
import { AlertTriangle, ChevronDown, ChevronRight, Clock, ExternalLink, RefreshCw, Save } from 'lucide-react';
import type { Item } from '../../types';
import { anahtariOku } from '../../lib/oyunAyarlari';
import type { AjansIsi } from '../../lib/isler';
import { berisiYazisi, saatYazisi, type KisiIsi } from '../../lib/kimdeNeVar';
import { useIzleme } from './useIzleme';
import {
  ajanlariOku, bugunSirada, DIS_KADRO, GUNLER, gunYaz, isoHafta, siradakiTurGunu, KEMS, KOSULLAR, MODELLER, MODEL_ADI, modelleriOku, modelleriYaz, VARSAYILAN_TUR_SAATI, varsayilanZaman, zamanlayiciOku, zamanlayiciYaz, zamanOzeti,
  type AjanBilgisi, type AjanZamani, type GunKodu, type ModelKodu, type TurAyari
} from '../../lib/ajanlar';
import { SayfaBasi } from '../kabuk/SayfaBasi';
import { SayfaRayi } from '../SayfaRayi';
import { AjansSayfasi } from '../anasayfa/AjansSayfasi';
import type { AkisOdagi } from './IsAkisi';
import { IsAkisiSayfasi } from './IsAkisiSayfasi';
import type { Bildirim } from '../../lib/bildirimler';
import { LimitUyarisiKutusu } from './AracHaklari';
import { HakVeLimit } from './HakVeLimit';
import { ajaninAdimlari, cizimOku, type Cizim } from '../../lib/isAkisi';
import { DUGME_BOS, DUGME_LAC, ETIKET, IKINCIL, KART, YAZI, neZaman } from '../anasayfa/stil';
import { ajansOnbelleginiTemizle } from '../../lib/ajansOkuma';

/**
 * Ajans → Ajanlar ve otomasyonlar (2 Kasım, yol haritası 4. adım; Kemal'in
 * yerleşimi, Tur 9). Üç bölüm:
 *   - Ajanlar: her ajanın kartı (ne yapar, hangi ekran, durumu, şu anki ve sıradaki işi,
 *     son biteni). Durum "Kimde ne var"la aynı kaynaktan (`useIzleme`); gece turunda günü
 *     olup olmadığı ayrı, küçük bilgi. Limit uyarısını Kems yazar;
 *     altında her aracın kalan hakkı (`HakVeLimit`, 22 Aralık).
 *   - 22 Aralık (Kemal: "mantığa oturmayanları güncelleyelim"): üstte çalışma düzeni (mesai ya
 *     da gece, `kkm/isler.json` → `mod`). Mesaide sabit günler "Gece turu takvimi"nde kapalı durur.
 *   - Zamanlayıcı (12 Kasım, Kemal: "gerçekten çalışsın"): tek gece turu;
 *     her ajan için günler, iki haftada bir, ayda bir ya da "iş olunca".
 *     "Kaydet" ajansın deposuna yazar (`lib/ajanlar.ts`); gece turu her gece
 *     bu ayarı okur, değişiklik ertesi gece geçerli olur.
 *   - İş akışı (2 Aralık, KKM gezisi not 6): kimde ne var, sırada ne var, senden
 *     beklenen; eski akış çizimi altta (`IsAkisiSayfasi`).
 *   - Ajans bağlantısı: eski Durum → Ajans (anahtar, tepsi, viki, dosyalar).
 * 7. adım (2 Kasım, Kemal: "ajanların içine girdiğimde künyeleri, takvimleri,
 * eski işleri görünür olsun; modelini seçebileyim"): kartta "Ayrıntı" açılır;
 * model seçimi aynı "Kaydet"le `kkm/ajan-modelleri.json`'a yazılır.
 * KKM kayıtlarına hiçbir şey yazılmaz.
 */
export type AjanlarSekmesi = 'ajanlar' | 'zamanlayici' | 'isakisi' | 'baglanti';

interface Props {
  items: Item[];
  sekme: AjanlarSekmesi;
  onSekme: (s: AjanlarSekmesi) => void;
  onUpdateItem: (item: Item) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
  onAddItem?: (item: Omit<Item, 'id' | 'createdAt' | 'updatedAt' | 'userId'> & { id?: string }) => Promise<void>;
  /** İş akışındaki ekran kutusu: KKM'de o ekrana git */
  onGit?: (hedef: string) => void;
  /** Ajans bağlantısı: Onay bekleyenler'deki iş sayısı (zilden) */
  onaySayisi?: number;
  /** Ajans bağlantısı → boş künye grubundan maddeyi aç */
  onMaddeAc?: (item: Item) => void;
  /** Zilin bildirimleri: İş akışı'ndaki Onay bekleyenler sayısı (2 Aralık) */
  bildirimler?: Bildirim[];
}

const BOLUMLER = [
  { id: 'ajanlar', label: 'Ajanlar' },
  { id: 'zamanlayici', label: 'Zamanlayıcı' },
  { id: 'isakisi', label: 'İş akışı' },
  { id: 'baglanti', label: 'Ajans bağlantısı' }
];

const hataYazi = (e: unknown) => (e instanceof Error ? e.message : String(e));
const GIRDI = `min-h-9 px-2 rounded-lg text-[12px] bg-[#FAF8F5] dark:bg-[#262626] ${YAZI} border border-[#CFC5B4] dark:border-[#3A3A3A]`;
const cip = (on: boolean) => `min-h-9 px-2.5 rounded-full text-[11px] font-semibold border cursor-pointer ${on ? 'bg-[#F26B6F] border-transparent text-white' : 'border-[#CFC5B4] dark:border-[#3A3A3A] hover:border-[#F26B6F]'}`;

export const AjanlarVeOtomasyonlar: React.FC<Props> = ({ items, sekme, onSekme, onUpdateItem, onDeleteItem, onAddItem, onGit, onaySayisi, onMaddeAc, bildirimler }) => {
  const anahtar = anahtariOku();
  const [tur, setTur] = useState(0);
  const [ajanlar, setAjanlar] = useState<AjanBilgisi[] | 'yukleniyor' | { hata: string }>('yukleniyor');
  const { dosya: isler, hata: islerHatasi, veri: izleme } = useIzleme(anahtar, items, tur);
  const mesai = isler?.mod === 'mesai';
  /** Kayıtlı ayar ve ekrandaki taslak */
  const [kayitli, setKayitli] = useState<Record<string, AjanZamani>>({});
  const [taslak, setTaslak] = useState<Record<string, AjanZamani>>({});
  /** Turun kendi ayarı: saat, açık / durdu, atlanan geceler, bir kerelik ajanlar */
  const [turKayitli, setTurKayitli] = useState<TurAyari>({ turSaati: VARSAYILAN_TUR_SAATI, turAcik: true });
  const [turTaslak, setTurTaslak] = useState<TurAyari>({ turSaati: VARSAYILAN_TUR_SAATI, turAcik: true });
  const saatTaslak = turTaslak.turSaati || VARSAYILAN_TUR_SAATI;
  const saatKayitli = turKayitli.turSaati || VARSAYILAN_TUR_SAATI;
  /** Model seçimi: kayıtlı ve taslak (yalnız Kemal'in seçtikleri) */
  const [modelKayitli, setModelKayitli] = useState<Record<string, ModelKodu>>({});
  const [modelTaslak, setModelTaslak] = useState<Record<string, ModelKodu>>({});
  /** Ayrıntısı açık ajan */
  const [secili, setSecili] = useState<string | null>(null);
  /** İş akışı (13 Kasım): ajan kartından akışa, akıştan ajan kartına */
  const [akisOdagi, setAkisOdagi] = useState<AkisOdagi | null>(null);
  const [resmiAkis, setResmiAkis] = useState<Cizim | null>(null);
  useEffect(() => {
    if (!anahtar || !secili || resmiAkis) return;
    cizimOku(anahtar, 'resmi').then(setResmiAkis).catch(() => { /* kartta adımlar görünmez */ });
  }, [anahtar, secili, resmiAkis]);
  const ajanKartinaGit = (ad: string) => {
    const kartAdi = ad === 'kems' ? 'Kems' : ad;
    setSecili(kartAdi); onSekme('ajanlar');
    window.setTimeout(() => document.getElementById(`ajan-${kartAdi}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
  };
  /** Zamanlayıcıda ayarı açık satır (kompakt liste; 12 Kasım) */
  const [duzenlenen, setDuzenlenen] = useState<string | null>(null);
  /** Limit uyarısı aç / kapa (12 Kasım, Kemal); yalnız bu tarayıcıda, kayda yazılmaz */
  const [limitGoster, setLimitGoster] = useState(() => { try { return localStorage.getItem('kkm-limit-uyarisi') !== 'kapali'; } catch { return true; } });
  const limitDegistir = () => setLimitGoster(g => {
    try { localStorage.setItem('kkm-limit-uyarisi', g ? 'kapali' : 'acik'); } catch { /* yok */ }
    return !g;
  });
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [mesaj, setMesaj] = useState<string | null>(null);

  useEffect(() => {
    if (!anahtar) return;
    let iptal = false;
    setAjanlar('yukleniyor');
    Promise.all([ajanlariOku(anahtar), zamanlayiciOku(anahtar), modelleriOku(anahtar)])
      .then(([a, z, m]) => {
        if (iptal) return;
        setAjanlar(a);
        setKayitli(z.ajanlar);
        setTaslak(z.ajanlar);
        const t: TurAyari = { turSaati: z.turSaati, turAcik: z.turAcik, atla: z.atla, ekstra: z.ekstra };
        setTurKayitli(t);
        setTurTaslak(t);
        setModelKayitli(m);
        setModelTaslak(m);
      })
      .catch(e => { if (!iptal) setAjanlar({ hata: hataYazi(e) }); });
    return () => { iptal = true; };
  }, [anahtar, tur]);

  const zaman = (ad: string) => taslak[ad] ?? varsayilanZaman(ad);
  const degistir = (ad: string, d: Partial<AjanZamani>) => setTaslak(t => ({ ...t, [ad]: { ...(t[ad] ?? varsayilanZaman(ad)), ...d } }));
  const zamanDegisti = useMemo(() => JSON.stringify(taslak) !== JSON.stringify(kayitli) || JSON.stringify(turTaslak) !== JSON.stringify(turKayitli), [taslak, kayitli, turTaslak, turKayitli]);
  const modelDegisti = useMemo(() => JSON.stringify(modelTaslak) !== JSON.stringify(modelKayitli), [modelTaslak, modelKayitli]);
  const degisti = zamanDegisti || modelDegisti;

  const kaydet = async () => {
    if (!anahtar || !Array.isArray(ajanlar)) return;
    setKaydediliyor(true);
    setMesaj(null);
    try {
      if (zamanDegisti) {
        const hepsi = Object.fromEntries(ajanlar.map(a => [a.ad, zaman(a.ad)]));
        await zamanlayiciYaz(anahtar, hepsi, turTaslak);
        setKayitli(hepsi);
        setTaslak(hepsi);
        setTurKayitli(turTaslak);
      }
      if (modelDegisti) {
        await modelleriYaz(anahtar, modelTaslak);
        setModelKayitli(modelTaslak);
      }
      setMesaj([zamanDegisti && 'Zamanlayıcı kaydedildi; gece turu bu geceden itibaren buna göre çalışır.', modelDegisti && 'Model seçimi kaydedildi; Kems ajanları bu modelle çalıştırır.'].filter(Boolean).join(' '));
    } catch (e) {
      setMesaj(`Kaydedilemedi: ${hataYazi(e)}`);
    } finally { setKaydediliyor(false); }
  };

  /** Ajanın canlı kartı; iş listesi okunamadıysa yok */
  const izle = (ad: string) => izleme?.ajanlar.find(k => k.kim === ad);
  const eskiIsler = (ad: string) => (izleme?.biten || []).filter(i => i.kimde === ad);
  const modelKodu = (a: AjanBilgisi): string | undefined => modelTaslak[a.ad] ?? a.modelKodu;

  /** Ayrıntı: künye, model, takvim, işler */
  const ayrinti = (a: AjanBilgisi, dosyasiz: boolean) => {
    const z = zaman(a.ad);
    const k = izle(a.ad);
    const el = k ? [...k.suan, ...k.sirada] : [];
    const eski = eskiIsler(a.ad);
    const m = modelKodu(a);
    const acikIs = (i: KisiIsi) => (
      <li key={i.anahtar} className={`text-[12px] ${YAZI}`}>
        {i.kisa}{i.satir && <span className={IKINCIL}> · {i.satir.code}</span>}
        {i.basladi && <span className={`block text-[11px] ${IKINCIL}`}>{berisiYazisi(i.basladi)} çalışıyor</span>}
      </li>
    );
    const isSatiri = (i: AjansIsi) => (
      <li key={i.id} className={`text-[12px] ${YAZI}`}>
        {i.metin}
        <span className={`block text-[11px] ${IKINCIL}`}>
          {i.bitti ? neZaman(Date.parse(i.bitti)) : i.guncellendi ? neZaman(Date.parse(i.guncellendi)) : ''}
          {i.kanit && <> · <a href={i.kanit} target="_blank" rel="noreferrer" className="underline inline-flex items-center gap-0.5">kanıt <ExternalLink className="w-3 h-3" /></a></>}
        </span>
      </li>
    );
    return (
      <div className="mt-1 pt-3 border-t border-[#CFC5B4]/70 dark:border-[#3A3A3A] space-y-3">
        <div>
          <div className={ETIKET}>Künye</div>
          <p className={`mt-1 text-[12px] leading-relaxed ${YAZI}`}>{a.aciklama}</p>
          {a.araclar && <p className={`mt-1 text-[11px] ${IKINCIL}`}>Araçları: {a.araclar.split(',').map(t => t.trim().replace(/^mcp__\w+__/, '')).join(' · ')}</p>}
          {a.govde && (
            <details className="mt-1">
              <summary className={`text-[11px] cursor-pointer ${IKINCIL}`}>Görev ve kuralları (ajan dosyası)</summary>
              <pre className={`mt-1 max-h-72 overflow-y-auto whitespace-pre-wrap font-sans text-[11px] leading-relaxed p-2 rounded-lg bg-[#F3EFE8] dark:bg-[#1C1C1C] ${YAZI}`}>{a.govde}</pre>
            </details>
          )}
        </div>
        {!(dosyasiz && a.ad !== 'Kems') && <div>
          <div className={ETIKET}>Model</div>
          {dosyasiz ? (
            <p className={`mt-1 text-[12px] ${IKINCIL}`}>Kems ana oturumdur; senin açtığın oturumun modeliyle çalışır.</p>
          ) : (<>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {MODELLER.map(x => (
                <button key={x.kod} type="button" aria-pressed={m === x.kod} title={x.aciklama}
                  onClick={() => setModelTaslak(t => (x.kod === a.modelKodu ? Object.fromEntries(Object.entries(t).filter(([k]) => k !== a.ad)) as Record<string, ModelKodu> : { ...t, [a.ad]: x.kod }))}
                  className={cip(m === x.kod)}>{x.ad}</button>
              ))}
            </div>
            <p className={`mt-1 text-[11px] ${IKINCIL}`}>{MODELLER.find(x => x.kod === m)?.aciklama ?? ''}{a.modelKodu ? ` · dosyadaki: ${MODEL_ADI[a.modelKodu] ?? a.modelKodu}` : ''}. Yalnız Claude modelleri.</p>
          </>)}
        </div>}
        {!dosyasiz && (
          <details>
            <summary className={`${ETIKET} min-h-9 flex items-center gap-1 cursor-pointer`}><ChevronRight className="w-3.5 h-3.5" /> Gece turu takvimi</summary>
            <p className={`text-[12px] ${YAZI}`}>{z.acik ? zamanOzeti(z) : 'Gece turunda yok'} · <button type="button" onClick={() => onSekme('zamanlayici')} className="underline cursor-pointer">Zamanlayıcıda değiştir</button></p>
          </details>
        )}
        {(() => {
          // İş akışındaki adımları (13 Kasım, Kemal: "ajanlar süreçlerini bilir")
          const adimlar = resmiAkis ? ajaninAdimlari(resmiAkis, a.ad) : [];
          return (
            <div>
              <div className={ETIKET}>İş akışındaki adımları{resmiAkis ? ` (${adimlar.length})` : ''}</div>
              {!resmiAkis ? <p className={`mt-1 text-[12px] ${IKINCIL}`}>Okunuyor…</p>
                : !adimlar.length ? <p className={`mt-1 text-[12px] ${IKINCIL}`}>Resmi akışta kutusu yok.</p>
                : (
                  <ul className="mt-1 space-y-1">
                    {adimlar.map(x => (
                      <li key={x.dugum.id}>
                        <button type="button" onClick={() => { setAkisOdagi({ cizim: 'resmi', dugum: x.dugum.id, n: Date.now() }); onSekme('isakisi'); }}
                          className={`text-left text-[12px] ${YAZI} hover:text-[#F26B6F] cursor-pointer`}>
                          <b>{x.asama ? `${x.asama} · ` : ''}{x.bolum}</b>
                          {x.once.length > 0 && <span className={IKINCIL}> · önce: {x.once.join(', ')}</span>}
                          {x.sonra.length > 0 && <span className={IKINCIL}> · sonra: {x.sonra.join(', ')}</span>}
                          <span className="text-[#F26B6F] font-semibold"> · çizimde gör →</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
            </div>
          );
        })()}
        <div>
          <div className={ETIKET}>Elindeki işler{k ? ` (${el.length})` : ''}</div>
          {el.length ? <KisaListe className="mt-1 space-y-1">{el.map(acikIs)}</KisaListe> : <p className={`mt-1 text-[12px] ${IKINCIL}`}>{k ? 'İş yok.' : 'İş listesi okunamadı.'}</p>}
        </div>
        <div>
          <div className={ETIKET}>Eski işleri ({eski.length})</div>
          {eski.length ? <KisaListe className="mt-1 space-y-1 max-h-60 overflow-y-auto">{eski.map(isSatiri)}</KisaListe> : <p className={`mt-1 text-[12px] ${IKINCIL}`}>Henüz biten iş yok.</p>}
        </div>
      </div>
    );
  };

  /** `dosyasiz`: Kems, Ajan Kolu, Antigravity; modeli ve gece turunda günü seçilmez */
  const kart = (a: AjanBilgisi, dosyasiz = false) => {
    const z = zaman(a.ad);
    const k = izle(a.ad);
    const acik = secili === a.ad;
    const model = dosyasiz ? a.model : (MODEL_ADI[modelKodu(a) || ''] ?? a.model);
    const durum = !k ? '—' : k.suan.length ? 'Şu an çalışıyor' : k.sirada.length ? `Sırada ${k.sirada.length} iş` : 'Boşta';
    return (
      <article key={a.ad} id={`ajan-${a.ad}`} className={`${KART} p-4 flex flex-col gap-2 min-w-0 scroll-mt-20 ${acik ? 'sm:col-span-2 xl:col-span-3' : ''}`}>
        <div>
          <div className="flex items-baseline gap-2">
            <h3 className={`flex-1 min-w-0 text-[15px] font-bold leading-snug ${YAZI}`}>{a.baslik}</h3>
            <span className={`shrink-0 text-[12px] font-semibold ${k?.suan.length ? 'text-[#C23B40] dark:text-[#F26B6F]' : k?.sirada.length ? YAZI : IKINCIL}`}>{durum}</span>
          </div>
          <p className={`text-[12px] ${IKINCIL}`}>{[a.hat, a.ekran, model && `model ${model}`].filter(Boolean).join(' · ')}</p>
        </div>
        <p className={`text-[12px] leading-snug ${dosyasiz ? '' : 'line-clamp-3'} ${IKINCIL}`}>{a.aciklama}</p>
        <dl className={`text-[12px] leading-snug grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 gap-y-1 ${IKINCIL}`}>
          {k?.suan.map(i => <React.Fragment key={i.anahtar}><dt>Şu an</dt><dd className={`font-semibold ${YAZI}`}>{i.kisa} <span className={`font-normal ${IKINCIL}`}>· {berisiYazisi(i.basladi!)}</span></dd></React.Fragment>)}
          {!!k?.sirada.length && <><dt>Sırada</dt><dd className={YAZI}><span className="line-clamp-2">{k.sirada[0].kisa}{k.sirada.length > 1 && <span className={IKINCIL}> · +{k.sirada.length - 1} iş</span>}</span></dd></>}
          {k?.sonBiten && <><dt>Son biten</dt><dd className={YAZI}><span className="line-clamp-2">{k.sonBiten.kisa}{k.sonBiten.zaman && <span className={IKINCIL}> · {saatYazisi(k.sonBiten.zaman)}</span>}</span></dd></>}
          {!dosyasiz && <><dt>Ne zaman</dt><dd className={YAZI}>{mesai ? 'İş gelince' : z.acik ? zamanOzeti(z) : 'İş verilince'}{!z.acik && <span className={IKINCIL}> · gece turunda yok</span>}</dd></>}
        </dl>
        <button type="button" onClick={() => setSecili(acik ? null : a.ad)} aria-expanded={acik}
          className={`self-start min-h-9 inline-flex items-center gap-1 text-[12px] font-semibold cursor-pointer ${YAZI} hover:text-[#F26B6F]`}>
          {acik ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />} {acik ? 'Kapat' : 'Ayrıntı'}
        </button>
        {acik && ayrinti(a, dosyasiz)}
      </article>
    );
  };

  const kaydetCubugu = degisti && (
    <div className={`${KART} p-3 flex flex-wrap items-center gap-2 border-[#F26B6F]`}>
      <span className={`flex-1 min-w-0 text-[12px] ${YAZI}`}>{[zamanDegisti && 'Zamanlayıcıda', modelDegisti && 'model seçiminde'].filter(Boolean).join(' ve ')} kaydedilmemiş değişiklik var.</span>
      <button type="button" onClick={() => { setTaslak(kayitli); setTurTaslak(turKayitli); setModelTaslak(modelKayitli); }} className={DUGME_BOS}>Vazgeç</button>
      <button type="button" disabled={kaydediliyor} onClick={() => void kaydet()} className={DUGME_LAC}><Save className="w-3.5 h-3.5" /> {kaydediliyor ? 'Kaydediliyor…' : 'Kaydet'}</button>
    </div>
  );

  const anahtarYok = (
    <section className={`${KART} p-4 space-y-2`}>
      <p className={`text-[12px] ${IKINCIL}`}>Bu tarayıcıda GitHub anahtarı yok; ajanlar ve zamanlayıcı okunamıyor. Anahtar "Ajans bağlantısı" bölümünde bir kez girilir.</p>
      <button type="button" onClick={() => onSekme('baglanti')} className={DUGME_BOS}>Ajans bağlantısı</button>
    </section>
  );

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      <SayfaBasi baslik="Ajanlar ve otomasyonlar" />
      <SayfaRayi baslik="Ajanlar ve otomasyonlar" bolumler={BOLUMLER} aktifId={sekme} onSec={id => onSekme(id as AjanlarSekmesi)} />

      {sekme !== 'baglanti' && anahtar && (
        <div className="flex items-center gap-3">
          <div className="flex-1 min-w-0">
            <h2 className={`text-[15px] font-bold leading-snug ${YAZI}`}>
              {isler === undefined ? (islerHatasi ? 'Çalışma düzeni okunamadı' : 'Okunuyor…') : mesai ? 'Mesai modu: ajanlar iş gelince çalışır' : 'Gece modu: ajanlar her gece sırasıyla çalışır'}
            </h2>
            {Array.isArray(ajanlar) && <p className={`text-[12px] ${IKINCIL}`}>Gece turu {saatKayitli}: {turKayitli.turAcik === false ? 'durduruldu' : 'açık'}</p>}
          </div>
          {sekme !== 'isakisi' && <button type="button" onClick={() => { ajansOnbelleginiTemizle(); setTur(t => t + 1); }} className={`${DUGME_BOS} shrink-0 min-h-11 lg:min-h-9`}><RefreshCw className="w-3.5 h-3.5" /> Yenile</button>}
        </div>
      )}

      {sekme !== 'baglanti' && sekme !== 'isakisi' && (anahtar ? (<>
        <div className={`flex flex-wrap items-center gap-2 text-[12px] ${IKINCIL}`}>
          <AlertTriangle className={`w-4 h-4 ${limitGoster ? 'text-[#F26B6F]' : 'text-[#CFC5B4]'}`} />
          <span>Limit uyarısı</span>
          <button type="button" onClick={limitDegistir} aria-pressed={limitGoster} className={cip(limitGoster)}>{limitGoster ? 'Açık' : 'Kapalı'}</button>
          {!isler?.limit && <span>· şu an uyarı yok</span>}
          {isler?.limit && !limitGoster && <span>· bir uyarı var, gizli</span>}
        </div>
        {isler?.limit && limitGoster && (
          <LimitUyarisiKutusu uyari={isler.limit.uyari} zaman={isler.limit.tarih ? neZaman(Date.parse(isler.limit.tarih)) : undefined} />
        )}
        {sekme === 'ajanlar' && <HakVeLimit anahtar={anahtar} limitUyarisi={isler?.limit?.uyari} tur={tur} />}
        {mesaj && <p className={`px-3 py-2 rounded-lg bg-[#F3EFE8] dark:bg-[#2F2F2F] text-[12px] ${YAZI}`}>{mesaj} <button type="button" onClick={() => setMesaj(null)} className="underline cursor-pointer">tamam</button></p>}
        {kaydetCubugu}
        {ajanlar === 'yukleniyor' && <p className={`${KART} p-4 text-[12px] ${IKINCIL}`}>Ajanlar okunuyor…</p>}
        {typeof ajanlar === 'object' && !Array.isArray(ajanlar) && <p className={`${KART} p-4 text-[12px] ${YAZI}`}>Okunamadı ({ajanlar.hata}).</p>}
      </>) : anahtarYok)}

      {sekme === 'ajanlar' && Array.isArray(ajanlar) && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[KEMS, ...DIS_KADRO].map(a => kart(a, true))}
          {ajanlar.map(a => kart(a))}
        </div>
      )}

      {sekme === 'zamanlayici' && Array.isArray(ajanlar) && (() => {
        const turGunu = siradakiTurGunu(saatTaslak);
        const turId = gunYaz(turGunu);
        const turAcik = turTaslak.turAcik !== false;
        const atlanacak = (turTaslak.atla || []).includes(turId);
        const ekstra = turTaslak.ekstra?.[turId] || [];
        const geceAjanlari = (g: Date) => {
          const id = gunYaz(g);
          if (!turAcik || (turTaslak.atla || []).includes(id)) return null;
          const ek = turTaslak.ekstra?.[id] || [];
          return ajanlar.filter(a => zaman(a.ad).tur !== 'kosul' && (bugunSirada(zaman(a.ad), g) || ek.includes(a.ad)));
        };
        const kosullular = ajanlar.filter(a => zaman(a.ad).acik && zaman(a.ad).tur === 'kosul');
        const buGece = geceAjanlari(turGunu);
        const turDegistir = (d: Partial<TurAyari>) => setTurTaslak(t => ({ ...t, ...d }));
        const ekstraDegistir = (ad: string) => turDegistir({ ekstra: { ...(turTaslak.ekstra || {}), [turId]: ekstra.includes(ad) ? ekstra.filter(x => x !== ad) : [...ekstra, ad] } });
        const yediGece = Array.from({ length: 7 }, (_, i) => { const g = new Date(turGunu); g.setDate(g.getDate() + i); return g; });
        return (
        <section className={`${KART} p-4`}>
          <div className={ETIKET}>Zamanlayıcı · İstanbul saati</div>
          <p className={`mt-1 text-[12px] ${IKINCIL}`}>Her gece tek tur çalışır; sırası gelen ajan bir küçük iş yapar, iş yoksa bir şey üretmez. Getirdikleri sabah tepsine ve Onay bekleyenler'e düşer. Değişiklik ertesi gece geçerli olur.</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Clock className="w-4 h-4 text-[#F26B6F]" />
            <span className={`text-[13px] font-semibold ${YAZI}`}>Gece turu</span>
            <button type="button" onClick={() => turDegistir({ turAcik: !turAcik })} aria-pressed={turAcik} className={cip(turAcik)}>{turAcik ? 'Açık' : 'Durduruldu'}</button>
            <input type="time" value={saatTaslak} onChange={e => turDegistir({ turSaati: e.target.value })} aria-label="Gece turu saati" className={GIRDI} />
            {turAcik && (
              <button type="button" onClick={() => turDegistir({ atla: atlanacak ? (turTaslak.atla || []).filter(g => g !== turId) : [...(turTaslak.atla || []), turId] })}
                aria-pressed={atlanacak} className={cip(atlanacak)}>{atlanacak ? 'Bu gece atlanıyor' : 'Bu geceyi atla'}</button>
            )}
            <span className={`text-[11px] ${IKINCIL}`}>Bu hafta {isoHafta() % 2 === 1 ? 'tek' : 'çift'}</span>
          </div>
          <div className={`mt-2 text-[12px] ${YAZI}`}>
            <b>Sıradaki tur ({turGunu.toLocaleDateString('tr-TR', { weekday: 'long' })} {saatTaslak}):</b>{' '}
            {!turAcik ? 'tur durduruldu' : atlanacak ? 'bu gece atlanıyor' : [...(buGece || []).map(a => a.baslik), ...kosullular.map(a => `${a.baslik} (iş varsa)`)].join(' · ') || 'kimse yok'}
          </div>
          {/* Sabit günler mesaide kapalı başlar (22 Aralık); ayar burada değişir */}
          <details key={mesai ? 'mesai' : 'gece'} open={!mesai} className="group mt-3">
            <summary className={`min-h-11 list-none flex items-center gap-2 text-[13px] font-semibold cursor-pointer ${YAZI}`}><ChevronRight className="w-4 h-4 transition-transform group-open:rotate-90" /> Gece turu takvimi</summary>
          {/* Haftalık takvim (12 Kasım, Kemal): önümüzdeki 7 gece */}
          <div className="rounded-xl border border-[#CFC5B4]/70 dark:border-[#3A3A3A] overflow-hidden">
            {yediGece.map(g => {
              const l = geceAjanlari(g);
              return (
                <div key={gunYaz(g)} className="flex gap-2 px-2.5 py-1.5 text-[12px] border-t first:border-t-0 border-[#CFC5B4]/50 dark:border-[#3A3A3A]">
                  <span className={`w-24 shrink-0 font-semibold ${YAZI}`}>{g.toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                  <span className={`min-w-0 ${l && l.length ? YAZI : IKINCIL}`}>{l === null ? 'atlanıyor' : l.length ? l.map(a => a.baslik).join(' · ') : '—'}</span>
                </div>
              );
            })}
            {kosullular.length > 0 && <div className={`px-2.5 py-1.5 text-[11px] border-t border-[#CFC5B4]/50 dark:border-[#3A3A3A] ${IKINCIL}`}>Her gece iş varsa: {kosullular.map(a => a.baslik).join(' · ')}</div>}
          </div>
          <ul className="mt-2">
            {ajanlar.map(a => {
              const z = zaman(a.ad);
              const kosul = KOSULLAR[a.ad];
              return (
                <li key={a.ad} className="border-t border-[#CFC5B4]/70 dark:border-[#3A3A3A] py-1.5 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Clock className={`w-4 h-4 shrink-0 ${z.acik ? 'text-[#F26B6F]' : 'text-[#CFC5B4]'}`} />
                    <span className={`flex-1 min-w-0 text-[13px] font-semibold ${YAZI}`}>{a.baslik} <span className={`font-normal text-[11px] ${IKINCIL}`}>· {zamanOzeti(z)}</span></span>
                    {turAcik && !atlanacak && !(buGece || []).some(x => x.ad === a.ad) && z.tur !== 'kosul' && (
                      <button type="button" onClick={() => ekstraDegistir(a.ad)} aria-pressed={ekstra.includes(a.ad)} className={cip(ekstra.includes(a.ad))}
                        title="Günü olmasa da bu geceki tura bir kerelik eklenir">{ekstra.includes(a.ad) ? 'Bu gece ✓' : 'Bu gece de'}</button>
                    )}
                    {ekstra.includes(a.ad) && <button type="button" onClick={() => ekstraDegistir(a.ad)} className={cip(true)}>Bu gece ✓</button>}
                    {z.acik && (
                      <button type="button" onClick={() => setDuzenlenen(d => (d === a.ad ? null : a.ad))} aria-expanded={duzenlenen === a.ad}
                        className={`min-h-9 px-2.5 rounded-full text-[11px] font-semibold border border-[#CFC5B4] dark:border-[#3A3A3A] cursor-pointer ${YAZI}`}>
                        {duzenlenen === a.ad ? 'Tamam' : 'Değiştir'}
                      </button>
                    )}
                    <button type="button" onClick={() => degistir(a.ad, { acik: !z.acik })} aria-pressed={z.acik} className={cip(z.acik)}>{z.acik ? 'Açık' : 'Kapalı'}</button>
                  </div>
                  {z.acik && duzenlenen === a.ad && (
                    <div className="flex flex-wrap items-center gap-1.5 pl-6">
                      {([['gunler', 'Günler'], ['ayda', 'Ayda bir'], ...(kosul ? [['kosul', 'İş olunca']] : []), ['tarih', 'Tek tarih']] as Array<[AjanZamani['tur'], string]>).map(([t, ad]) => (
                        <button key={t} type="button" aria-pressed={z.tur === t} onClick={() => degistir(a.ad, { tur: t })} className={cip(z.tur === t)}>{ad}</button>
                      ))}
                      {(z.tur === 'gunler' || z.tur === 'ayda') && <span className="basis-full h-0" />}
                      {(z.tur === 'gunler' || z.tur === 'ayda') && GUNLER.map(g => {
                        const on = (z.gunler || []).includes(g.kod);
                        return <button key={g.kod} type="button" aria-pressed={on} className={cip(on)}
                          onClick={() => degistir(a.ad, { gunler: z.tur === 'ayda' ? [g.kod] : (on ? (z.gunler || []).filter(x => x !== g.kod) : [...(z.gunler || []), g.kod] as GunKodu[]) })}>{g.ad}</button>;
                      })}
                      {z.tur === 'gunler' && <span className="basis-full h-0" />}
                      {z.tur === 'gunler' && ([['her', 'Her hafta'], ['tek', 'Tek haftalar'], ['cift', 'Çift haftalar']] as const).map(([h, ad]) => (
                        <button key={h} type="button" aria-pressed={(z.hafta || 'her') === h} onClick={() => degistir(a.ad, { hafta: h })} className={cip((z.hafta || 'her') === h)}>{ad}</button>
                      ))}
                      {z.tur === 'ayda' && <span className={`text-[11px] ${IKINCIL}`}>Ayın son seçili günü</span>}
                      {z.tur === 'kosul' && kosul && <span className={`text-[11px] ${IKINCIL}`}>Her gece bakar: {kosul}</span>}
                      {z.tur === 'tarih' && <input type="date" value={z.tarih || ''} onChange={e => degistir(a.ad, { tarih: e.target.value })} aria-label={`${a.baslik} tarihi`} className={GIRDI} />}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          </details>
        </section>
        );
      })()}

      {sekme === 'isakisi' && <IsAkisiSayfasi bildirimler={bildirimler} onGit={onGit} onAjan={ajanKartinaGit} odak={akisOdagi} />}

      {sekme === 'baglanti' && <AjansSayfasi items={items} onUpdateItem={onUpdateItem} onDeleteItem={onDeleteItem} onAddItem={onAddItem}
        onaySayisi={onaySayisi} onOnayaGit={onGit ? () => onGit('onay') : undefined} onBekleyen={() => onGit?.('sendenbeklenen')} onMaddeAc={onMaddeAc} />}
    </div>
  );
};

export default AjanlarVeOtomasyonlar;
