import { useEffect, useSyncExternalStore } from 'react';
import { SunucuHatasi, sahipliIstek } from './sahipliIstek';
import { kayitIzleri, type DosyaBilgisi, type IzinDurumu, type YayinDurumu, type YayinIsi, type YoutubeIstegi } from './yayin';

/**
 * Paylaşımın ekran tarafı (24 Aralık): sunucudan okunan durum ve süren yüklemeler. Sayfadan bağımsız durur; gönderi
 * kartı kapansa da yükleme sürer (KKM sekmesi açık kaldıkça). Hiçbir KKM kaydına yazmaz.
 *
 * Video tarayıcıdan doğrudan YouTube'un verdiği adrese gider. Bitip bitmediği tarayıcının gördüğüne göre değil,
 * sunucunun YouTube'a sormasıyla belli olur (`/kontrol`).
 */
export interface Surec { yuzde?: number; hata?: string }
interface Depo {
  durum?: YayinDurumu;
  /** Durum okunamadıysa */
  sorun?: { kod: string; yazi: string };
  surecler: Record<string, Surec>;
}

let depo: Depo = { surecler: {} };
const dinleyiciler = new Set<() => void>();
const degistir = (d: Partial<Depo>) => { depo = { ...depo, ...d }; dinleyiciler.forEach(f => f()); };
const surec = (id: string, s: Surec | null) => {
  const { [id]: _eski, ...kalan } = depo.surecler;
  degistir({ surecler: s ? { ...kalan, [id]: s } : kalan });
};
const isiKoy = (is: YayinIsi) => { if (depo.durum) degistir({ durum: { ...depo.durum, isler: [...depo.durum.isler.filter(x => x.gonderiId !== is.gonderiId), is] } }); };

let sonOkuma = 0;
export async function yayinDurumunuOku(): Promise<void> {
  sonOkuma = Date.now();
  try { degistir({ durum: await sahipliIstek<YayinDurumu>('/api/yayin/durum'), sorun: undefined }); } catch (h) {
    degistir({ durum: undefined, sorun: { kod: h instanceof SunucuHatasi ? h.kod : 'bilinmiyor', yazi: h instanceof Error ? h.message : 'Okunamadı' } });
  }
}

export function useYayin(): Depo {
  useEffect(() => { if (Date.now() - sonOkuma > 60_000) void yayinDurumunuOku(); }, []);
  return useSyncExternalStore(f => { dinleyiciler.add(f); return () => { dinleyiciler.delete(f); }; }, () => depo);
}

// ---------------------------------------------------------------- yükleme

export const dosyaBilgisi = (f: File): DosyaBilgisi => ({ ad: f.name, boyut: f.size, degisim: f.lastModified });
export const ayniDosya = (a: DosyaBilgisi, b: DosyaBilgisi) => a.ad === b.ad && a.boyut === b.boyut && a.degisim === b.degisim;

/** Dosyayı (ya da kalanını) gönderir. Sonuca bakmaz: çoğu tarayıcı YouTube'un cevabını okuyamayabilir, sunucu sorar */
function gonder(adres: string, dosya: File, bas: number, ilerleme: (giden: number) => void): Promise<void> {
  return new Promise(bitti => {
    const x = new XMLHttpRequest();
    x.open('PUT', adres);
    x.setRequestHeader('content-type', dosya.type || 'application/octet-stream');
    if (bas) x.setRequestHeader('content-range', `bytes ${bas}-${dosya.size - 1}/${dosya.size}`);
    x.upload.onprogress = e => ilerleme(bas + e.loaded);
    x.onloadend = () => bitti();
    x.send(bas ? dosya.slice(bas) : dosya);
  });
}

type Kontrol = { is: YayinIsi; adres?: string; alinan?: number; saatGecti?: boolean };
/** Kopunca kaç kez kendiliğinden sürer; ilerleme oldukça sayaç başa döner */
const DENEME = 4;
const bekle = (ms: number) => new Promise(t => setTimeout(t, ms));

