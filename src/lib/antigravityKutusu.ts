import { ajansDalinaYaz } from './tepsiAjansa';

/**
 * Antigravity'ye gönder (9 Aralık, Kemal: araçlar arası entegrasyon).
 *
 * Antigravity görsel üretir (pul, afiş, günün görseli). İşini ajansın deposunda
 * `antigravity-kutu` dalındaki `kutu/YYYY-AA-GG.md`'den alır (tarih İstanbul saatiyle);
 * günde dört kez (01:00, 11:00, 16:00, 21:00) çalışır ve dosyadaki her `## ` bölümünü
 * ayrı iş sayar, bitmemiş olanları yapar (ajansta `antigravity/TALIMAT.md`).
 *
 * KKM yalnız Kemal "Gönder"e basınca o dosyanın SONUNA bir bölüm ekler; var olan
 * içeriğe dokunmaz. KKM kayıtlarına hiçbir şey yazılmaz.
 *
 * Gece yarısı: 21:00'den sonra gönderilen işi sıradaki çalışma (01:00) ertesi günün
 * dosyasından okur; bu yüzden iş o çalışmanın gününün dosyasına yazılır.
 */
export const KUTU_DALI = 'antigravity-kutu';

/** Antigravity'nin zamanlı çalışmaları (İstanbul saati) */
export const CALISMA_SAATLERI = [1, 11, 16, 21] as const;

export type AntigravityTuru = 'pul' | 'afis' | 'gunun-gorseli' | 'diger';
export const TUR_ADLARI: Record<AntigravityTuru, string> = {
  pul: 'Pul', afis: 'Afiş', 'gunun-gorseli': 'Günün görseli', diger: 'Diğer'
};

/** Seçilebilen oyunlar (adlar Kemal'in koyduğu adlar) */
export const ANTIGRAVITY_OYUNLARI = ['DK Lite', 'Düzada Minigolf Club', 'Düzada Cards Club', 'Dondurmacı Kızlar', 'The Imperial Kemskoy'];

/** İstanbul'da tarih ("2026-12-09"), saat ("14:05") ve dakika (gün başından) */
export function istanbulAni(simdi: Date): { tarih: string; saat: string; dakika: number } {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(simdi).map(x => [x.type, x.value]));
  const sa = Number(p.hour) % 24;
  return { tarih: `${p.year}-${p.month}-${p.day}`, saat: `${String(sa).padStart(2, '0')}:${p.minute}`, dakika: sa * 60 + Number(p.minute) };
}

/** "2026-12-09" → "2026-12-10" (takvim günü; saat dilimi yok) */
export function sonrakiGun(tarih: string): string {
  const [y, a, g] = tarih.split('-').map(Number);
  const d = new Date(Date.UTC(y, a - 1, g + 1));
  return d.toISOString().slice(0, 10);
}

/**
 * İşi alacak çalışma: saati ("16:00"), hangi günün kutusunu okuyacağı ve yarın mı.
 * Tam çalışma dakikasında gönderilen iş o çalışmaya yetişmeyebilir; bir sonrakine sayılır.
 */
export function siradakiCalisma(simdi: Date): { saat: string; tarih: string; yarin: boolean } {
  const a = istanbulAni(simdi);
  const s = CALISMA_SAATLERI.find(h => h * 60 > a.dakika);
  if (s !== undefined) return { saat: `${String(s).padStart(2, '0')}:00`, tarih: a.tarih, yarin: false };
  return { saat: `${String(CALISMA_SAATLERI[0]).padStart(2, '0')}:00`, tarih: sonrakiGun(a.tarih), yarin: true };
}

export const kutuYolu = (tarih: string) => `kutu/${tarih}.md`;

export interface AntigravityIsi {
  baslik: string;
  metin: string;
  tur: AntigravityTuru;
  oyun?: string;
}

/** Tek satır: satır sonları boşluk olur, baştaki # işaretleri düşer */
const tekSatir = (s: string) => s.replace(/\s+/g, ' ').replace(/^#+\s*/, '').trim();

/** Metindeki "# " / "## " satırları yeni iş sanılmasın diye alt başlık olur */
const metniKoru = (s: string) => s.trim().replace(/^#{1,2}(?=\s)/gm, '###');

/** Eklenecek bölüm (saf iş). `saat`: gönderildiği İstanbul saati "SS:DD" */
export function bolumMetni(is: AntigravityIsi, saat: string, gonderildi: string): string {
  const satirlar = [
    `## KEMAL'İN İŞİ (KKM, ${saat}): ${tekSatir(is.baslik)}`,
    '',
    `- Tür: ${TUR_ADLARI[is.tur]}`,
    ...(is.oyun ? [`- Oyun: ${tekSatir(is.oyun)}`] : []),
    `- Gönderen: Kemal, KKM "Antigravity'ye gönder" (${gonderildi})`,
    '',
    ...(is.metin.trim() ? [metniKoru(is.metin), ''] : []),
    'Kurallar: `antigravity/TALIMAT.md`; pul işiyse `kalip/BENIOKU.md`.',
  ];
  return satirlar.join('\n');
}

/**
 * Dosyanın yeni hâli (saf iş): var olan içerik aynen kalır, bölüm sona eklenir.
 * Dosya yoksa başlıklı yeni dosya açılır. Aynı başlık dosyada zaten varsa
 * (Antigravity işi başlıktan tanır) başlığın sonuna " (2)", " (3)" … eklenir.
 */
export function kutuyaEkle(ham: string | null, tarih: string, bolum: string): string {
  const bas = ham === null ? `# ${tarih} · Kemal'in işleri (KKM)\n\nYazan: KKM, Kemal'in "Antigravity'ye gönder" düğmesi.\n` : ham;
  const [ilk, ...geri] = bolum.split('\n');
  const basliklar = new Set(bas.split('\n').map(s => s.trimEnd()));
  let baslik = ilk;
  for (let n = 2; basliklar.has(baslik); n++) baslik = `${ilk} (${n})`;
  const govde = bas.replace(/\s*$/, '');
  return `${govde}\n\n${[baslik, ...geri].join('\n')}\n`;
}

/** Kutuya yazar; dosyanın GitHub adresini ve işi alacak çalışmayı döner */
export async function antigravityyeGonder(anahtar: string, is: AntigravityIsi, simdi = new Date()) {
  if (!tekSatir(is.baslik)) throw new Error('başlık boş');
  const an = istanbulAni(simdi);
  const calisma = siradakiCalisma(simdi);
  const [y, a, g] = an.tarih.split('-');
  const bolum = bolumMetni(is, an.saat, `${g}.${a}.${y} ${an.saat}`);
  const yol = kutuYolu(calisma.tarih);
  const adres = await ajansDalinaYaz(anahtar, KUTU_DALI, yol, ham => kutuyaEkle(ham, calisma.tarih, bolum),
    `KKM: Kemal'in işi Antigravity'ye (${tekSatir(is.baslik).slice(0, 60)})`, 'iş');
  return { adres, yol, calisma };
}
