import { base64Coz, GithubHatasi } from './oyunAyarlari';
import { ajansDosyasiOku, type OkumaSecenegi } from './ajansOkuma';
import { ajansaDosyaYaz } from './tepsiAjansa';
import { dosyaCoz, olcumEkle, type Olcum, type SayiDosyasi } from './profilSayilari';

/**
 * Profil sayılarının dosyası: ajansın gizli deposunda `kkm/profil-sayilari.json`
 * (`kkm/icerik.json` ile aynı yol). Sayfa açılınca yalnız okunur; yazma yalnız
 * Kemal "Kaydet"e basınca. KKM kayıtlarına hiçbir şey yazılmaz.
 */

export const PROFIL_SAYILARI_YOLU = 'kkm/profil-sayilari.json';

/** Dosya yoksa boş (ekranda "veri yok"); başka hatada hata, yazma yapılmasın diye */
export async function profilSayilariOku(anahtar: string, secenek?: OkumaSecenegi): Promise<SayiDosyasi> {
  try {
    const d = await ajansDosyasiOku(anahtar, PROFIL_SAYILARI_YOLU, secenek);
    return dosyaCoz(JSON.parse(base64Coz(d.content || '')));
  } catch (e) {
    if (e instanceof GithubHatasi && e.durum === 404) return { profiller: {} };
    throw e;
  }
}

/** Güncel dosyayı okur, ölçümü ekler, yazar */
export async function olcumKaydet(anahtar: string, profilId: string, kanal: string, o: Olcum, mesaj: string): Promise<SayiDosyasi> {
  const yeni = olcumEkle(await profilSayilariOku(anahtar, { taze: true }), profilId, kanal, o);
  const dosya = {
    _aciklama: 'Profil kanallarının takipçi ve erişim sayıları (KKM → İçerik → Profiller). Sayıları Kemal KKM\'den elle girer; ajans uydurma sayı yazmaz. Her kanalda ölçüm geçmişi tutulur: { tarih: YYYY-AA-GG, takipci?, erisim? }.',
    guncellendi: new Date().toISOString(),
    profiller: yeni.profiller,
  };
  await ajansaDosyaYaz(anahtar, PROFIL_SAYILARI_YOLU, `${JSON.stringify(dosya, null, 2)}\n`, mesaj, 'profil sayıları');
  return { ...yeni, guncellendi: dosya.guncellendi };
}
