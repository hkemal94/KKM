import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { BookOpen, Feather, Gamepad2, Globe2, Image as GorselSimgesi, ImageOff, Map as HaritaSimgesi, Maximize2, Minimize2, Mountain, Pencil, X } from 'lucide-react';
import type { Item } from '../../types';
import { ESLEME, kartGorseliSec, kartMaddesi, kisaGiris, kunyeSatirlari, mekaninOyunu, yerMaddesi } from '../../lib/yasayanHarita';
import { maddeGorseli } from '../../lib/maddeGorseli';
import { isaretle } from '../../lib/olcumler';
import { evdeOturanlar } from '../../lib/oturanGocu';
import { GorselImg } from '../GorselImg';
import { GOK } from './haritaStili';
import { geoOku, indirme, kiyiYapilariOku, kumIsaretle, rakim, tabanaUzaklik, yapilariOku, zeminOku, type Koleksiyon, type Nokta, type Yapi, type Zemin } from './tek/tekVeri';
import { ZeminKatmani } from './tek/zeminKatmani';
import { blokGeometrisi, YolKatmani } from './tek/yolKatmani';
import { YapiKatmani } from './tek/yapiKatmani';
import { SinirKatmani, type Etiket } from './tek/sinirKatmani';
import { yerBul, yerleriOku, type Yer } from './tek/yerler';
import { uzakModelleriOku } from './tek/uzakModeller';
import { LimanModelleri } from './tek/limanModelleri';
import { AgacKatmani, agaclariOku } from './tek/agacKatmani';
import { BahceKatmani } from './tek/bahceKatmani';
import { EgeKatmani, type CevreEtiketi } from './tek/egeKatmani';
import { TaslakKatmani } from './tek/duzenle/taslakKatmani';
import { birlestir, GIZLI_HUCRE, verininKucukleri, type Birlesik, type Kucuk } from './tek/duzenle/birlesik';
import { bosTaslak } from './tek/duzenle/taslak';
import type { Isaretci, SahneApi } from './tek/duzenle/sahneApi';
import type { TaslakDeposu } from './tek/duzenle/taslakDeposu';

// Düzenle modu (7. adım) yalnız açılınca iner
const DuzenleModu = lazy(() => import('./tek/duzenle/DuzenleModu'));

/**
 * Tek harita (6. adım, 21 Kasım; Kemal'in 20 Kasım kararları): eski 3B, yeni 3B
 * ve 2B "kur" haritalarının yerine gelecek tek harita. Kompakt adanın verisi
 * `public/harita/` altındaki statik dosyalardan iner (zemin, yollar, mahalleler,
 * yapılar); modeller yalnız KKM'nin kendi modelleri (`public/modeller/`).
 *
 * - Açılış 3B (eğik); "Tepeden" düğmesi üstten bakış (anlık mahalle haritası).
 * - Hafif mod (telefon): zemin daha kaba, modeller daha dar çevrede, gölge yok.
 *   Seçim bu tarayıcıda hatırlanır.
 * - Viki bağlı yapıya (ya da adına) dokununca kart: ad, kısa giriş, görsel, "Vikide aç".
 *   Ad dokunmayı engellemez: altında yapı varsa o yapı açılır (6b).
 * - 6b (22 Kasım): uzak yapılar modelin az üçgenli kopyasıyla, üst üste binen adlardan
 *   önemsizi gizli, kumsal ve kıyı kenarı yumuşak, iskele ve mendirek modelleriyle.
 *
 * - 7. adım (22 Kasım): "Düzenle" modu (Cities Skylines gibi; `tek/duzenle/`): bina koy, taşı,
 *   döndür, sil; yol çiz ve düzenle (yol kartı); hazır grup koy; kare boya; geri al / ileri al;
 *   Drive'a yedek; "Haritaya işle". Düzenle açıkken taslak haritanın üstünde çizilir.
 * - 8. adım (22 Kasım): Düzenle → Zemin (yükselt, alçalt, düzle, yumuşat, kıyıyı çek; kıyı korumalı).
 * - Bahçeler (23 Kasım, Kemal): evler arsalarıyla; duvar, avlu, bitki, yakında eşyalar (`tek/bahceKatmani.ts`).
 * - Oturanlar (23 Kasım, 11. adım): evinde oturan olan eve dokununca kart açılır; "Oturanlar" kişilerin
 *   maddesindeki ev bağından okunur (`lib/oturanGocu.ts`, Eksikler'deki tek seferlik taşımayla gelir).
 * - Yerler (14 Aralık, Kemal): zirveler, Kuzey Plajı, Merkez Meydanı ve mahalleler de kart açar; yollar açmaz
 *   (`tek/yerler.ts`). Dokunma: yerin adına; ya da zemine (meydanın içi, plajın kumsalı, zirvenin çevresi;
 *   mahalle yalnız mahalle adları görünürken, mahallenin içinde boş yere).
 *
 * - Ege'de (24 Kasım, Kemal: "Ege'deki konum geri gelsin"): uzaklaşınca eski haritanın çevresi görünür
 *   (komşu kıyılar, kumsal şeridi, sığlıklar, gerçek yer adları; `tek/egeKatmani.ts`). "Ege'de" düğmesi
 *   adayı anakara, Küçükkuyu, Bozcaada ve Edremit Körfezi ile birlikte gösterir.
 *
 * Görünüm kısmı yalnız okur: harita kaydına ve Kurucu taslağına hiçbir şey yazılmaz;
 * Kurucu kayıtları da okunmaz. Viki maddeleri yalnız kart için okunur. Düzenle modunun
 * taslağı ayrı bir belgede (`duzada/tekHaritaTaslak`), yalnız Kemal düzenledikçe yazılır.
 */

type Props = {
  className?: string;
  items?: Item[];
  onMaddeAc?: (id: string) => void;
  /** Düzenle modunun taslak deposu (deneme sayfası bellekte tutar; yoksa KKM kaydı) */
  taslakDeposu?: TaslakDeposu;
  /** Düzenle modu açık başlasın (deneme sayfası) */
  duzenleIlk?: boolean;
  /** Bu yapının kartı açık başlasın (deneme sayfası; vikiden "Haritada göster", 2 Aralık) */
  seciliIlk?: string;
};

type Olcum = { yuklemeMs: number; mb: number; ucgen: number; modelli: number; fps: number };

const HAFIF_ANAHTARI = 'kems_tek_harita_hafif';
const EGIM_3B = THREE.MathUtils.degToRad(52);
/** "Ege'de" görünümü daha dik bakar (eski 2B haritaya yakın) */
const EGIM_EGE = THREE.MathUtils.degToRad(32);
/** "Ege'de" görünümünün içine aldığı yer adları (ada ile birlikte) */
const EGE_CERCEVESI = ['Küçükkuyu Limanı', 'Bozcaada', 'Edremit Körfezi', 'Babakale'];
/** Komşu kıyıların adları bu uzaklıktan sonra, Düzada'nın adı daha uzakta (mahalle adlarının yerine) */
const CEVRE_ADI_UZAKLIGI = 9000;
/** Mahalle adları bu uzaklıktan sonra görünür; mahalleye dokunup kart açmak da bu uzaklıktan sonra */
const MAHALLE_ADI_UZAKLIGI = 1400;
const ADA_ADI_UZAKLIGI = 22000;

/** Telefon mu (dokunmatik ve dar ekran): hafif mod buna göre açılır */
const telefonMu = () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches && window.innerWidth < 900;

