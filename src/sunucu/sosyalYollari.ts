import express from 'express';
import { OKUYUCULAR, type Getirici } from '../lib/sosyalCekici';
import {
  anahtarDurumu, hesabiDogrula, istanbulBugun, SOSYAL_ADI_DAN, SOSYAL_PLATFORMLAR, SOSYAL_PROFILLERI, sosyalProfilMi, VARSAYILAN_SOSYAL_PROFIL,
  type SosyalCevap, type SosyalPlatform, type SosyalProfil
} from '../lib/sosyalIstatistik';

/**
 * Instagram ve Threads istatistiğinin sunucu ucu, yalnız okuma (6 Aralık, Kemal; 25 Aralık'tan beri iki hesap).
 *
 *   GET /api/sosyal/:platform                      Kems Company (eski çağrı, aynen)
 *   GET /api/sosyal/:platform?profil=duzada-games  o profilin kendi hesabı
 *
 * Anahtar ortam değişkeninden okunur; tarayıcıya gitmez, loglanmaz. Kısa önbellek Meta'nın okuma sınırını korur
 * (başarılı cevap 10 dk, hatalı 1 dk) ve hesap başına ayrıdır. Hiçbir kayda yazılmaz.
 */

export const SOSYAL_ONBELLEK_MS = 10 * 60_000;
export const SOSYAL_HATA_ONBELLEK_MS = 60_000;

/** Hangi hesabın anahtarı hangi değişkende; burada olmayan çift 404 */
const DEGISKENLER: Record<SosyalProfil, Partial<Record<SosyalPlatform, { anahtar: string; tarih: string }>>> = {
  'kems-company': {
    instagram: { anahtar: 'INSTAGRAM_TOKEN', tarih: 'INSTAGRAM_TOKEN_TARIH' },
    threads: { anahtar: 'THREADS_TOKEN', tarih: 'THREADS_TOKEN_TARIH' }
  },
  'duzada-games': { instagram: { anahtar: 'INSTAGRAM_TOKEN_DUZADA', tarih: 'INSTAGRAM_TOKEN_DUZADA_TARIH' } }
};

export interface SosyalAyari {
  kapi: express.RequestHandler;
  ortam: () => Record<string, string | undefined>;
  getir?: Getirici;
  simdi?: () => number;
}

export function sosyalYollari(a: SosyalAyari): express.Router {
  const yol = express.Router();
  const simdi = a.simdi || Date.now;
  const onbellek = new Map<string, { zaman: number; cevap: SosyalCevap }>();
  const suren = new Map<string, Promise<SosyalCevap>>();

  yol.get('/:platform', a.kapi, async (req, res) => {
    const platform = req.params.platform as SosyalPlatform;
    if (!SOSYAL_PLATFORMLAR.includes(platform)) return void res.status(404).json({ error: 'Bilinmeyen platform.' });
    const profil = req.query.profil === undefined ? VARSAYILAN_SOSYAL_PROFIL : req.query.profil;
    if (!sosyalProfilMi(profil)) return void res.status(404).json({ error: 'Bilinmeyen profil.' });
    const d = DEGISKENLER[profil][platform];
    if (!d || !SOSYAL_PROFILLERI[profil][platform]) return void res.status(404).json({ error: 'Bu profilde bu platform yok.' });

    const ortam = a.ortam();
    const anahtar = ortam[d.anahtar];
    const tarih = ortam[d.tarih];
    // Kalan gün her istekte yeniden hesaplanır (önbellekten gelse de)
    const anahtarBilgisi = anahtarDurumu(tarih, istanbulBugun(new Date(simdi())));
    res.set('Cache-Control', 'no-store');
    if (!anahtar?.trim()) return void res.json({ bagli: false, gonderiler: [], anahtar: {} } satisfies SosyalCevap);

    const kimlik = `${profil}/${platform}`;
    const eski = onbellek.get(kimlik);
    if (eski && simdi() - eski.zaman < (eski.cevap.hata || eski.cevap.yanlisHesap ? SOSYAL_HATA_ONBELLEK_MS : SOSYAL_ONBELLEK_MS)) {
      return void res.json({ ...eski.cevap, anahtar: anahtarBilgisi });
    }
    try {
      let is = suren.get(kimlik);
      if (!is) {
        is = OKUYUCULAR[platform]({ anahtar, tarih, getir: a.getir, hesapAdi: SOSYAL_PROFILLERI[profil][platform] })
          .then(c => hesabiDogrula(profil, platform, c))
          .finally(() => suren.delete(kimlik));
        suren.set(kimlik, is);
      }
      const cevap = await is;
      onbellek.set(kimlik, { zaman: simdi(), cevap });
      res.json({ ...cevap, anahtar: anahtarBilgisi });
    } catch {
      // Hata yazısı loga ve ekrana alınmaz (içinde anahtarlı adres olabilir)
      console.warn(`Sosyal istatistik okunamadı: ${kimlik}`);
      res.json({ bagli: true, gonderiler: [], anahtar: anahtarBilgisi, hata: `${SOSYAL_ADI_DAN[platform]} okunamadı` } satisfies SosyalCevap);
    }
  });
  return yol;
}
