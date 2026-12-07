"""Tek harita eklemeleri: modeli olmayan üç yapıya Blender modeli (23 Kasım 2026, Kemal'in seçtiği adaylar).

Künyede olup haritada olmayan öğelerden üçü için KKM'de uygun model yoktu (yalnız künye
`docs/03-duzada-kunyesi.md`; ad, yazı, tabela, arma yok):

- Yangın gözetleme kulesi (`yapi_gozetleme_kulesi`, Ada Tepesi'nin zirvesinin yanı, 6 x 6 m): künye "tepede
  yangın gözetleme kulesi", belediyede çalışan orman memurları nöbet tutar. Model (6 Aralık 2026, Kemal: yaşayan
  harita çizimindeki taş ve ahşap kule doğru; 23 Kasım'ın çelik kafes kulesi kalktı): yere uyan taş kaide, kesme
  taş kare gövde (dipte ahşap kapı, iki üç mazgal pencere, köşe taşları, üstte taş silme), ahşap payandalara oturan
  taşkın ahşap döşeme ve korkuluk, üstünde ahşap gözetleme odası (tahta alt duvar, açık pencere bandı), kiremit kırma
  çatı; dışta sahanlıklı iki kollu ahşap merdiven odaya çıkar. Toplam yükseklik ~14 m (harita dosyasındaki ölçü).
  Ölçüler DENEME.
- Antik duvar kalıntısı (`yapi_antik_surlar`, zirveyi saran ~200 x 200 m halka): künye "antik kalıntılar,
  Bizans ağırlıklı, yer yer Antik Yunan izleri". Model: halka boyunca alçak, yer yer kopuk, kalın taş duvar
  (yükseklik 0,2–1,8 m); yüksek kalan yerlerde Bizans usulü tuğla hatıl; köşelerde üç kule temeli; içeride
  birkaç yıkık yapı temeli; çevrede dökülmüş taşlar. Patikanın geçtiği yerde duvar açık. Ölçüler DENEME.
- Merkez mezarlığı (`yapi_merkez_mezarligi`, Merkez'in batısında, zeytinlikte, 90 x 60 m): künye "Mezarlık
  Merkez'in dışında, zeytinliklerde". Müslüman mezarlığı; Rum Mezarlığı'ndan farklı: sade baş ve ayak taşları
  (yazısız), taş ya da beyaz çerçeveli mezarlar ve eski toprak mezarlar, mezarlar kıbleye göre (baş kuzeydoğuda),
  serviler ve zeytinler, alçak kuru taş duvar, badanalı iki ayaklı kapısız giriş, girişte su musluğu. Ölçüler DENEME.

Modeller yapının yerindeki yamaca göre yapılır (`blender_uc_yapi.py` → `yer`: tek haritanın zemininden okunur):
duvar, mezar ve ayaklar yere uyar. Yapının yeri harita dosyasından okunur; bu yüzden önce ekleme taslağı
işlenir (`gen/kompakt_taslak_uygula.py gen/taslaklar/ekleme-23-11-2026.json`), sonra bu betik.

Kullanım:  python3 gen/blender_tek_eklemeler.py <çıktı klasörü> [kule|sur|mezar ...]
Kayda yazmaz; yalnız .glb dosyası yazar. Ham dosya; KKM'ye meshopt ile sıkıştırılıp girer.
"""
import json
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import blender_uc_yapi as B  # noqa: E402  (yardımcılar: kutu, ekle, yer, servi, zeytin_agaci, kuru_tas_duvar, disari)

B.RENK.update({
    "celik": "#7C7F7E", "celik_koyu": "#55595A", "beton": "#C8C2B6", "tugla": "#A65A3E", "tugla2": "#B86A4A",
    "kabin": "#E9E4D8", "toprak2": "#B59F78", "mermer2": "#D8D3C8", "yesil_toprak": "#7F8C55",
})
kutu, ekle, yer = B.kutu, B.ekle, B.yer

YAPILAR = os.path.join(B.KOK, "public", "harita", "duzada-yapilar.geojson")
YOLLAR = os.path.join(B.KOK, "public", "harita", "duzada-yollar.geojson")


def ozellik(kimlik):
    return next(f for f in json.load(open(YAPILAR, encoding="utf-8"))["features"] if f["properties"]["id"] == kimlik)