export const TekHarita: React.FC<Props> = ({ className, items, onMaddeAc, taslakDeposu, duzenleIlk, seciliIlk }) => {
  const kap = useRef<HTMLDivElement>(null);
  const etiketKabi = useRef<HTMLDivElement>(null);
  const cevreKabi = useRef<HTMLDivElement>(null);
  const [cevreEtiketleri, setCevreEtiketleri] = useState<CevreEtiketi[]>([]);
  const [hata, setHata] = useState('');
  const [hazir, setHazir] = useState(false);
  // Açılış hızı (Durum → Boyut ve hız): Harita'ya girişten haritanın çizilmesine
  useEffect(() => { if (hazir) isaretle('harita-hazir'); }, [hazir]);
  const [tepeden, setTepeden] = useState(false);
  const [hafif, setHafif] = useState<boolean>(() => {
    try { const v = localStorage.getItem(HAFIF_ANAHTARI); if (v === '1' || v === '0') return v === '1'; } catch { /* yok */ }
    return telefonMu();
  });
  const [tamEkran, setTamEkran] = useState(false);
  const [egeHazir, setEgeHazir] = useState(false);
  const [secili, setSecili] = useState<string | null>(seciliIlk ?? null);
  const [olcum, setOlcum] = useState<Olcum>({ yuklemeMs: 0, mb: 0, ucgen: 0, modelli: 0, fps: 0 });
  const [etiketler, setEtiketler] = useState<Etiket[]>([]);
  const [yapilar, setYapilar] = useState<Map<string, Yapi>>(new Map());
  // Yapı olmayan yerler (zirve, mahalle, plaj, meydan; 14 Aralık): anahtar "yer:…"
  const [yerler, setYerler] = useState<Map<string, Yer>>(new Map());
  // Düzenle modu (7. adım): sahne hazır olunca arayüz dolar
  const [duzenle, setDuzenle] = useState(!!duzenleIlk);
  const [api, setApi] = useState<SahneApi | null>(null);
  const duzenleRef = useRef(duzenle);
  duzenleRef.current = duzenle;

  // Sahneye dışarıdan erişim (düğmeler): kurulunca dolar
  const sahneRef = useRef<{ tepeden: (a: boolean) => void; hafif: (a: boolean) => void; adaya: () => void; egeye: () => void; yapiyaUc: (y: Yapi) => void; yereUc: (y: Yer) => void } | null>(null);
  // Telefonda kartın görseli dokununca açılır (21 Kasım, Kemal)
  const [gorselAcik, setGorselAcik] = useState(false);
  const [mahalleAdlari, setMahalleAdlari] = useState<Map<string, string>>(new Map());
  const hafifRef = useRef(hafif);

  const kart = useMemo(() => {
    // Yer kartı (14 Aralık): ad, görsel ve künye maddeden; mahalle satırı haritadan
    const yer = secili ? yerler.get(secili) : undefined;
    if (yer) {
      const madde = items ? yerMaddesi(yer, items) : undefined;
      const altSatir = [yer.mahalle ? mahalleAdlari.get(yer.mahalle) : '', madde?.type].filter(Boolean).join(' · ');
      const satirlar = madde ? kunyeSatirlari(madde) : [];
      const giris = madde && !satirlar.length ? kisaGiris(madde) : '';
      const oyun = madde ? mekaninOyunu(madde, items ?? []) : null;
      return { id: yer.anahtar, ad: madde?.title ?? yer.ad, madde, ikinci: [] as Item[], satirlar, giris, altSatir, oturanlar: [] as ReturnType<typeof evdeOturanlar>, oyun, ev: false };
    }
    const y = secili ? yapilar.get(secili) : undefined;
    if (!y) return null;
    const es = ESLEME[y.id];
    const maddeId = kartMaddesi(y.id, y.vikiId);
    const madde = maddeId ? items?.find(i => i.id === maddeId && !i.archived) : undefined;
    const ikinci = (es?.ikinci ?? []).map(id => items?.find(i => i.id === id)).filter((i): i is Item => !!i && i.id !== madde?.id);
    // Mahalle ve tür satırı (21 Kasım, Kemal): mahalle haritadan (kıyı yapısında eşlemeden), tür vikiden
    const altSatir = [mahalleAdlari.get(y.mahalle || es?.mahalle || ''), madde?.type].filter(Boolean).join(' · ');
    // Evde oturanlar (11. adım, 23 Kasım): kişinin maddesindeki ev bağından (lib/oturanGocu.ts)
    const oturanlar = evdeOturanlar(items, y.id);
    const ad = madde?.title ?? y.ad ?? es?.ad ?? (y.tur === 'ev' ? 'Ev' : '');
    // Künyeden 2–3 satır (5 Aralık, Kemal); künyesi yoksa maddenin kısa girişi
    const satirlar = madde ? kunyeSatirlari(madde) : [];
    const giris = madde && !satirlar.length ? kisaGiris(madde) : '';
    // Oyunu olan mekânda "Oyunu aç" (5 Aralık gece, Kemal); adres Oyunlar ekranının verisinden
    const oyun = madde ? mekaninOyunu(madde, items ?? []) : null;
    return { id: y.id, ad, madde, ikinci, satirlar, giris, altSatir, oturanlar, oyun, ev: !maddeId && !!y.oturanli };
  }, [secili, yapilar, yerler, items, mahalleAdlari]);
  // Kart açılınca kamera yapıya yumuşakça yaklaşır (21 Kasım, Kemal)
  useEffect(() => {
    setGorselAcik(false);
    const y = secili ? yapilar.get(secili) : undefined;
    if (y) sahneRef.current?.yapiyaUc(y);
    const yer = secili ? yerler.get(secili) : undefined;
    if (yer) sahneRef.current?.yereUc(yer);
  }, [secili, yapilar, yerler]);
  // Maddesi olmayan yapıda görsel eşleme tablosundan gelir (6 Aralık)
  const kartGorseli = useMemo(() => (kart
    ? kartGorseliSec(kart.id, kart.madde ? maddeGorseli(kart.madde, items ?? []) : undefined)
    : undefined), [kart, items]);

  useEffect(() => {
    const kab = kap.current;
    if (!kab) return;
    const basla = performance.now();
    const masaustu = window.matchMedia('(pointer: fine)').matches;
    const renderer = new THREE.WebGLRenderer({ antialias: masaustu, powerPreference: 'high-performance' });
    const pikselOrani = () => (hafifRef.current ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setPixelRatio(pikselOrani());
    renderer.setSize(kab.clientWidth, kab.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    kab.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';

    const sahne = new THREE.Scene();
    sahne.background = new THREE.Color(GOK.pus);
    const sis = new THREE.Fog(GOK.pus, 10000, 40000);
    sahne.fog = sis;
    const kamera = new THREE.PerspectiveCamera(45, kab.clientWidth / Math.max(1, kab.clientHeight), 2, 80000);
    const kontrol = new OrbitControls(kamera, renderer.domElement);
    kontrol.enableDamping = true;
    kontrol.dampingFactor = 0.08;
    kontrol.screenSpacePanning = false;
    kontrol.minDistance = 25;
    // Ege'de görünümü (24 Kasım): telefonda dikey ekranda Küçükkuyu da sığsın
    kontrol.maxDistance = 260000;
    kontrol.maxPolarAngle = THREE.MathUtils.degToRad(80);

    sahne.add(new THREE.HemisphereLight('#F4F1EA', '#8a7a5c', 1.15));
    const gunes = new THREE.DirectionalLight('#fff4e0', 2.4);
    const gunesYonu = new THREE.Vector3(-0.55, 1, 0.4).normalize();
    gunes.shadow.mapSize.set(2048, 2048);
    gunes.shadow.bias = -0.0004;
    gunes.shadow.normalBias = 0.6;
    sahne.add(gunes, gunes.target);

    // Deniz: saydam yüzey (sığ dip görünür) ve altında koyu düzlem. İkisi de kameranın altında duran, ortası sık
    // bölünmüş düzlem (`denizIzgarasi`); her karede kameranın altına taşınır
    const denizGeo = denizIzgarasi();
    const denizYuzu = new THREE.Mesh(denizGeo,
      new THREE.MeshLambertMaterial({ color: '#5C9DBE', transparent: true, opacity: 0.72, depthWrite: false }));
    denizYuzu.renderOrder = 10;
    const denizDibi = new THREE.Mesh(denizGeo, new THREE.MeshBasicMaterial({ color: '#3B7BA3' }));
    denizDibi.position.y = -30;
    sahne.add(denizDibi, denizYuzu);

    let kapandi = false;
    let agac: AgacKatmani | null = null;
    let zemin: ZeminKatmani | null = null, yol: YolKatmani | null = null, yapi: YapiKatmani | null = null, sinir: SinirKatmani | null = null;
    let liman: LimanModelleri | null = null;
    // Kıyı yapıları (iskele, mendirek; 5 Aralık): yalnız ESLEME'deki olanlar dokunulur, kartı açılır
    let kiyiYapilari: Yapi[] = [];
    // Yapı olmayan yerler (14 Aralık) ve plajla meydanın adları
    let yerListesi: Yer[] = [];
    let yerEtiketleri: Etiket[] = [];
    const kiyiSecim = new THREE.Group();
    let bahce: BahceKatmani | null = null;
    let ege: EgeKatmani | null = null;
    let cevreListesi: CevreEtiketi[] = [];
    let elle: TaslakKatmani | null = null;
    let uzakVeri: Awaited<ReturnType<typeof uzakModelleriOku>> = null;
    let temel: { yapilar: Yapi[]; yollar: Koleksiyon; yapiVerisi: Koleksiyon; sinirlar: Koleksiyon; kucukler: Kucuk[] } | null = null;
    let gizliAgac: Birlesik['gizli'] | null = null;
    let etiketListesi: Etiket[] = [];
    let zv: Zemin | null = null;
    const sinirAlt = new THREE.Vector3(), sinirUst = new THREE.Vector3();
    let bekleme: ReturnType<typeof setTimeout> | undefined;
    const durdur = new AbortController();

    const derinlikAyari = () => {
      const u = kamera.position.distanceTo(kontrol.target);
      kamera.near = THREE.MathUtils.clamp(u / 400, 1, 40);
      kamera.far = u * 3 + 40000;
      kamera.updateProjectionMatrix();
      // Uzaklaştıkça (Ege'de) sis yaklaşır: çevre verisinin kenarı ufukta görünmesin
      const f = THREE.MathUtils.clamp((u - 20000) / 40000, 0, 1);
      sis.near = u * (1.6 - 0.5 * f);
      sis.far = sis.near + Math.max(9000, u * (3 - 1.6 * f));
    };
    const golgeAcik = () => !hafifRef.current && kamera.position.distanceTo(kontrol.target) < 2600;
    const golgeAyari = () => {
      const u = kamera.position.distanceTo(kontrol.target);
      const acik = golgeAcik();
      gunes.castShadow = acik;
      const s = THREE.MathUtils.clamp(u * 0.7, 120, 900);
      const c = gunes.shadow.camera;
      c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = 10; c.far = 4000;
      c.updateProjectionMatrix();
      gunes.target.position.copy(kontrol.target);
      gunes.position.copy(kontrol.target).addScaledVector(gunesYonu, 1800);
    };
    const guncelle = () => {
      if (kapandi || !zemin || !yapi) return;
      const u = kamera.position.distanceTo(kontrol.target);
      zemin.guncelle(kamera.position, hafifRef.current, golgeAcik());
      // Toplam üçgen tavanı (`tek/ucgenSiniri.ts`): önce liman ve bahçeler, sonra yapı modelleri öbür katlardan
      // kalanı, en son ağaçlar kalanı kullanır (hafif modda sahne ~400 bin)
      liman?.guncelle(kontrol.target, u, hafifRef.current, golgeAcik());
      bahce?.guncelle(kontrol.target, u, hafifRef.current, golgeAcik());
      yapi.guncelle(kontrol.target, u, hafifRef.current, golgeAcik());
      agac?.guncelle(kontrol.target, u, hafifRef.current, golgeAcik(), digerUcgen() + yapi.tavanUcgen);
    };
    // Yapı ve ağaç dışındaki katların üçgeni (yapı katı model inince de yeniden okur)
    const digerUcgen = () => (zemin?.ucgen ?? 0) + (yol?.ucgen ?? 0) + (bahce?.ucgen ?? 0) + (liman?.ucgen ?? 0);
    const kayma = new THREE.Vector3();
    const genisAlt = new THREE.Vector3(), genisUst = new THREE.Vector3();
    const egeAlt = new THREE.Vector3(), egeUst = new THREE.Vector3();
    kontrol.addEventListener('change', () => {
      if (zv) {
        // Uzaklaştıkça kamera adanın dışına da kayabilir (Ege'de görünümü); komşu kıyıların ötesine geçmez
        const pay = Math.max(0, kamera.position.distanceTo(kontrol.target) - 12000) * 1.2;
        genisAlt.set(sinirAlt.x - pay, sinirAlt.y, sinirAlt.z - pay);
        genisUst.set(sinirUst.x + pay, sinirUst.y, sinirUst.z + pay);
        if (ege) { genisAlt.max(egeAlt); genisUst.min(egeUst); genisAlt.min(sinirAlt); genisUst.max(sinirUst); }
        kayma.copy(kontrol.target).clamp(genisAlt, genisUst).sub(kontrol.target);
        // Hedef zeminde dursun (tepede yakınlaşınca kamera yamaca girmesin)
        kayma.y = Math.max(0, rakim(zv, kontrol.target.x, kontrol.target.z)) - kontrol.target.y;
        if (kayma.lengthSq() > 0.25) { kontrol.target.add(kayma); kamera.position.add(kayma); }
        const alt = Math.max(0, rakim(zv, kamera.position.x, kamera.position.z)) + 6;
        if (kamera.position.y < alt) kamera.position.y = alt;
      }
      derinlikAyari();
      golgeAyari();
      ege?.guncelle(kamera.position.distanceTo(kontrol.target));
      if (bekleme) clearTimeout(bekleme);
      bekleme = setTimeout(guncelle, 120);
    });

    // Kamera: hedef, uzaklık, eğim (dikeyden), yön (kuzeyden saat yönü)
    const bak = (x: number, z: number, u: number, egim = EGIM_3B, aci = 0) => {
      const y = zv ? Math.max(0, rakim(zv, x, z)) : 0;
      kontrol.target.set(x, y, z);
      kamera.position.set(x + u * Math.sin(egim) * Math.sin(aci), y + u * Math.cos(egim), z + u * Math.sin(egim) * Math.cos(aci));
      kontrol.update();
      derinlikAyari();
      golgeAyari();
      guncelle();
    };
    let adaMerkezi = new THREE.Vector3(), adaUzakligi = 12000;
    const adaya = () => bak(adaMerkezi.x, adaMerkezi.z, adaUzakligi, tepedenMi ? 0.0001 : EGIM_3B);
    // Ege'de: ada ve çevresindeki yer adları (Küçükkuyu, Bozcaada, Edremit Körfezi, Babakale) birlikte
    // ekrana sığar; kamera oraya yumuşakça uçar. Bakış kuzeye döner, eğim daha dik.
    const egeye = () => {
      if (!ege) return;
      const xs = [sinirAlt.x, sinirUst.x], zs = [sinirAlt.z, sinirUst.z];
      for (const e of cevreListesi) if (EGE_CERCEVESI.includes(e.ad)) { xs.push(e.x); zs.push(e.z); }
      const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
      const egim = tepedenMi ? 0.0001 : EGIM_EGE;
      const dy = THREE.MathUtils.degToRad(kamera.fov / 2), dx = Math.atan(Math.tan(dy) * kamera.aspect);
      // Kenarda yazılara pay: genişlikte %45 (Küçükkuyu Limanı'nın yazısı sağa uzanır), derinlikte %35
      const u = Math.min(kontrol.maxDistance, Math.max(((z1 - z0) * 1.35 / 2) / Math.tan(dy) * Math.cos(egim * 0.6), ((x1 - x0) * 1.45 / 2) / Math.tan(dx)));
      const t1 = new THREE.Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2);
      const p1 = t1.clone().add(new THREE.Vector3(0, u * Math.cos(egim), u * Math.sin(egim)));
      ucus = { bas: performance.now(), t0: kontrol.target.clone(), t1, p0: kamera.position.clone(), p1, sure: 1600 };
    };

    // Tepeden bakış: eğim kilitlenir, tek parmak kaydırır
    let tepedenMi = false;
    let gecis: { bas: number; e0: number; e1: number } | null = null;
    // Yapıya uçuş: hedef ve kamera birlikte kayar, bakış yönü korunur
    let ucus: { bas: number; t0: THREE.Vector3; t1: THREE.Vector3; p0: THREE.Vector3; p1: THREE.Vector3; sure?: number } | null = null;
    const yapiyaUc = (y: Yapi) => {
      const t1 = new THREE.Vector3(y.merkez[0], Math.max(0, y.kot), y.merkez[1]);
      const fark = kamera.position.clone().sub(kontrol.target);
      const u = THREE.MathUtils.clamp(fark.length(), 160, Math.max(160, Math.min(fark.length(), 320)));
      ucus = { bas: performance.now(), t0: kontrol.target.clone(), t1, p0: kamera.position.clone(), p1: t1.clone().add(fark.setLength(u)) };
    };
    // Yere uçuş (14 Aralık): mahalle uzaktan (adı görünür kalsın), zirve orta, plaj ve meydan yakından
    const YER_UZAKLIGI: Record<Yer['tur'], [number, number]> = { mahalle: [2400, 6000], zirve: [700, 1800], plaj: [220, 600], meydan: [160, 420] };
    const yereUc = (y: Yer) => {
      const t1 = new THREE.Vector3(y.merkez[0], y.kot, y.merkez[1]);
      const fark = kamera.position.clone().sub(kontrol.target);
      const [a, b] = YER_UZAKLIGI[y.tur];
      ucus = { bas: performance.now(), t0: kontrol.target.clone(), t1, p0: kamera.position.clone(), p1: t1.clone().add(fark.setLength(THREE.MathUtils.clamp(fark.length(), a, b))) };
    };
    const tepedenAyarla = (acik: boolean) => {
      tepedenMi = acik;
      const sph = new THREE.Spherical().setFromVector3(kamera.position.clone().sub(kontrol.target));
      kontrol.minPolarAngle = 0; kontrol.maxPolarAngle = THREE.MathUtils.degToRad(80);
      gecis = { bas: performance.now(), e0: sph.phi, e1: acik ? 0.0001 : EGIM_3B };
      kontrol.enableRotate = !acik;
      kontrol.mouseButtons.LEFT = acik ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
      kontrol.touches.ONE = acik ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
      kontrol.screenSpacePanning = acik;
    };

    // Dokunma: viki bağlı yapının görünmez kutusu; yapı yoksa üstündeki ad (6b: ad
    // yapıya dokunmayı engellemez, adlar dokunmayı geçirir)
    const etiketKutulari: Array<{ x0: number; y0: number; x1: number; y1: number; yapi: string }> = [];
    const isin = new THREE.Raycaster();
    const ekran = new THREE.Vector2();
    let basis: { x: number; y: number; t: number; id: number } | null = null;
    // Düzenle modu dokunmayı aldıysa (sürükleme, boyama): kamera o sürede dönmez
    let yakalayan: Isaretci | null = null;
    const isaretci = () => (duzenleRef.current ? apiNesnesi.isaretci : null);
    const basildi = (e: PointerEvent) => {
      ucus = null;
      basis = e.isPrimary ? { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId } : null;
      const is_ = isaretci();
      if (is_?.basildi && e.isPrimary && e.button === 0 && is_.basildi(e, zemineIsin(e.clientX, e.clientY))) {
        yakalayan = is_;
        kontrol.enabled = false;
        try { renderer.domElement.setPointerCapture(e.pointerId); } catch { /* yok */ }
      }
    };
    const tasindi = (e: PointerEvent) => {
      if (yakalayan) { yakalayan.tasindi?.(e, zemineIsin(e.clientX, e.clientY)); return; }
      const is_ = isaretci();
      if (is_?.uzerinde && e.buttons === 0) is_.uzerinde(e, zemineIsin(e.clientX, e.clientY));
    };
    const ciftTiklandi = (e: MouseEvent) => { const is_ = isaretci(); is_?.ciftTiklandi?.(e, zemineIsin(e.clientX, e.clientY)); };
    const birakildi = (e: PointerEvent) => {
      const b = basis; basis = null;
      if (yakalayan) {
        const y = yakalayan; yakalayan = null;
        kontrol.enabled = true;
        y.birakildi?.(e, zemineIsin(e.clientX, e.clientY));
        return;
      }
      if (!b || b.id !== e.pointerId || e.button > 0 || !yapi) return;
      if (Math.hypot(e.clientX - b.x, e.clientY - b.y) > 6 || performance.now() - b.t > 600) return;
      const is_ = isaretci();
      if (is_) { is_.tiklandi?.(e, zemineIsin(e.clientX, e.clientY)); return; }
      const k = renderer.domElement.getBoundingClientRect();
      ekran.set(((e.clientX - k.left) / k.width) * 2 - 1, -((e.clientY - k.top) / k.height) * 2 + 1);
      isin.setFromCamera(ekran, kamera);
      const v = isin.intersectObjects([...yapi.secim.children, ...kiyiSecim.children], false)[0];
      if (v) { setSecili(String(v.object.userData.yapi)); return; }
      const px = e.clientX - k.left, py = e.clientY - k.top;
      const ad = etiketKutulari.find(a => px >= a.x0 && px <= a.x1 && py >= a.y0 && py <= a.y1);
      if (ad) { setSecili(ad.yapi); return; }
      // İskele ve mendirek ince: suda yakınına dokunmak da yeter (pay yakınlaştıkça küçülür, en çok 25 m)
      const zn = kiyiYapilari.length ? zemineIsin(e.clientX, e.clientY) : null;
      if (zn) {
        const pay = THREE.MathUtils.clamp(kamera.position.distanceTo(kontrol.target) / 25, 5, 25);
        const yakin = kiyiYapilari.map(y => ({ y, u: tabanaUzaklik(zn, y.taban) })).filter(a => a.u <= pay).sort((a, b) => a.u - b.u)[0];
        if (yakin) { setSecili(yakin.y.id); return; }
      }
      // Yerler (14 Aralık): meydanın içi, plajın kumsalı, zirvenin çevresi; uzaktan mahallenin içi. Yollar açmaz
      const zy = yerListesi.length ? zn ?? zemineIsin(e.clientX, e.clientY) : null;
      const yer = zy ? yerBul(yerListesi, zy, kamera.position.distanceTo(kontrol.target), MAHALLE_ADI_UZAKLIGI) : null;
      if (yer) { setSecili(yer.anahtar); return; }
      setSecili(null);
    };
    renderer.domElement.addEventListener('pointerdown', basildi);
    renderer.domElement.addEventListener('pointerup', birakildi);
    renderer.domElement.addEventListener('pointermove', tasindi);
    renderer.domElement.addEventListener('dblclick', ciftTiklandi);

    // Ekrandaki noktanın zemindeki yeri: ışın zemine (denizde su yüzüne) adım adım yürür
    const zemineIsin = (cx: number, cy: number): Nokta | null => {
      if (!zv) return null;
      const k = renderer.domElement.getBoundingClientRect();
      ekran.set(((cx - k.left) / k.width) * 2 - 1, -((cy - k.top) / k.height) * 2 + 1);
      isin.setFromCamera(ekran, kamera);
      const o = isin.ray.origin, d = isin.ray.direction;
      const fark = (t: number) => o.y + d.y * t - Math.max(0, rakim(zv!, o.x + d.x * t, o.z + d.z * t));
      const adim = Math.max(0.5, kamera.position.distanceTo(kontrol.target) / 400);
      let t = 0;
      for (let s = 0; s < 6000 && t < 70000; s++) {
        const t2 = t + adim * (1 + s * 0.004);
        if (fark(t2) <= 0) {
          let a = t, b = t2;
          for (let n = 0; n < 14; n++) { const m = (a + b) / 2; if (fark(m) > 0) a = m; else b = m; }
          return [o.x + d.x * b, o.z + d.z * b];
        }
        t = t2;
      }
      return null;
    };
    const ekranaNokta = (x: number, y: number, z: number): [number, number] | null => {
      const p = new THREE.Vector3(x, y, z).project(kamera);
      if (p.z > 1) return null;
      return [((p.x + 1) / 2) * kab.clientWidth, ((1 - p.y) / 2) * kab.clientHeight];
    };

    // Katmanlar birleşik veriyle (verinin "elle" öğeleri + Düzenle'nin taslağı) yeniden kurulur
    const katmanlariKur = (b: Birlesik) => {
      if (!zv || !temel) return;
      if (yol) { sahne.remove(yol.grup); yol.dispose(); }
      yol = new YolKatmani(zv, b.yollar);
      if (yapi) { sahne.remove(yapi.grup); yapi.dispose(false); }
      yapi = new YapiKatmani(b.yapilar, uzakVeri, () => { /* model indi */ }, { z: zv, renk: zemin ? zemin.renkAl : null });
      yapi.digerUcgen = digerUcgen;
      if (sinir) { sahne.remove(sinir.grup); sinir.dispose(); }
      sinir = new SinirKatmani(zv, temel.sinirlar, b.yapilar);
      sahne.add(yol.grup, yapi.grup, sinir.grup);
      olculer.length = 0;
      etiketListesi = [...sinir.etiketler, ...yerEtiketleri];
      setEtiketler(etiketListesi);
      setYapilar(new Map([...b.yapilar, ...kiyiYapilari].map(y => [y.id, y])));
      elle?.alanlar(b.alanlar); elle?.kucukler(b.kucukler); elle?.duvarlar(b.duvarlar);
      gizliAgac = b.gizli;
      if (agac) agac.gizli = { hucre: GIZLI_HUCRE, ...b.gizli };
      // Evlerin bahçeleri (arsa köşeleri yapı dosyasında); hazır grup konan arsada grubunki geçerli
      if (bahce) { sahne.remove(bahce.grup); bahce.dispose(); }
      bahce = new BahceKatmani(zv, b.yapilar, b.yollar, b.gizli.avlu, GIZLI_HUCRE, () => { /* model indi */ });
      sahne.add(bahce.grup);
      guncelle();
    };
    let temelBirlesik: Birlesik | null = null;
    const apiNesnesi: SahneApi = {
      z: null as unknown as Zemin,
      temel: { yapilar: [], yollar: { type: 'FeatureCollection', features: [] }, yapiVerisi: { type: 'FeatureCollection', features: [] } },
      sahne,
      zemineIsin,
      ekrana: ekranaNokta,
      kameraUzakligi: () => kamera.position.distanceTo(kontrol.target),
      goster: b => { const x = b ?? temelBirlesik; if (x) katmanlariKur(x); },
      zeminYenile: (i0, j0, i1, j1) => {
        if (!zemin) return;
        zemin.bolgeYenile(i0, j0, i1, j1);
        if (bekleme) clearTimeout(bekleme);
        guncelle();
      },
      uc: (x, z) => {
        const t1 = new THREE.Vector3(x, zv ? Math.max(0, rakim(zv, x, z)) : 0, z);
        const fark = kamera.position.clone().sub(kontrol.target);
        ucus = { bas: performance.now(), t0: kontrol.target.clone(), t1, p0: kamera.position.clone(), p1: t1.clone().add(fark.setLength(THREE.MathUtils.clamp(fark.length(), 120, 420))) };
      },
      isaretci: null
    };

    // Veri: hepsi birlikte iner
    // Uzak kopyalar inmezse yapılar eskisi gibi kutu çizilir
    const uzakSozu = uzakModelleriOku(durdur.signal).catch(e => { if (!durdur.signal.aborted) console.warn('[tek harita] uzak modeller inmedi', e); return null; });
    Promise.all([zeminOku(durdur.signal), geoOku('duzada-sinirlar.geojson', durdur.signal), geoOku('duzada-yollar.geojson', durdur.signal), geoOku('duzada-yapilar.geojson', durdur.signal), uzakSozu])
      .then(([z, sinirlar, yollar, yapiVerisi, uzak]) => {
        if (kapandi) return;
        kumIsaretle(z, sinirlar);
        zv = z;
        uzakVeri = uzak;
        zemin = new ZeminKatmani(z);
        const liste = yapilariOku(z, yapiVerisi);
        yerListesi = yerleriOku(z, sinirlar, yollar);
        // Plajın ve meydanın adı ekranda (zirve ve mahalle adları sınır katmanında)
        yerEtiketleri = yerListesi.filter(y => y.tur === 'plaj' || y.tur === 'meydan')
          .map(y => ({ anahtar: y.anahtar, ad: y.ad, tur: 'yer' as const, x: y.merkez[0], y: y.kot + 12, z: y.merkez[1], yer: y.anahtar }));
        setYerler(new Map(yerListesi.map(y => [y.anahtar, y])));
        temel = { yapilar: liste, yollar, yapiVerisi, sinirlar, kucukler: verininKucukleri(z, yapiVerisi) };
        // İskele ve mendirek modelleri (veride varsa)
        liman = new LimanModelleri(z.b, [yapiVerisi], uzak, () => { /* model indi */ });
        // Kıyı yapılarının görünmez dokunma blokları: suyun biraz altından üstüne
        kiyiYapilari = kiyiYapilariOku(z, yapiVerisi).filter(y => ESLEME[y.id]);
        const gorunmez = new THREE.MeshBasicMaterial({ visible: false });
        for (const f of yapiVerisi.features) {
          if (!kiyiYapilari.some(y => y.id === String(f.properties.id)) || f.geometry.type !== 'Polygon') continue;
          const g = blokGeometrisi(z, f.geometry.coordinates as number[][][], 5, -1);
          if (!g) continue;
          const m = new THREE.Mesh(g, gorunmez);
          m.userData.yapi = String(f.properties.id);
          kiyiSecim.add(m);
        }
        sahne.add(kiyiSecim);
        // Verideki "elle" öğeler (ajansın işlediği taslaklar: alanlar, ağaç ve donatılar) ayrı katmanda
        elle = new TaslakKatmani(z, () => { /* model indi */ });
        sahne.add(zemin.grup, liman.grup, elle.grup);
        temelBirlesik = birlestir(z, temel, bosTaslak(), {});
        katmanlariKur(temelBirlesik);
        Object.assign(apiNesnesi, { z, temel: { yapilar: liste, yollar, yapiVerisi } });
        setApi(apiNesnesi);
        setMahalleAdlari(new Map(sinirlar.features.filter(f => f.properties.katman === 'mahalle').map(f => [String(f.properties.id), String(f.properties.ad ?? '')])));

        // Kara sınırı: ada ızgarada rakımı 0'dan büyük hücreler
        const { b, h } = z;
        let i0 = b.en, i1 = 0, j0 = b.boy, j1 = 0;
        for (let j = 0; j < b.boy; j += 2) for (let i = 0; i < b.en; i += 2) if (h[j * b.en + i] > 0) { i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); }
        sinirAlt.set(b.x0 + i0 * b.hucre, 0, -(b.y0 + j1 * b.hucre));
        sinirUst.set(b.x0 + i1 * b.hucre, 800, -(b.y0 + j0 * b.hucre));
        adaMerkezi = sinirAlt.clone().add(sinirUst).multiplyScalar(0.5).setY(0);
        const gen = sinirUst.x - sinirAlt.x, der = sinirUst.z - sinirAlt.z;
        const dy = THREE.MathUtils.degToRad(kamera.fov / 2), dx = Math.atan(Math.tan(dy) * kamera.aspect);
        adaUzakligi = Math.min(kontrol.maxDistance, 1.05 * Math.max((der / 2) / Math.tan(dy) * 0.8, (gen / 2) / Math.tan(dx)));
        adaya();
        // Ağaçlar ayrı iner; inmezse harita ağaçsız açılır
        agaclariOku(durdur.signal).then(v => {
          if (kapandi || !zemin) return;
          agac = new AgacKatmani(z, v, () => { /* model indi */ });
          if (gizliAgac) agac.gizli = { hucre: GIZLI_HUCRE, ...gizliAgac };
          agac.zemineBoya(zemin);
          yapi?.kaideyiBoya(zemin.renkAl);
          sahne.add(agac.grup);
          guncelle();
        }).catch(e => { if (!(e instanceof DOMException && e.name === 'AbortError')) console.warn('[tek harita] ağaçlar inmedi', e); });
        // Adanın Ege'deki yeri (24 Kasım) ayrı iner; inmezse yalnız "Ege'de" düğmesi kapalı kalır
        geoOku('ege-cevresi.json', durdur.signal).then(v => {
          if (kapandi) return;
          ege = new EgeKatmani(z.b, v);
          egeAlt.set(ege.alt.x, 0, -ege.ust.y);
          egeUst.set(ege.ust.x, 800, -ege.alt.y);
          ege.guncelle(kamera.position.distanceTo(kontrol.target));
          sahne.add(ege.grup);
          cevreListesi = [...ege.etiketler, { ad: 'Düzada', tur: 'duzada', x: adaMerkezi.x, z: adaMerkezi.z }];
          setCevreEtiketleri(cevreListesi);
          setEgeHazir(true);
        }).catch(e => { if (!(e instanceof DOMException && e.name === 'AbortError')) console.warn('[tek harita] Ege çevresi inmedi', e); });
        setOlcum(o => ({ ...o, yuklemeMs: performance.now() - basla, mb: indirme.bayt / 1e6 }));
        setHazir(true);
      })
      .catch(e => {
        if (kapandi || (e instanceof DOMException && e.name === 'AbortError')) return;
        setHata(`Harita verisi inmedi: ${e instanceof Error ? e.message : String(e)}`);
      });

    sahneRef.current = {
      tepeden: tepedenAyarla,
      hafif: (a: boolean) => { hafifRef.current = a; renderer.setPixelRatio(pikselOrani()); golgeAyari(); guncelle(); },
      adaya,
      egeye,
      yapiyaUc,
      yereUc
    };

    // Adların ekrandaki yeri her karede (yalnız birkaç düzine). Üst üste binen
    // adlardan önemsizi gizlenir (6b, 22 Kasım; Kemal): önce viki bağlı yapılar,
    // sonra mahalleler, sonra zirveler; aynı önemde bakılan yere yakın olan.
    // Yakınlaşınca adlar açılır, gizlenen de görünür.
    const ONEM: Record<Etiket['tur'], number> = { yapi: 0, yer: 1, mahalle: 2, zirve: 3 };
    const v = new THREE.Vector3();
    const olculer: Array<{ w: number; h: number } | null> = [];
    const adaylar: Array<{ n: number; x: number; y: number; onem: number; uzak: number }> = [];
    const kabul: Array<{ x0: number; y0: number; x1: number; y1: number }> = [];
    const etiketleriYerlestir = () => {
      const kab2 = etiketKabi.current;
      if (!kab2) return;
      const u = kamera.position.distanceTo(kontrol.target);
      const w = kab.clientWidth, hh = kab.clientHeight;
      const ogeler = kab2.children;
      adaylar.length = 0;
      for (let n = 0; n < etiketListesi.length && n < ogeler.length; n++) {
        const e = etiketListesi[n];
        const goster = e.tur === 'mahalle' ? u > MAHALLE_ADI_UZAKLIGI && u < ADA_ADI_UZAKLIGI : e.tur === 'zirve' ? u > 900 && u < 16000
          : u < 3000 && Math.hypot(e.x - kontrol.target.x, e.z - kontrol.target.z) < Math.max(700, u * 0.9);
        v.set(e.x, e.y, e.z).project(kamera);
        if (!goster || v.z > 1 || v.x < -1.1 || v.x > 1.1 || v.y < -1.1 || v.y > 1.1) continue;
        adaylar.push({ n, x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * hh, onem: ONEM[e.tur], uzak: Math.hypot(e.x - kontrol.target.x, e.z - kontrol.target.z) });
      }
      adaylar.sort((a, b) => a.onem - b.onem || a.uzak - b.uzak);
      kabul.length = 0;
      etiketKutulari.length = 0;
      const acik = new Set<number>();
      for (const a of adaylar) {
        const el = ogeler[a.n] as HTMLElement;
        let o = olculer[a.n];
        if (!o) {
          // Ölçü bir kez alınır (yazı değişmez)
          el.style.display = '';
          o = { w: el.offsetWidth, h: el.offsetHeight };
          olculer[a.n] = o;
        }
        const k = { x0: a.x - o.w / 2, y0: a.y - o.h, x1: a.x + o.w / 2, y1: a.y };
        if (kabul.some(b => k.x0 < b.x1 && k.x1 > b.x0 && k.y0 < b.y1 && k.y1 > b.y0)) continue;
        kabul.push(k);
        acik.add(a.n);
        const e = etiketListesi[a.n];
        // Adın kutusu dokununca yapıyı ya da yeri açar (yerin anahtarı "yer:…")
        const acilan = e.yapi ?? e.yer;
        if (acilan) etiketKutulari.push({ x0: a.x - o.w / 2, y0: a.y - o.h, x1: a.x + o.w / 2, y1: a.y, yapi: acilan });
        el.style.display = '';
        el.style.transform = `translate(${a.x}px, ${a.y}px) translate(-50%, -100%)`;
      }
      for (let n = 0; n < ogeler.length; n++) if (!acik.has(n)) (ogeler[n] as HTMLElement).style.display = 'none';
      // Ege'deki gerçek yer adları ve Düzada'nın adı: yalnız uzakken (eski haritadaki gibi)
      const cevre = cevreKabi.current?.children;
      if (cevre) for (let n = 0; n < cevreListesi.length && n < cevre.length; n++) {
        const e = cevreListesi[n], el = cevre[n] as HTMLElement;
        v.set(e.x, 0, e.z).project(kamera);
        const goster = u > (e.tur === 'duzada' ? ADA_ADI_UZAKLIGI : CEVRE_ADI_UZAKLIGI) && v.z <= 1 && v.x > -1.1 && v.x < 1.1 && v.y > -1.1 && v.y < 1.1;
        el.style.display = goster ? '' : 'none';
        if (!goster) continue;
        const ex = ((v.x + 1) / 2) * w, ey = ((1 - v.y) / 2) * hh;
        // Liman adı noktanın sağında; ekranın sağ kenarına taşarsa soluna geçer
        let kay = '-50%';
        if (e.tur === 'liman') {
          const sola = ex + el.offsetWidth > w - 6;
          el.style.flexDirection = sola ? 'row-reverse' : 'row';
          kay = sola ? 'calc(-100% + 4px)' : '-4px';
        }
        el.style.transform = `translate(${ex}px, ${ey}px) translate(${kay}, -50%)`;
      }
    };

    let kare = 0, son = performance.now();
    renderer.setAnimationLoop(() => {
      if (ucus) {
        const t = Math.min(1, (performance.now() - ucus.bas) / (ucus.sure ?? 900));
        const k = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
        kontrol.target.lerpVectors(ucus.t0, ucus.t1, k);
        kamera.position.lerpVectors(ucus.p0, ucus.p1, k);
        if (t >= 1) { ucus = null; guncelle(); }
      }
      if (gecis) {
        const t = Math.min(1, (performance.now() - gecis.bas) / 600);
        const e = gecis.e0 + (gecis.e1 - gecis.e0) * (1 - (1 - t) ** 3);
        const sph = new THREE.Spherical().setFromVector3(kamera.position.clone().sub(kontrol.target));
        sph.phi = e;
        kamera.position.copy(kontrol.target).add(new THREE.Vector3().setFromSpherical(sph));
        if (t >= 1) {
          gecis = null;
          if (tepedenMi) { kontrol.minPolarAngle = 0; kontrol.maxPolarAngle = 0.0001; }
          guncelle();
        }
      }
      kontrol.update();
      denizYuzu.position.set(kamera.position.x, 0, kamera.position.z);
      denizDibi.position.set(kamera.position.x, -30, kamera.position.z);
      renderer.render(sahne, kamera);
      etiketleriYerlestir();
      kare++;
      const simdi = performance.now();
      if (simdi - son >= 1000) {
        const ucgen = renderer.info.render.triangles;
        const fps = (kare * 1000) / (simdi - son);
        setOlcum(o => ({ ...o, ucgen, fps, modelli: yapi?.modelli ?? 0, mb: indirme.bayt / 1e6 }));
        if (import.meta.env.DEV) (window as unknown as { __tekHarita?: unknown }).__tekHarita = {
          hazir: !!zemin, iniyor: (yapi?.iniyor ?? true) || !!liman?.iniyor || !!bahce?.iniyor, bahce: bahce ? { ucgen: bahce.ucgen, bahceli: bahce.bahceli, esyali: bahce.esyali } : null, ucgen, fps, modelli: yapi?.modelli ?? 0, yapiUcgen: yapi?.ucgen ?? 0, hafifSurumlu: yapi?.hafifSurumlu ?? 0, modelPayi: yapi?.modelPayi ?? 0, limanUcgen: liman?.ucgen ?? 0,
          zeminUcgen: zemin?.ucgen ?? 0, agac: agac ? { ucgen: agac.ucgen, modelli: agac.modelli, obekli: agac.obekli } : null, yolUcgen: yol?.ucgen ?? 0, indirme: { ...indirme, dosyalar: { ...indirme.dosyalar } },
          bak, adaya, tepeden: tepedenAyarla, zemine: zemineIsin,
          // Denemede dokunma yeri için: zeminden `yukari` m yukarıdaki noktanın ekrandaki yeri (piksel)
          ekrana: (x: number, yukari: number, z: number) => { const p = new THREE.Vector3(x, (zv ? rakim(zv, x, z) : 0) + yukari, z).project(kamera); return [((p.x + 1) / 2) * kab.clientWidth, ((1 - p.y) / 2) * kab.clientHeight]; }
        };
        kare = 0; son = simdi;
      }
    });

    const boyut = new ResizeObserver(() => {
      const g = kab.clientWidth, y = kab.clientHeight;
      if (!g || !y) return;
      renderer.setSize(g, y);
      kamera.aspect = g / y;
      kamera.updateProjectionMatrix();
    });
    boyut.observe(kab);

    return () => {
      kapandi = true;
      sahneRef.current = null;
      if (bekleme) clearTimeout(bekleme);
      durdur.abort();
      boyut.disconnect();
      renderer.domElement.removeEventListener('pointerdown', basildi);
      renderer.domElement.removeEventListener('pointerup', birakildi);
      renderer.domElement.removeEventListener('pointermove', tasindi);
      renderer.domElement.removeEventListener('dblclick', ciftTiklandi);
      renderer.setAnimationLoop(null);
      kontrol.dispose();
      setApi(null);
      ege?.dispose(); agac?.dispose(); zemin?.dispose(); yol?.dispose(); yapi?.dispose(); sinir?.dispose(); liman?.dispose(); elle?.dispose(); bahce?.dispose();
      kiyiSecim.children.forEach(m => (m as THREE.Mesh).geometry.dispose());
      denizGeo.dispose();
      sahne.clear();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, []);

  const tepedenDegistir = useCallback(() => setTepeden(t => { sahneRef.current?.tepeden(!t); return !t; }), []);
  const hafifDegistir = useCallback(() => setHafif(h => {
    const y = !h;
    hafifRef.current = y;
    try { localStorage.setItem(HAFIF_ANAHTARI, y ? '1' : '0'); } catch { /* yok */ }
    sahneRef.current?.hafif(y);
    return y;
  }), []);
  useEffect(() => {
    if (!tamEkran) return;
    const tus = (e: KeyboardEvent) => { if (e.key === 'Escape') setTamEkran(false); };
    window.addEventListener('keydown', tus);
    return () => window.removeEventListener('keydown', tus);
  }, [tamEkran]);

  const dugme = 'pointer-events-auto inline-flex items-center gap-1.5 min-h-10 lg:min-h-0 px-2.5 py-1.5 rounded-lg text-[12px] font-semibold border cursor-pointer';
  const bos = `${dugme} bg-[#FAF8F5]/95 text-[#0E1C4F] border-[#CFC5B4] hover:border-[#F26B6F]`;
  const dolu = `${dugme} bg-[#0E1C4F] dark:bg-[#525252] text-white border-transparent`;
  return (
    <div className={tamEkran ? 'fixed inset-0 z-[95] font-sans' : `relative font-sans ${className || ''}`} style={{ background: GOK.pus }}>
      <div ref={kap} className="absolute inset-0 touch-none" />
      {/* Adlar: mahalleler uzaktan, zirveler, yakında viki bağlı yapılar. Dokunmayı geçirir: altında yapı varsa yapı, yoksa adın yapısı açılır */}
      <div ref={etiketKabi} className="absolute inset-0 pointer-events-none overflow-hidden">
        {etiketler.map(e => e.tur === 'yapi' ? (
          <span key={e.anahtar} style={{ display: 'none' }}
            className="absolute left-0 top-0 whitespace-nowrap select-none px-1.5 py-0.5 rounded-md bg-[#FAF8F5]/90 border border-[#CFC5B4] text-[10.5px] font-semibold text-[#0E1C4F] shadow-sm">
            {e.ad}
          </span>
        ) : (
          <span key={e.anahtar} style={{ display: 'none' }}
            className={`absolute left-0 top-0 whitespace-nowrap select-none ${e.tur === 'mahalle'
              ? 'text-[12px] sm:text-[13px] font-bold uppercase tracking-[0.14em] text-[#0E1C4F] [text-shadow:0_0_3px_#F3EFE8,0_0_6px_#F3EFE8]'
              : 'text-[10.5px] font-semibold text-[#4A3F30] [text-shadow:0_0_3px_#F3EFE8]'}`}>
            {e.tur === 'zirve' ? `▲ ${e.ad}` : e.ad}
          </span>
        ))}
      </div>

      {/* Ege'deki yer adları (24 Kasım): eski haritanın yazıları; ada adları aralıklı, kıyı ve su eğik */}
      <div ref={cevreKabi} lang="tr" className="absolute inset-0 pointer-events-none overflow-hidden">
        {cevreEtiketleri.map(e => (
          <span key={e.ad} style={{ display: 'none' }}
            className={`absolute left-0 top-0 whitespace-nowrap select-none ${e.tur === 'duzada'
              ? 'text-[15px] font-bold tracking-[0.08em] text-[#0E1C4F] [text-shadow:0_0_3px_#F3EFE8,0_0_6px_#F3EFE8]'
              : e.tur === 'ada'
                ? 'text-[11px] font-semibold uppercase tracking-[0.22em] text-[#F3EFE8] [text-shadow:0_1px_3px_rgba(14,28,79,0.85)]'
                : e.tur === 'su'
                  ? 'text-[12px] italic tracking-[0.3em] text-[#EBF4FA]/80'
                  : `${e.tur === 'liman' ? 'inline-flex items-center gap-1 ' : ''}text-[11px] italic font-medium tracking-[0.08em] text-[#F3EFE8] [text-shadow:0_1px_2px_rgba(14,28,79,0.8)]`}`}>
            {e.tur === 'liman' ? <><span className="not-italic text-[9px]">●</span><span>{e.ad}</span></> : e.ad}
          </span>
        ))}
      </div>

      <div className="absolute left-3 right-3 top-3 flex flex-wrap items-start gap-1.5 pointer-events-none">
        <button type="button" onClick={tepedenDegistir} className={tepeden ? dolu : bos} aria-pressed={tepeden} title={tepeden ? '3B eğik bakışa dön' : 'Üstten bak (mahalle haritası)'}>
          {tepeden ? <Mountain className="w-3.5 h-3.5" /> : <HaritaSimgesi className="w-3.5 h-3.5" />} {tepeden ? '3B' : 'Tepeden'}
        </button>
        <button type="button" onClick={hafifDegistir} className={hafif ? dolu : bos} aria-pressed={hafif} title="Telefon için daha az ayrıntı: uzak evler daha basit, gölge yok">
          <Feather className="w-3.5 h-3.5" /> Hafif mod
        </button>
        <button type="button" onClick={() => sahneRef.current?.adaya()} className={bos} title="Bütün adayı göster">
          Bütün ada
        </button>
        <button type="button" onClick={() => sahneRef.current?.egeye()} className={bos} disabled={!egeHazir}
          title="Adanın Ege'deki yeri: anakara, Küçükkuyu, Bozcaada ve Edremit Körfezi ile birlikte">
          <Globe2 className="w-3.5 h-3.5" /> Ege'de
        </button>
        <button type="button" onClick={() => setTamEkran(t => !t)} className={bos} title={tamEkran ? 'Tam ekrandan çık (Esc)' : 'Tam ekran'}>
          {tamEkran ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{tamEkran ? 'Küçült' : 'Tam ekran'}</span>
        </button>
        <button type="button" onClick={() => { setSecili(null); setDuzenle(d => !d); }} className={duzenle ? dolu : bos} aria-pressed={duzenle} disabled={!api}
          title={duzenle ? 'Düzenle modundan çık (taslak kayıtlı kalır)' : 'Haritayı düzenle: bina, yol, hazır grup, kare boyama, zemin'}>
          <Pencil className="w-3.5 h-3.5" /> {duzenle ? 'Düzenlemeyi bitir' : 'Düzenle'}
        </button>
      </div>
      {!hazir && !hata && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none font-mono text-xs text-[#0E1C4F]">Tek harita yükleniyor…</div>
      )}
      {hata && <div className="absolute left-3 top-16 px-2.5 py-1.5 rounded-lg bg-[#FAF8F5]/90 border border-[#CFC5B4] text-[11px] text-[#0E1C4F]">{hata}</div>}
      {/* Telefonda alttaki ipucu kutusunun üstünde durur, üst üste binmez */}
      {import.meta.env.DEV && hazir && (
        <div className="absolute right-3 bottom-[4.25rem] sm:bottom-3 pointer-events-none px-2 py-1 rounded-md bg-[#FAF8F5]/85 border border-[#CFC5B4] text-[10px] leading-[1.4] text-[#0E1C4F] tabular-nums">
          {(olcum.yuklemeMs / 1000).toFixed(1)} sn · {olcum.mb.toFixed(1)} MB · {Math.round(olcum.ucgen / 1000)} bin üçgen · {olcum.modelli} model
        </div>
      )}

      {duzenle && api && (
        <Suspense fallback={<div className="absolute right-3 top-16 px-2.5 py-1.5 rounded-lg bg-[#FAF8F5]/90 border border-[#CFC5B4] text-[11px] text-[#0E1C4F]">Düzenle açılıyor…</div>}>
          <DuzenleModu api={api} items={items} depo={taslakDeposu} onKapat={() => setDuzenle(false)} />
        </Suspense>
      )}
      {duzenle ? null : kart ? (
        <div role="dialog" aria-label={kart.ad}
          className="absolute left-3 bottom-3 w-[min(19rem,calc(100%-1.5rem))] p-2.5 rounded-xl bg-[#FAF8F5]/95 dark:bg-[#262626]/95 border border-[#CFC5B4] dark:border-[#3A3A3A] shadow-[0_8px_24px_-12px_rgba(14,28,79,0.5)] text-[#0E1C4F] dark:text-[#ECECEA]">
          {/* Telefonda görsel kapalı başlar (küçük kart); masaüstünde hep görünür */}
          {/* Evin kartında görsel alanı yok (ev maddesi olmaz) */}
          <div className={kart.ev ? 'hidden' : gorselAcik ? 'relative' : 'relative hidden sm:block'}>
            {kartGorseli ? (
              <GorselImg src={kartGorseli} alt={kart.ad} className={`w-full aspect-[16/9] ${kart.madde && ['kulüp', 'marka'].includes(kart.madde.type) ? 'object-contain p-2' : 'object-cover'} rounded-lg bg-[#F3EFE8] dark:bg-[#2F2F2F]`} />
            ) : (
              <div className="w-full aspect-[16/9] rounded-lg border border-dashed border-[#CFC5B4] dark:border-[#3A3A3A] bg-[#F3EFE8] dark:bg-[#2F2F2F] flex flex-col items-center justify-center gap-1 text-[11px] text-[#6A5E4C] dark:text-[#B8B6B2]">
                <ImageOff className="w-4 h-4" /> Görsel yok
              </div>
            )}
            <button type="button" onClick={() => setSecili(null)} aria-label="Kartı kapat" title="Kapat"
              className="absolute right-1.5 top-1.5 w-8 h-8 flex items-center justify-center rounded-full bg-[#FAF8F5]/90 dark:bg-[#262626]/90 border border-[#CFC5B4] dark:border-[#3A3A3A] cursor-pointer hover:border-[#F26B6F]">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className={`${gorselAcik ? 'mt-2' : kart.ev ? '' : 'sm:mt-2'} flex items-start gap-2`}>
            <div className="min-w-0 flex-1 text-[14px] font-semibold leading-snug">{kart.ad}</div>
            {!gorselAcik && (
              <button type="button" onClick={() => setSecili(null)} aria-label="Kartı kapat" title="Kapat"
                className={`${kart.ev ? '' : 'sm:hidden '}-mr-1 -mt-1 w-8 h-8 shrink-0 flex items-center justify-center rounded-full border border-[#CFC5B4] dark:border-[#3A3A3A] cursor-pointer`}>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {kart.altSatir && <div className="text-[11px] font-medium text-[#8A7C66] dark:text-[#B8B6B2]">{kart.altSatir}</div>}
          {kart.satirlar.length > 0 && (
            <ul className="mt-0.5 space-y-px text-[12px] leading-[1.4] text-[#6A5E4C] dark:text-[#B8B6B2]">
              {kart.satirlar.map(s => <li key={s} className="truncate" title={s}>{s}</li>)}
            </ul>
          )}
          {kart.giris && <p className="mt-0.5 text-[12px] leading-[1.45] text-[#6A5E4C] dark:text-[#B8B6B2] line-clamp-2 sm:line-clamp-3">{kart.giris}</p>}
          {/* Telefonda görsel alanı kapalı: görsel yoksa boş olduğu yine görünsün (5 Aralık, Kemal) */}
          {!kart.ev && !kartGorseli && (
            <div className="sm:hidden mt-1.5 inline-flex items-center gap-1.5 px-2 py-1 rounded-md border border-dashed border-[#CFC5B4] dark:border-[#3A3A3A] bg-[#F3EFE8] dark:bg-[#2F2F2F] text-[11px] text-[#6A5E4C] dark:text-[#B8B6B2]">
              <ImageOff className="w-3.5 h-3.5" /> Görsel yok
            </div>
          )}
          {((kart.madde && onMaddeAc) || kart.oyun || (!gorselAcik && kartGorseli)) && (
            <div className={`${(kart.madde && onMaddeAc) || kart.oyun ? '' : 'sm:hidden '}mt-2 flex flex-wrap gap-1.5`}>
              {kart.madde && onMaddeAc && <button type="button" onClick={() => onMaddeAc(kart.madde!.id)}
                className="inline-flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[#0E1C4F] dark:bg-[#525252] text-white cursor-pointer">
                <BookOpen className="w-3.5 h-3.5" /> Vikide aç
              </button>}
              {kart.oyun && (
                <a href={kart.oyun.adres} target="_blank" rel="noreferrer" title={`${kart.oyun.ad || 'Oyun'} yeni sekmede açılır`}
                  className="inline-flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[#0E1C4F] dark:bg-[#525252] text-white cursor-pointer">
                  <Gamepad2 className="w-3.5 h-3.5" /> Oyunu aç
                </a>
              )}
              {!gorselAcik && kartGorseli && (
                <button type="button" onClick={() => setGorselAcik(true)}
                  className="sm:hidden inline-flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-lg text-[12px] font-semibold border border-[#CFC5B4] dark:border-[#3A3A3A] cursor-pointer">
                  <GorselSimgesi className="w-3.5 h-3.5" /> Görsel
                </button>
              )}
              {onMaddeAc && kart.ikinci.map(m => (
                <button key={m.id} type="button" onClick={() => onMaddeAc(m.id)} title={`${m.title}: vikide aç`}
                  className="inline-flex items-center min-h-9 px-3 py-1.5 rounded-lg text-[12px] font-semibold border border-[#CFC5B4] dark:border-[#3A3A3A] cursor-pointer hover:border-[#F26B6F]">
                  {m.title}
                </button>
              ))}
            </div>
          )}
          {kart.oturanlar.length > 0 && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#8A7C66] dark:text-[#B8B6B2]">Oturanlar</span>
              {kart.oturanlar.map(k => onMaddeAc ? (
                <button key={k.id} type="button" onClick={() => onMaddeAc(k.id)} title={`${k.title}: vikide aç`}
                  className="inline-flex items-center min-h-8 px-2.5 py-1 rounded-lg text-[12px] font-semibold border border-[#CFC5B4] dark:border-[#3A3A3A] cursor-pointer hover:border-[#F26B6F]">
                  {k.title}
                </button>
              ) : <span key={k.id} className="text-[12px] font-semibold">{k.title}</span>)}
            </div>
          )}
          {!kart.madde && !kart.ev && <p className="mt-0.5 text-[11px] text-[#6A5E4C] dark:text-[#B8B6B2]">Vikide maddesi bulunamadı.</p>}
          {kart.ev && !kart.oturanlar.length && <p className="mt-0.5 text-[11px] text-[#6A5E4C] dark:text-[#B8B6B2]">Oturanlar henüz tek haritaya taşınmadı (Durum → Eksikler).</p>}
        </div>
      ) : hazir && (
        <div className="absolute left-3 bottom-3 pointer-events-none px-2.5 py-1.5 rounded-lg bg-[#FAF8F5]/90 dark:bg-[#262626]/90 border border-[#CFC5B4] dark:border-[#3A3A3A] text-[11px] text-[#6A5E4C] dark:text-[#B8B6B2]">
          Adı yazan bir yapıya, zirveye, plaja, meydana ya da mahalleye dokun: kartı açılır
        </div>
      )}
    </div>
  );
};

export default TekHarita;

/**
 * Deniz düzleminin ızgarası (25 Kasım akşam, "mavi şerit"): eskiden deniz 900 km'lik tek dörtgendi (iki üçgen).
 * Bu kadar büyük üçgende ekran kartı derinliği kaba hesaplıyor; saydam deniz yüzü yer yer alçak karanın (The
 * Imperial'in arkasında 6 m'lik vadi ve düzlük), mendireğin ve iskelenin önüne geçiyordu. Şimdi ortası (kameranın
 * altı) 25 m, dışa doğru her halkada iki katı aralıklı ızgara; kenarı yine ~800 km. 1.800 üçgen.
 */
function denizIzgarasi(): THREE.BufferGeometry {
  const yari = [25];
  while (yari[yari.length - 1] < 400_000) yari.push(yari[yari.length - 1] * 2);
  const eksen = [...yari.map(v => -v).reverse(), 0, ...yari];
  const n = eksen.length;
  const konum: number[] = [];
  for (const z of eksen) for (const x of eksen) konum.push(x, 0, z);
  const indeks: number[] = [];
  // Yukarı bakan yüz: (a, c, b) sırası (x doğu, z güney)
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    indeks.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(konum, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(konum.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3));
  g.setIndex(indeks);
  g.computeBoundingSphere();
  return g;
}