async function yukle(gonderiId: string, dosya: File, ilk: Kontrol, ara = 2000): Promise<void> {
  let k = ilk, kopus = 0;
  while (k.adres) {
    const bas = k.alinan || 0;
    surec(gonderiId, { yuzde: Math.floor(bas / dosya.size * 100) });
    await gonder(k.adres, dosya, bas, giden => surec(gonderiId, { yuzde: Math.min(99, Math.floor(giden / dosya.size * 100)) }));
    let yeni: Kontrol | null = null;
    // Cevap gecikebilir ya da ağ kopuk olabilir: sonuç YouTube'dan öğrenilene kadar birkaç kez sorulur
    for (let n = 0; !yeni; n++) {
      try { yeni = await sahipliIstek<Kontrol>('/api/yayin/youtube/kontrol', { gonderiId }); } catch (h) { if (n >= DENEME) throw h; await bekle(ara * 2 ** n); }
    }
    kopus = yeni.adres && (yeni.alinan || 0) <= bas ? kopus + 1 : 0;
    k = yeni;
    if (kopus >= DENEME) throw new Error('Yükleme yarım kaldı: video YouTube\'a gitmiyor. Bağlantına bakıp "Devam et"e bas.');
    if (k.adres) await bekle(ara * 2 ** kopus);
  }
  isiKoy(k.is);
  if (k.saatGecti) throw new Error('Yükleme bitmeden yayın saati geçti. Kartta yeni saat ver, sonra baştan yükle.');
}

const suruyorMu = (id: string) => { const s = depo.surecler[id]; return !!s && !s.hata; };
async function yurut(id: string, is: () => Promise<void>) {
  if (suruyorMu(id)) return;
  surec(id, { yuzde: 0 });
  const uyar = (e: BeforeUnloadEvent) => e.preventDefault();
  window.addEventListener('beforeunload', uyar);
  try { await is(); surec(id, null); } catch (h) {
    if (h instanceof SunucuHatasi && h.govde.is) isiKoy(h.govde.is as YayinIsi);
    surec(id, { hata: h instanceof Error ? h.message : 'Olmadı' });
  } finally { window.removeEventListener('beforeunload', uyar); }
}

/** Kemal özeti onaylayınca: kilit + yükleme adresi, sonra dosya */
export const youtubeaZamanla = (i: Omit<YoutubeIstegi, 'dosya'>, dosya: File) => yurut(i.gonderiId, async () => {
  const k = await sahipliIstek<Kontrol>('/api/yayin/youtube/yukle', { ...i, onay: true, dosya: { ...dosyaBilgisi(dosya), tur: dosya.type } });
  isiKoy(k.is);
  await yukle(i.gonderiId, dosya, k);
});

/** Yarım kalan yüklemeyi aynı dosyayla sürdürür; `dosya` yoksa yalnız durumuna bakar */
export const yuklemeyeDevam = (gonderiId: string, dosya?: File) => yurut(gonderiId, async () => {
  const k = await sahipliIstek<Kontrol>('/api/yayin/youtube/kontrol', { gonderiId });
  isiKoy(k.is);
  if (dosya || k.saatGecti) await yukle(gonderiId, dosya as File, k);
});

/** Kemal onaylayınca defter satırı kalkar, gönderi yeniden yüklenebilir. Video YouTube'da duruyorsa silinmez */
export const yuklemeyiSifirla = (is: YayinIsi) => yurut(is.gonderiId, async () => {
  await sahipliIstek('/api/yayin/youtube/sifirla', { gonderiId: is.gonderiId, durum: is.durum, onay: true });
  if (depo.durum) degistir({ durum: { ...depo.durum, isler: depo.durum.isler.filter(x => x.gonderiId !== is.gonderiId) } });
});

export const youtubeBagla = async () => { const c = await sahipliIstek<{ adres: string }>('/api/yayin/youtube/baglan', {}); location.assign(c.adres); };
/** Kanalların izni Google'da hâlâ geçiyor mu; yalnız okur. Sorulamadıysa null */
export async function izinlereBak(): Promise<Record<string, IzinDurumu> | null> {
  try { return (await sahipliIstek<{ izinler: Record<string, IzinDurumu> }>('/api/yayin/youtube/izin')).izinler; } catch { return null; }
}
/** 30 günü geçmiş gönderim kayıtlarını siler; `gorulen` Kemal'in onay ekranında gördükleri */
export async function eskileriSil(gorulen: YayinIsi[]): Promise<number> {
  try { return (await sahipliIstek<{ silinen: number }>('/api/yayin/youtube/eskileri-sil', { onay: true, kayitlar: kayitIzleri(gorulen) })).silinen; } finally { await yayinDurumunuOku(); }
}
/** Bağlantıyı ve o kanalın gönderim kayıtlarını siler; `gorulen` Kemal'in onay ekranında gördüğü kayıtlar */
export async function youtubeKes(kanalId: string, gorulen: YayinIsi[]): Promise<{ googledaKalkti: boolean; silinen: number }> {
  // Olmasa da yeniden okunur: ekran sunucudaki son hâli göstersin
  try { return await sahipliIstek('/api/yayin/youtube/kes', { kanalId, onay: true, kayitlar: kayitIzleri(gorulen) }); } finally { await yayinDurumunuOku(); }
}
