import express from "express";
import path from "path";
import dotenv from "dotenv";
import { anahtarDurumu, istanbulBugun, SOSYAL_ADI_DAN, SOSYAL_PLATFORMLAR, type SosyalCevap, type SosyalPlatform } from "./src/lib/sosyalIstatistik";
import { OKUYUCULAR } from "./src/lib/sosyalCekici";
import { youtubeOku, type YoutubeCevabi } from "./src/lib/youtubeSayilari";
import { googleAnahtarlari, sahipKapisi } from "./src/sunucu/kimlik";
import { firestoreKasasi, hizmetHesabi } from "./src/sunucu/kasa";
import { yayinYollari } from "./src/sunucu/yayinYollari";
import firebaseAyari from "./firebase-applet-config.json";

dotenv.config();

const app = express();
// Cloud Run portu PORT ile verir; yoksa 3000 (12 Kasım)
const PORT = Number(process.env.PORT) || 3000;

/**
 * Google girişini KKM'nin kendi adresinden yapmak için aktarma (21 Aralık; Firebase'in
 * "kendi alan adında giriş" yolu). /__/auth/* istekleri olduğu gibi
 * Firebase'in giriş sayfasına (<proje>.firebaseapp.com) gider. Uygulama bunu ancak
 * `src/lib/firebase.ts` → KENDI_ALAN_GIRISI açılınca kullanır; kayıtlara dokunmaz.
 */
const FIREBASE_GIRIS_ADRESI = "https://mystical-transmitter-j4wsx.firebaseapp.com";
const AKTARILAN_BASLIKLAR = ["content-type", "cache-control", "location", "content-security-policy", "x-frame-options", "cross-origin-opener-policy"];
app.get(/^\/__\/auth\//, async (req, res) => {
  try {
    const cevap = await fetch(FIREBASE_GIRIS_ADRESI + req.originalUrl, {
      redirect: "manual",
      headers: { accept: String(req.headers.accept || "*/*"), "accept-language": String(req.headers["accept-language"] || "") },
    });
    res.status(cevap.status);
    for (const ad of AKTARILAN_BASLIKLAR) {
      const deger = cevap.headers.get(ad);
      if (deger) res.setHeader(ad, deger);
    }
    res.send(Buffer.from(await cevap.arrayBuffer()));
  } catch (hata) {
    console.error("Giriş aktarımı olmadı:", hata);
    res.status(502).send("Giriş sayfasına ulaşılamadı");
  }
});

/**
 * Sahip kapısı (24 Aralık): sosyal medya ve paylaşım uçları yalnız KKM sahibine açık. Sahip
 * `KKM_SAHIP_UID` ortam değişkeninde; girilmemişse kapı kapalıdır.
 */
const sahip = sahipKapisi({ proje: firebaseAyari.projectId, anahtar: googleAnahtarlari(), sahip: () => process.env.KKM_SAHIP_UID });

/** Paylaşım (24 Aralık): bağlantılar ve YouTube'a zamanlama; `src/sunucu/yayinYollari.ts` */
app.use("/api/yayin", yayinYollari({
  kapi: sahip,
  kasa: firestoreKasasi({ proje: firebaseAyari.projectId, veritabani: firebaseAyari.firestoreDatabaseId, belirtec: hizmetHesabi() }),
  // Google'daki geri dönüş adresi bununla birebir aynı olmalı; gelen istekteki adrese güvenilmez
  adres: (process.env.KKM_ADRESI || "https://kemskomutamerkezi.cloud.run").replace(/\/+$/, ""),
  oauth: () => ({ istemci: process.env.YOUTUBE_OAUTH_ISTEMCI, gizli: process.env.YOUTUBE_OAUTH_GIZLI }),
}));

// API Routes
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// Pinterest Public RSS Feed parser proxy
app.get("/api/pinterest", async (req, res) => {
  const username = req.query.username as string;
  if (!username) {
    return res.status(400).json({ error: "username parametresi gereklidir." });
  }

  try {
    // Sosyal medya (29 Eylül gece): pano verilirse yalnız o panonun akışı
    const pano = typeof req.query.pano === "string" ? req.query.pano.trim() : "";
    const url = pano
      ? `https://www.pinterest.com/${encodeURIComponent(username.trim())}/${encodeURIComponent(pano)}.rss`
      : `https://www.pinterest.com/${encodeURIComponent(username.trim())}/feed.rss`;
    console.log("Fetching Pinterest RSS:", url);
    const response = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
      }
    });

    if (!response.ok) {
      throw new Error(`Pinterest feedine ulasilamadi. (Durum: ${response.status})`);
    }

    const xmlText = await response.text();
    
    // Parse using simple robust regex matches
    const items: Array<{ title: string; link: string; image: string }> = [];
    const itemRegex = /<item>([\s\S]*?)<\/item>/g;
    let match;
    
    while ((match = itemRegex.exec(xmlText)) !== null) {
      const itemContent = match[1];
      
      const titleMatch = itemContent.match(/<title>([\s\S]*?)<\/title>/);
      const linkMatch = itemContent.match(/<link>([\s\S]*?)<\/link>/);
      const descMatch = itemContent.match(/<description>([\s\S]*?)<\/description>/);
      
      let title = titleMatch ? titleMatch[1].replace(/<!\[CDATA\[|\]\]>/g, "").trim() : "Pinterest Görseli";
      const link = linkMatch ? linkMatch[1].trim() : "";
      const desc = descMatch ? descMatch[1] : "";
      
      // Extract image src from description
      const imgSrcMatch = desc.match(/src="([^"]+)"/) || desc.match(/src='([^']+)'/);
      let image = imgSrcMatch ? imgSrcMatch[1] : "";
      
      // Convert Pinterest thumbnail or medium image to high-res if possible
      if (image && (image.includes("/236x/") || image.includes("/564x/"))) {
        image = image.replace("/236x/", "/originals/").replace("/564x/", "/originals/");
      }

      if (image) {
        items.push({ title, link, image });
      }
    }

    res.json({ success: true, items });
  } catch (error: any) {
    console.error("Pinterest Fetch Hatası:", error);
    res.status(500).json({ error: error.message || "Pinterest ilhamları çekilirken bir hata oluştu." });
  }
});