def yerel(kimlik):
    """Sahne noktası (boylam, enlem) → yapının Blender düzlemi (x, y); yer() ile aynı dönüşüm"""
    Bz, _ = B._zemin()
    p = ozellik(kimlik)["properties"]
    sah = lambda c: ((c[0] - Bz["lng0"]) * Bz["mPerLng"], -(c[1] - Bz["lat0"]) * Bz["mPerLat"])  # noqa: E731
    mx, mz = sah(p["merkez"])
    ex = p["ex"]

    def cevir(c):
        dx, dz = sah(c)[0] - mx, sah(c)[1] - mz
        # sahne = merkez + bx·ex + by·(ex1, −ex0)
        return (dx * ex[0] + dz * ex[1], dx * ex[1] - dz * ex[0])
    cevir.ex = ex
    return cevir


def obox(cx, cy, L, W, z0, z1, a, renk):
    """Döndürülmüş kutu: merkez (cx, cy), uzunluk L a yönünde, genişlik W"""
    ux, uy = math.cos(a), math.sin(a)
    vx, vy = -uy, ux
    k = [(cx + s * ux * L / 2 + t * vx * W / 2, cy + s * uy * L / 2 + t * vy * W / 2) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    v = [(x, y, z0) for x, y in k] + [(x, y, z1) for x, y in k]
    ekle(v, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], renk)


def cubuk(p0, p1, r, renk):
    """İki nokta arasında kare kesitli çubuk (çelik ayak, bağ)"""
    d = [p1[i] - p0[i] for i in range(3)]
    L = math.sqrt(sum(c * c for c in d))
    u = [c / L for c in d]
    a = [0, 0, 1] if abs(u[2]) < 0.9 else [1, 0, 0]
    v = [u[1] * a[2] - u[2] * a[1], u[2] * a[0] - u[0] * a[2], u[0] * a[1] - u[1] * a[0]]
    n = math.sqrt(sum(c * c for c in v)); v = [c / n for c in v]
    w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    kose = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    verts = [tuple(p[i] + r * (s * v[i] + t * w[i]) for i in range(3)) for p in (p0, p1) for s, t in kose]
    ekle(verts, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], renk)


def levha(p0, p1, en, kal, renk):
    """İki nokta arasında yatık levha (merdiven kolu): genişlik yatay, kalınlık aşağı"""
    dx, dy = p1[0] - p0[0], p1[1] - p0[1]
    L = math.hypot(dx, dy) or 1.0
    nx, ny = -dy / L * en / 2, dx / L * en / 2
    v = [(p0[0] - nx, p0[1] - ny, p0[2] - kal), (p0[0] + nx, p0[1] + ny, p0[2] - kal), (p1[0] + nx, p1[1] + ny, p1[2] - kal), (p1[0] - nx, p1[1] - ny, p1[2] - kal),
         (p0[0] - nx, p0[1] - ny, p0[2]), (p0[0] + nx, p0[1] + ny, p0[2]), (p1[0] + nx, p1[1] + ny, p1[2]), (p1[0] - nx, p1[1] - ny, p1[2])]
    ekle(v, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], renk)


