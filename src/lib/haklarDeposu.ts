import { base64Coz, GithubHatasi } from './oyunAyarlari';
import { ajansDosyasiOku, type OkumaSecenegi } from './ajansOkuma';
import { ajansaDosyaYaz } from './tepsiAjansa';
import { haklariCoz, type AracHakki } from './aracHaklari';
import { ARACLAR, hakkiYaz, type HakGirdisi } from './haklar';

/** `kkm/haklar.json` (ajansın gizli deposu): açılışta yalnız okunur, yazma yalnız "Kaydet"e basınca. KKM kayıtlarına dokunmaz. */
export const HAKLAR_YOLU = 'kkm/haklar.json';

/** Dosya yoksa boş (ekranda "veri yok"); başka hatada hata */
export async function haklariOku(anahtar: string, secenek?: OkumaSecenegi): Promise<AracHakki[]> {
  try {
    const d = await ajansDosyasiOku(anahtar, HAKLAR_YOLU, secenek);
    return haklariCoz(JSON.parse(base64Coz(d.content || '')));
  } catch (e) {
    if (e instanceof GithubHatasi && e.durum === 404) return [];
    throw e;
  }
}

/** Yazarken dosya değiştiyse güncel hâlinin üstüne yalnız bu aracın satırı yazılır (`ajansaDosyaYaz`); yazılan hâli döner */
export async function hakKaydet(anahtar: string, id: string, g: HakGirdisi): Promise<AracHakki[]> {
  let son = '';
  await ajansaDosyaYaz(anahtar, HAKLAR_YOLU, ham => (son = hakkiYaz(ham, id, g)), `KKM: ${ARACLAR.find(a => a.id === id)?.ad || id} hakkı (${g.kaynak})`, 'araç hakkı');
  return haklariCoz(JSON.parse(son));
}