/**
 * Instagram ve Threads istatistiği, yalnız okuma (6 Aralık, Kemal). Anahtar
 * ortam değişkeninden okunur; tarayıcıya gitmez, loglanmaz. Kısa önbellek
 * Meta'nın okuma sınırını korur (başarılı cevap 10 dk, hatalı 1 dk). Hiçbir
 * kayda yazılmaz. Biçim ve hesap `src/lib/sosyalIstatistik.ts`.
 */
const SOSYAL_ONBELLEK_MS = 10 * 60_000;
const SOSYAL_HATA_ONBELLEK_MS = 60_000;
const sosyalOnbellek = new Map<SosyalPlatform, { zaman: number; cevap: SosyalCevap }>();
const sosyalSuren = new Map<SosyalPlatform, Promise<SosyalCevap>>();
const SOSYAL_DEGISKEN: Record<SosyalPlatform, { anahtar: string; tarih: string }> = {
  instagram: { anahtar: "INSTAGRAM_TOKEN", tarih: "INSTAGRAM_TOKEN_TARIH" },
  threads: { anahtar: "THREADS_TOKEN", tarih: "THREADS_TOKEN_TARIH" },
};

app.get("/api/sosyal/:platform", sahip, async (req, res) => {
  const platform = req.params.platform as SosyalPlatform;
  if (!SOSYAL_PLATFORMLAR.includes(platform)) return res.status(404).json({ error: "Bilinmeyen platform." });
  const d = SOSYAL_DEGISKEN[platform];
  const anahtar = process.env[d.anahtar];
  const tarih = process.env[d.tarih];
  // Kalan gün her istekte yeniden hesaplanır (önbellekten gelse de)
  const anahtarBilgisi = anahtarDurumu(tarih, istanbulBugun());
  res.set("Cache-Control", "no-store");
  if (!anahtar?.trim()) return res.json({ bagli: false, gonderiler: [], anahtar: {} } satisfies SosyalCevap);

  const eski = sosyalOnbellek.get(platform);
  if (eski && Date.now() - eski.zaman < (eski.cevap.hata ? SOSYAL_HATA_ONBELLEK_MS : SOSYAL_ONBELLEK_MS)) {
    return res.json({ ...eski.cevap, anahtar: anahtarBilgisi });
  }
  try {
    let is = sosyalSuren.get(platform);
    if (!is) {
      is = OKUYUCULAR[platform]({ anahtar, tarih }).finally(() => sosyalSuren.delete(platform));
      sosyalSuren.set(platform, is);
    }
    const cevap = await is;
    sosyalOnbellek.set(platform, { zaman: Date.now(), cevap });
    res.json({ ...cevap, anahtar: anahtarBilgisi });
  } catch {
    // Hata yazısı loga ve ekrana alınmaz (içinde anahtarlı adres olabilir)
    console.warn(`Sosyal istatistik okunamadı: ${platform}`);
    res.json({ bagli: true, gonderiler: [], anahtar: anahtarBilgisi, hata: `${SOSYAL_ADI_DAN[platform]} okunamadı` } satisfies SosyalCevap);
  }
});

/**
 * YouTube'un bugünkü sayıları (22 Aralık, Kemal). Anahtar `YOUTUBE_API_KEY`, kanallar `YOUTUBE_KANALLAR` ortam
 * değişkeninden; tarayıcıya gitmez, loglanmaz. Yalnız bu sürecin belleğinde 30 dk durur, hiçbir yere yazılmaz.
 */
const YOUTUBE_ONBELLEK_MS = 30 * 60_000;
let youtubeSon: { zaman: number; cevap: YoutubeCevabi } | null = null;
let youtubeSuren: Promise<YoutubeCevabi> | null = null;
app.get("/api/youtube", sahip, async (_req, res) => {
  res.set("Cache-Control", "no-store");
  const anahtar = process.env.YOUTUBE_API_KEY;
  if (!anahtar?.trim()) return res.json({ bagli: false, kanallar: [] } satisfies YoutubeCevabi);
  const omur = youtubeSon?.cevap.kanallar.some(k => k.hata) ? SOSYAL_HATA_ONBELLEK_MS : YOUTUBE_ONBELLEK_MS;
  if (youtubeSon && Date.now() - youtubeSon.zaman < omur) return res.json(youtubeSon.cevap);
  youtubeSuren ??= youtubeOku({ anahtar, kanallar: process.env.YOUTUBE_KANALLAR }).finally(() => { youtubeSuren = null; });
  const cevap = await youtubeSuren; // hata atmaz; hata kanalın yanında yazar
  youtubeSon = { zaman: Date.now(), cevap };
  res.json(cevap);
});

// Vite Middleware for Development / Static serving for Production
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    // Vite yalnız geliştirmede yüklenir; yayındaki sunucu ona ihtiyaç duymaz (2 Kasım, yayın boyutu)
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite development server middleware mounted.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*all", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

setupVite();