# ------------------------------------------------------------------ yangın gözetleme kulesi
def gozetleme_kulesi():
    """Taş ve ahşap kule (6 Aralık 2026, Kemal: yaşayan harita çizimindeki kule doğru; eski çelik kafes kalktı).

    Taş gövde, üstünde ahşap gözetleme odası, dışta iki kollu ahşap merdiven, kiremit kırma çatı. Ölçüler DENEME.
    Model ön = -Y; toplam yükseklik harita dosyasındaki 14 m'ye (modelOlcusu) yakın tutuldu.
    """
    r = random.Random(1956)
    B.temizle()
    h = yer("yapi_gozetleme_kulesi")
    S = 1.9                       # taş gövdenin yarı genişliği (DENEME)
    Hs = 9.4                      # taş gövdenin boyu, oda tabanı (DENEME)
    zt = max(h(x, y) for x in (-S - 0.3, S + 0.3) for y in (-S - 0.3, S + 0.3))
    z0 = zt + 0.25
    # yere uyan taş kaide (yamaçta altı gömülü)
    zmin = min(h(x, y) for x in (-S - 0.3, 0, S + 0.3) for y in (-S - 0.3, 0, S + 0.3))
    kutu(-S - 0.3, -S - 0.3, zmin - 0.6, S + 0.3, S + 0.3, z0, "tas_koyu")
    # taş gövde: harç çekirdek, tek tek taşlar, köşe taşları, dipte kapı, iki küçük mazgal pencere
    B.OFSET[:] = [-S, -S, z0]
    kutu(0.02, 0.02, 0, 2 * S - 0.02, 2 * S - 0.02, Hs - z0, "harc")
    C = B.dort_cephe(2 * S, 2 * S)
    kapi_c = C["on"]
    kapi_c.bosluk.append((S + 0.2 - 0.6, S + 0.2 + 0.6, -0.1, 2.3))
    kapi_c.kutu(S + 0.2 - 0.45, S + 0.2 + 0.45, 0, 2.0, 0.0, 0.04, "ahsap_koyu")
    for (a, b) in ((S + 0.2 - 0.6, S + 0.2 - 0.45), (S + 0.2 + 0.45, S + 0.2 + 0.6)):
        kapi_c.kutu(a, b, 0, 2.0, 0.0, 0.08, "tas2")
    kapi_c.kutu(S + 0.2 - 0.6, S + 0.2 + 0.6, 2.0, 2.2, 0.0, 0.08, "tas2")
    for ad, u, z in (("sol", S, 3.4), ("arka", S, 5.6), ("sag", S, 6.2), ("on", 0.7, 4.6)):
        c = C[ad]
        c.bosluk.append((u - 0.35, u + 0.35, z - 0.2, z + 0.95))
        c.kutu(u - 0.32, u + 0.32, z - 0.12, z + 0.9, 0.0, 0.06, "tas2")
        c.kutu(u - 0.2, u + 0.2, z, z + 0.75, 0.0, 0.065, "cam")
    yuk = Hs - z0
    for c in C.values():
        B.kose_taslari(c, yuk - 0.3, r)
        B.tas_orgu(c, yuk - 0.3, r, yogun=0.8)
    # gövdenin üstünde çıkıntılı taş silme
    kutu(-0.12, -0.12, yuk - 0.3, 2 * S + 0.12, 2 * S + 0.12, yuk, "tas_koyu")
    B.OFSET[:] = [0.0, 0.0, 0.0]
    # ahşap oda tabanı: dört yana taşan döşeme, altında ahşap payandalar
    D = 2.35
    kutu(-D, -D, Hs - 0.05, D, D, Hs + 0.2, "ahsap")
    for sx in (-1, 1):
        for t in (-0.6, 0.6):
            cubuk((sx * S, t * S, Hs - 1.1), (sx * (D - 0.15), t * S, Hs - 0.05), 0.07, "ahsap_koyu")
            cubuk((t * S, sx * S, Hs - 1.1), (t * S, sx * (D - 0.15), Hs - 0.05), 0.07, "ahsap_koyu")
    # oda: köşe dikmeleri, alt tahta korkuluk duvarı, açık pencere bandı, üst kuşak
    K = 2.0
    zo = Hs + 0.2
    kutu(-K + 0.1, -K + 0.1, zo, K - 0.1, K - 0.1, zo + 0.05, "ahsap_koyu")   # oda döşemesi
    for sx in (-1, 1):
        for sy in (-1, 1):
            kutu(sx * K - 0.1, sy * K - 0.1, zo, sx * K + 0.1, sy * K + 0.1, zo + 2.6, "ahsap_koyu")
    # alt duvar: yatay tahtalar (kapı aralığı önde, solda)
    kapi_x = (-1.45, -0.65)
    for i in range(5):
        za, zb = zo + i * 0.2, zo + i * 0.2 + 0.18
        renk = "ahsap" if i % 2 == 0 else "ahsap_koyu"
        kutu(-K, K - 0.08, za, K, K, zb, renk)                     # arka
        kutu(-K, -K, za, -K + 0.08, K, zb, renk)                   # sol
        kutu(K - 0.08, -K, za, K, K, zb, renk)                     # sağ
        kutu(-K, -K, za, kapi_x[0], -K + 0.08, zb, renk)           # ön, kapının iki yanı
        kutu(kapi_x[1], -K, za, K, -K + 0.08, zb, renk)
    # pencere bandı: orta dikmeler, içeride koyu gölge (odanın içi), arkada camlı kapalı bölüm
    for t in (-0.67, 0.67):
        kutu(t - 0.05, K - 0.08, zo + 1.0, t + 0.05, K, zo + 2.1, "ahsap_koyu")
        kutu(-K, t - 0.05, zo + 1.0, -K + 0.08, t + 0.05, zo + 2.1, "ahsap_koyu")
        kutu(K - 0.08, t - 0.05, zo + 1.0, K, t + 0.05, zo + 2.1, "ahsap_koyu")
        if t > 0:
            kutu(t - 0.05, -K, zo + 1.0, t + 0.05, -K + 0.08, zo + 2.1, "ahsap_koyu")
    kutu(-K + 0.4, -K + 0.4, zo + 0.05, K - 0.4, K - 0.4, zo + 2.1, "cam")      # odanın içi (gölge)
    kutu(-K, -K, zo + 0.98, K, K, zo + 1.04, "ahsap")                           # pencere denizliği
    # kapı: önde, merdivenin çıktığı yanda
    kutu(kapi_x[0], -K - 0.02, zo, kapi_x[1], -K + 0.04, zo + 2.05, "ahsap_koyu")
    kutu(kapi_x[0] + 0.06, -K - 0.05, zo + 0.1, kapi_x[1] - 0.06, -K - 0.01, zo + 1.95, "ahsap")
    # üst kuşak: yatay tahtalar
    for i in range(3):
        za = zo + 2.1 + i * 0.17
        renk = "ahsap" if i % 2 == 0 else "ahsap_koyu"
        kutu(-K - 0.02, -K - 0.02, za, K + 0.02, K + 0.02, za + 0.16, renk)
    # balkon korkuluğu döşemenin kenarında (merdivenin çıktığı yer açık)
    zk = Hs + 0.2
    for (a, b) in (((-D, D), (D, D)), ((D, -D), (D, D)), ((-D, -D), (-D, D))):
        cubuk((a[0], a[1], zk + 0.95), (b[0], b[1], zk + 0.95), 0.04, "ahsap")
    cubuk((-D + 0.95, -D, zk + 0.95), (D, -D, zk + 0.95), 0.04, "ahsap")
    for t in range(-4, 5):
        v = t * D / 4.5
        cubuk((v, D, zk), (v, D, zk + 0.95), 0.03, "ahsap_koyu")
        cubuk((D, v, zk), (D, v, zk + 0.95), 0.03, "ahsap_koyu")
        cubuk((-D, v, zk), (-D, v, zk + 0.95), 0.03, "ahsap_koyu")
        if v > -D + 0.9:
            cubuk((v, -D, zk), (v, -D, zk + 0.95), 0.03, "ahsap_koyu")
    # kiremit kırma çatı
    B.OFSET[:] = [-K, -K, 0.0]
    B.cati(2 * K, 2 * K, zo + 2.6, r, tip="kirma", sacak=0.55, adim=0.32)
    B.OFSET[:] = [0.0, 0.0, 0.0]
    # dış ahşap merdiven: sağ yanda arkadan öne çıkan 1. kol, ön köşede sahanlık, önde sola çıkan 2. kol
    m0, m1 = S + 0.4, S + 1.05                   # sağ yandaki merdivenin x aralığı
    n0, n1 = -S - 1.05, -S - 0.4                 # öndeki merdivenin y aralığı
    zs = z0 + (Hs - z0) / 2                       # sahanlık
    ya, yb = S - 0.1, n1                         # 1. kol: y boyunca
    xa, xb = m0, -D + 0.75                        # 2. kol: x boyunca, balkonun ön sol açıklığına
    zg = h(m0 + 0.3, ya)

    def kol(p0, p1, en_ekseni):
        """iki yan tahta (kiriş) ve basamaklar; en_ekseni 'x' ya da 'y': merdivenin eni"""
        (x0_, y0_, z0_), (x1_, y1_, z1_) = p0, p1
        n = max(4, round((z1_ - z0_) / 0.3))
        for k in (0, 1):
            if en_ekseni == "x":
                xx = (m0, m1)[k]
                cubuk((xx, y0_, z0_), (xx, y1_, z1_), 0.06, "ahsap_koyu")
                cubuk((xx, y0_, z0_ + 0.95), (xx, y1_, z1_ + 0.95), 0.03, "ahsap")
            else:
                yy = (n0, n1)[k]
                cubuk((x0_, yy, z0_), (x1_, yy, z1_), 0.06, "ahsap_koyu")
                cubuk((x0_, yy, z0_ + 0.95), (x1_, yy, z1_ + 0.95), 0.03, "ahsap")
        for i in range(1, n):
            t = i / n
            x, y, z = x0_ + (x1_ - x0_) * t, y0_ + (y1_ - y0_) * t, z0_ + (z1_ - z0_) * t
            if en_ekseni == "x":
                kutu(m0, y - 0.13, z - 0.04, m1, y + 0.13, z + 0.02, "ahsap")
            else:
                kutu(x - 0.13, n0, z - 0.04, x + 0.13, n1, z + 0.02, "ahsap")
        # korkuluk dikmeleri (dış yanda)
        for i in range(0, n + 1, 3):
            t = i / n
            x, y, z = x0_ + (x1_ - x0_) * t, y0_ + (y1_ - y0_) * t, z0_ + (z1_ - z0_) * t
            if en_ekseni == "x":
                cubuk((m1, y, z), (m1, y, z + 0.95), 0.025, "ahsap_koyu")
            else:
                cubuk((x, n0, z), (x, n0, z + 0.95), 0.025, "ahsap_koyu")
    kol((0, ya, zg), (0, n1, zs), "x")
    kutu(m0 - 0.05, n0, zs - 0.12, m1, n1 + 0.05, zs, "ahsap")                  # sahanlık
    for (x, y) in ((m1 - 0.08, n0 + 0.08), (m1 - 0.08, n1), (m0, n0 + 0.08)):  # sahanlık dikmeleri yere
        kutu(x - 0.07, y - 0.07, h(x, y) - 0.3, x + 0.07, y + 0.07, zs - 0.1, "ahsap_koyu")
    cubuk((m1, n0, zs + 0.95), (m1, n1, zs + 0.95), 0.03, "ahsap")
    kol((xa, 0, zs), (xb, 0, Hs + 0.2), "y")
    # merdiven dibinde taş basamak
    kutu(m0 - 0.1, ya - 0.1, zg - 0.4, m1 + 0.1, ya + 0.5, zg + 0.12, "tas_koyu")
    # tepede birkaç kaya
    for (x, y, w) in ((-2.7, 2.4, 0.5), (2.6, 2.7, 0.4), (-2.8, -2.6, 0.35)):
        g = h(x, y)
        kutu(x - w, y - w * 0.8, g - 0.3, x + w, y + w * 0.8, g + w * 0.7, r.choice(["tas_koyu", "tas3"]))
    B.disari("yangin-gozetleme-kulesi")


# ------------------------------------------------------------------ antik duvar kalıntısı
def antik_surlar():
    r = random.Random(1054)
    B.temizle()
    kim = "yapi_antik_surlar"
    h = yer(kim)
    E, Bo = h.en / 2, h.boy / 2
    cev = yerel(kim)
    hal = [cev(c) for c in ozellik(kim)["properties"]["hat"]]   # halkanın çizgisi (taslakta `hat`)
    # kule (halkanın içinde): temeller ondan uzak
    kule = cev(ozellik("yapi_gozetleme_kulesi")["properties"]["merkez"])
    # patika: halkayı kestiği yerde duvar açık
    yol = next(f for f in json.load(open(YOLLAR, encoding="utf-8"))["features"] if f["properties"].get("id") == "yol_ada_tepesi_patika")
    pat = [cev(c) for c in yol["geometry"]["coordinates"]]

    def patikaya(x, y):
        en = 1e9
        for (ax, ay), (bx, by) in zip(pat, pat[1:]):
            L2 = (bx - ax) ** 2 + (by - ay) ** 2 or 1e-9
            t = max(0, min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L2))
            en = min(en, math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)))
        return en
    # halka boyunca 2,2 m'lik parçalar, düşük frekanslı dalga (köşe noktaları yerinde)
    nok = []
    for (ax, ay), (bx, by) in zip(hal, hal[1:]):
        L = math.hypot(bx - ax, by - ay)
        n = max(1, round(L / 2.2))
        for k in range(n):
            t = k / n
            nok.append((ax + (bx - ax) * t, ay + (by - ay) * t))
    nok.append(nok[0])
    # hafif kıvrım: duvar dümdüz gitmesin (yamaçta yer yer içeri, dışarı; ±2 m)
    dal = r.uniform(0, 6.28)
    kiv = []
    s_ = 0.0
    for i, (x, y) in enumerate(nok[:-1]):
        (px, py), (nx_, ny_) = nok[i - 1], nok[i + 1]
        tx, ty = nx_ - px, ny_ - py
        tl = math.hypot(tx, ty) or 1.0
        o = 2.0 * math.sin(s_ / 23.0 + dal) * math.sin(s_ / 61.0 + 1.1)
        kiv.append((x - ty / tl * o, y + tx / tl * o))
        s_ += math.hypot(nx_ - x, ny_ - y)
    nok = kiv + [kiv[0]]
    faz = [r.uniform(0, 6.28) for _ in range(3)]
    s_top = 0.0
    kal = 2.0
    for i in range(len(nok) - 1):
        (ax, ay), (bx, by) = nok[i], nok[i + 1]
        L = math.hypot(bx - ax, by - ay)
        s_top += L
        cx, cy = (ax + bx) / 2, (ay + by) / 2
        # kenarda kutu dışına taşmasın (model kutusu = taban)
        cx = max(-E + kal / 2, min(E - kal / 2, cx)); cy = max(-Bo + kal / 2, min(Bo - kal / 2, cy))
        a = math.atan2(by - ay, bx - ax)
        if patikaya(cx, cy) < 4.0:
            continue
        # yükseklik: yavaş değişen dalga; kopuk yerlerde yalnız moloz
        d = (math.sin(s_top / 37 + faz[0]) + 0.6 * math.sin(s_top / 13 + faz[1]) + 0.35 * math.sin(s_top / 5.3 + faz[2])) / 1.95
        yuk = 0.3 + 1.9 * max(0.0, (d + 0.35) / 1.35) ** 1.3
        lo = min(h(ax, ay), h(bx, by), h(cx, cy))
        hi = max(h(ax, ay), h(bx, by), h(cx, cy))
        zt = (lo + hi) / 2
        if d < -0.55:
            # yıkılmış kesim: alçak moloz
            for _ in range(3):
                x, y = cx + r.uniform(-1.0, 1.0), cy + r.uniform(-1.0, 1.0)
                w = r.uniform(0.25, 0.5)
                zz = h(x, y)
                obox(x, y, w * 2, w * 1.6, zz - 0.15, zz + r.uniform(0.15, 0.35), r.uniform(0, 3.14), r.choice(B.TASLAR))
            continue
        obox(cx, cy, L + 0.12, kal, lo - 0.5, zt + yuk, a, "tas_koyu")
        # üst sıra: tek tek taşlar, düzensiz
        s = -L / 2
        while s < L / 2 - 0.1:
            w = r.uniform(0.5, 0.9)
            e = min(s + w, L / 2)
            m = (s + e) / 2
            obox(cx + math.cos(a) * m, cy + math.sin(a) * m, e - s, kal + 0.06, zt + yuk - 0.05, zt + yuk + r.uniform(0.08, 0.22), a, r.choice(B.TASLAR))
            s = e + 0.04
        # Bizans usulü tuğla hatıl (yüksek kalan yerlerde)
        if yuk > 1.15:
            obox(cx, cy, L + 0.14, kal + 0.08, zt + 0.72, zt + 0.86, a, r.choice(["tugla", "tugla2"]))
        # dökülmüş taşlar (iki yana)
        if r.random() < 0.55:
            yan = r.choice((-1, 1))
            x = cx - math.sin(a) * yan * r.uniform(1.3, 3.2)
            y = cy + math.cos(a) * yan * r.uniform(1.3, 3.2)
            if -E < x < E and -Bo < y < Bo:
                zz = h(x, y)
                w = r.uniform(0.25, 0.45)
                obox(x, y, w * 2, w * 1.5, zz - 0.15, zz + r.uniform(0.15, 0.4), r.uniform(0, 3.14), r.choice(B.TASLAR))
    # köşelerde kule temelleri (üç köşe)
    for idx in (1, 3, 5):
        x, y = hal[idx]
        x = max(-E + 3.0, min(E - 3.0, x)); y = max(-Bo + 3.0, min(Bo - 3.0, y))
        if patikaya(x, y) < 6:
            continue
        K = 3.6
        lo = min(h(x + sx * K, y + sy * K) for sx in (-1, 1) for sy in (-1, 1))
        yk = r.uniform(1.6, 2.6)
        kutu(x - K, y - K, lo - 0.5, x + K, y + K, lo + yk, "tas_koyu")
        kutu(x - K - 0.06, y - K - 0.06, lo + yk * 0.55, x + K + 0.06, y + K + 0.06, lo + yk * 0.55 + 0.16, "tugla")
        for _ in range(14):
            xx, yy = x + r.uniform(-K + 0.3, K - 0.3), y + r.uniform(-K + 0.3, K - 0.3)
            kutu(xx - 0.3, yy - 0.25, lo + yk - 0.05, xx + 0.3, yy + 0.25, lo + yk + r.uniform(0.1, 0.3), r.choice(B.TASLAR))
    # içeride yıkık yapı temelleri (alçak taş çerçeveler)
    konan = 0
    for _ in range(120):
        if konan >= 14:
            break
        x, y = r.uniform(-E * 0.6, E * 0.6), r.uniform(-Bo * 0.6, Bo * 0.6)
        if math.hypot(x - kule[0], y - kule[1]) < 14 or patikaya(x, y) < 5:
            continue
        w, d = r.uniform(5, 9), r.uniform(4, 7)
        a = r.uniform(-0.3, 0.3) + r.choice((0, 1.5708))
        for (ox, oy, L, W, aa) in ((0, -d / 2, w, 0.7, a), (0, d / 2, w, 0.7, a), (-w / 2, 0, d, 0.7, a + 1.5708), (w / 2, 0, d, 0.7, a + 1.5708)):
            if r.random() < 0.2:
                continue
            px = x + ox * math.cos(a) - oy * math.sin(a)
            py = y + ox * math.sin(a) + oy * math.cos(a)
            zz = h(px, py)
            obox(px, py, L, W + 0.3, zz - 0.3, zz + r.uniform(0.25, 0.7), aa, r.choice(["tas_koyu", "tas_koyu", "tas3"]))
        konan += 1
    # model kutusu = taban: dört köşede yere gömülü küçük taş (kutu ortası yapının merkezi olsun)
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * (E - 0.15), sy * (Bo - 0.15)
            zz = h(x, y)
            kutu(x - 0.15, y - 0.15, zz - 0.3, x + 0.15, y + 0.15, zz - 0.05, "tas_koyu")
    B.disari("antik-sur-kalintisi")


# ------------------------------------------------------------------ Merkez mezarlığı
def merkez_mezarligi():
    r = random.Random(1923 + 102)
    B.temizle()
    kim = "yapi_merkez_mezarligi"
    h = yer(kim)
    E, Bo = h.en / 2, h.boy / 2   # 45 x 30
    ex = ozellik(kim)["properties"]["ex"]
    # kıble: baş kuzeydoğuda (pusula 60°); sahne yönü → Blender düzlemi
    d = (math.sin(math.radians(60)), -math.cos(math.radians(60)))
    bx, by = d[0] * ex[0] + d[1] * ex[1], d[0] * ex[1] - d[1] * ex[0]
    a_bas = math.atan2(by, bx)
    ua, va = (math.cos(a_bas), math.sin(a_bas)), (-math.sin(a_bas), math.cos(a_bas))
    B.yer_ortusu(h, -E, -Bo, E, Bo, 3.0, "kuru_ot", ust=0.08)
    # alçak kuru taş duvar; giriş önde ortada (kapısız, badanalı iki ayak)
    dd = 0.3
    kose = [(-E + dd, -Bo + dd), (E - dd, -Bo + dd), (E - dd, Bo - dd), (-E + dd, Bo - dd), (-E + dd, -Bo + dd)]
    gx = (-2.0, 2.0)
    B.kuru_tas_duvar(h, kose, r, yuk=0.85, kal=0.5, bos=[(gx[0], -Bo, gx[1], -Bo + 0.9)])
    for x in gx:
        zk = h(x, -Bo + dd)
        kutu(x - 0.35, -Bo + dd - 0.35, zk - 0.4, x + 0.35, -Bo + dd + 0.35, zk + 1.6, "badana")
        kutu(x - 0.42, -Bo + dd - 0.42, zk + 1.6, x + 0.42, -Bo + dd + 0.42, zk + 1.75, "tas_koyu")
    # yollar: girişten içeri ve enine (toprak)
    B.yer_ortusu(lambda x, y: h(x, y) + 0.02, gx[0] + 0.3, -Bo + dd, gx[1] - 0.3, Bo - 3.0, 2.0, "toprak", ust=0.1)
    B.yer_ortusu(lambda x, y: h(x, y) + 0.02, -E + 3.0, -1.2, E - 3.0, 1.2, 2.0, "toprak", ust=0.1)
    # girişin yanında su musluğu (taş gövde, yazısız)
    mx_, my_ = gx[1] + 2.2, -Bo + 2.2
    zm = h(mx_, my_)
    kutu(mx_ - 0.5, my_ - 0.3, zm - 0.3, mx_ + 0.5, my_ + 0.3, zm + 1.1, "tas2")
    kutu(mx_ - 0.6, my_ - 0.38, zm + 1.1, mx_ + 0.6, my_ + 0.38, zm + 1.2, "tas_koyu")
    kutu(mx_ - 0.45, my_ - 0.75, zm - 0.1, mx_ + 0.45, my_ - 0.3, zm + 0.25, "tas_koyu")
    kutu(mx_ - 0.03, my_ - 0.42, zm + 0.7, mx_ + 0.03, my_ - 0.3, zm + 0.78, "demir")

    def yolda(x, y):
        return (gx[0] - 0.8 < x < gx[1] + 0.8) or (-2.0 < y < 2.0)

    # ağaçlar: serviler yollar boyunca ve duvar diplerinde, zeytinler öbek öbek (mezarlar aralarında)
    agac = []
    for y in range(-int(Bo) + 6, int(Bo) - 3, 7):
        for x in (gx[0] - 1.6, gx[1] + 1.6):
            agac.append(("servi", x + r.uniform(-0.2, 0.2), y + r.uniform(-0.5, 0.5)))
    for x in range(-int(E) + 5, int(E) - 3, 9):
        if gx[0] - 3 < x < gx[1] + 3:
            continue
        agac.append(("servi", x + r.uniform(-0.5, 0.5), 2.8 + r.uniform(-0.2, 0.2)))
    for _ in range(9):
        x, y = r.uniform(-E + 3, E - 3), Bo - r.uniform(1.6, 2.4)
        agac.append(("servi", x, y))
    zeytin = [(-E + 9, Bo - 9), (-E + 22, -Bo + 9), (E - 10, -Bo + 11), (E - 15, Bo - 8), (-E + 7, -Bo + 6), (E - 5, 8.0),
              (-14.0, 13.0), (15.0, -14.0), (27.0, 17.0), (-30.0, -16.0), (8.0, 20.0), (-22.0, 8.0), (34.0, -4.0)]
    for x, y in zeytin:
        agac.append(("zeytin", x + r.uniform(-1, 1), y + r.uniform(-1, 1)))
    for tur, x, y in agac:
        if tur == "servi":
            B.servi(x, y, h(x, y), r.uniform(7.0, 10.0))
        else:
            B.zeytin_agaci(x, y, h(x, y), r, r.uniform(1.1, 1.5))

    def agaca_yakin(x, y):
        return any(math.hypot(x - ax, y - ay) < (1.4 if t == "servi" else 3.2) for t, ax, ay in agac)

    # mezarlar: kıbleye göre sıralar; önde (girişe yakın) yeni, çerçeveli; arkada eski toprak mezar
    adim_u, adim_v = 2.9, 1.55
    R_ = int(max(E, Bo) * 1.6 / adim_v)
    for i in range(-R_, R_ + 1):
        for j in range(-R_, R_ + 1):
            x = i * adim_u * ua[0] + j * adim_v * va[0]
            y = i * adim_u * ua[1] + j * adim_v * va[1]
            x += r.uniform(-0.12, 0.12); y += r.uniform(-0.12, 0.12)
            if not (-E + 2.0 < x < E - 2.0 and -Bo + 2.4 < y < Bo - 1.8):
                continue
            if yolda(x, y) or agaca_yakin(x, y):
                continue
            # boş kalan yerler (öbek öbek dolu)
            yog = 0.55 + 0.35 * math.sin(x / 9.0 + 1.3) * math.cos(y / 7.0)
            if r.random() > yog:
                continue
            yeni = y < -Bo * 0.25 + r.uniform(-6, 6)
            lo = min(h(x + ua[0] * s, y + ua[1] * s) for s in (-1.0, 1.0))
            hi = max(h(x + ua[0] * s, y + ua[1] * s) for s in (-1.0, 1.0))
            zb = h(x + ua[0] * 0.95, y + ua[1] * 0.95)     # baş
            za = h(x - ua[0] * 0.95, y - ua[1] * 0.95)     # ayak
            if yeni and r.random() < 0.8:
                cer = r.choice(["mermer", "mermer2", "badana", "tas4"])
                ic = r.choice(["toprak2", "yesil_toprak", "yesil_toprak", "toprak"])
                obox(x, y, 2.0, 0.95, lo - 0.25, hi + 0.22, a_bas, cer)          # çerçeve
                obox(x, y, 1.78, 0.73, hi + 0.18, hi + 0.25, a_bas, ic)          # içi (toprak ya da ot)
                ht = r.uniform(0.85, 1.25)
                tas = r.choice(["mermer", "mermer2", "tas4"])
                hx, hy = x + ua[0] * 0.92, y + ua[1] * 0.92
                obox(hx, hy, 0.1, 0.48, hi + 0.2, hi + 0.2 + ht, a_bas, tas)     # baş taşı (yazısız)
                obox(hx, hy, 0.1, 0.32, hi + 0.2 + ht, hi + 0.32 + ht, a_bas, tas)  # sivri baş
                fx, fy = x - ua[0] * 0.92, y - ua[1] * 0.92
                obox(fx, fy, 0.09, 0.4, hi + 0.2, hi + 0.2 + ht * 0.55, a_bas, tas)  # ayak taşı
            else:
                # eski toprak mezar: alçak tümsek, iki kaba taş
                obox(x, y, 1.9, 0.85, lo - 0.2, (lo + hi) / 2 + r.uniform(0.12, 0.25), a_bas, r.choice(["toprak", "toprak2", "kuru_ot"]))
                tas = r.choice(B.TASLAR)
                ht = r.uniform(0.45, 0.85)
                hx, hy = x + ua[0] * 0.95, y + ua[1] * 0.95
                obox(hx, hy, 0.16, 0.42, zb - 0.2, zb + ht, a_bas + r.uniform(-0.15, 0.15), tas)
                fx, fy = x - ua[0] * 0.95, y - ua[1] * 0.95
                obox(fx, fy, 0.15, 0.34, za - 0.2, za + ht * 0.6, a_bas + r.uniform(-0.15, 0.15), r.choice(B.TASLAR))
    B.disari("merkez-mezarligi")


if __name__ == "__main__":
    gozetleme_kulesi()
    antik_surlar()
    merkez_mezarligi()
    print("tamam")
