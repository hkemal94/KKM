"""Dirlik Spor Kulübü binası: klasik taş kulüp evi (5 Aralık 2026, Kemal: Harita Ajanı'nın 1. adayı).

Yapı `kurucu_bina_muzkrwr7` (Stadyum, 22 x 15 m taban, önü güneybatıya, stada bakar). Şimdiye kadar
Belediye Binası'nın kopyasıyla (`belediye.glb`) çiziliyordu; bu betik kulübe ait modeli üretir.

Dayanak (yalnız künye `docs/03-duzada-kunyesi.md` ve Harita Ajanı'nın aday tarifi; ad, yazı, tabela, arma yok):
kulüp 1957'de köy döneminde kuruldu, hep amatör; adanın taş geleneği. Kemal'in isteği: 2 kat, taş duvar,
kiremit çatı, önünde küçük avlu, cephesi stada bakar. Tarif: kırma kiremit çatı, tek sıra büyük pencere,
girişin üstünde küçük balkon; kapı ve kepenkler lacivert, kat ve saçak silmeleri krem (kulübün renkleri).

Model (ölçüler DENEME): 15 x 7,4 m iki katlı kesme taş gövde, kırma çatı, iki baca. Önde tabanın bütün
eni boyunca taş döşeli avlu (seki), çevresinde alçak taş duvar, ortada iki taş babalı açık giriş (stada
bakar), avluda iki ahşap bank, saksılar ve bir zeytin. Yer stattan arkaya doğru ~4 m iner: avlu ve bina
yerin en yüksek yerine (ön) göre düzlenir, arkada bina taş kaideye (bodrum gibi, küçük pencereli) oturur.
Yanlarda ve arkada yere uyan ot örtüsü, bir iki zeytin ve çalı.

Yamaç: `blender_uc_yapi.py` → `yer()` ile yapının yerindeki zeminden okunur (tabanın en alçak noktası 0);
tek harita modeli o noktaya oturtur (`modelEsleme.ts` → YAMAC_MODELLERI).
Model ön = Blender -Y (glTF +Z), en X boyunca, boy Y boyunca; taban kutusu tam en x boy.

Kullanım:  python3 gen/blender_dirlik_kulup.py <çıktı klasörü>
Kayda yazmaz; yalnız .glb dosyası yazar. Ham dosya; KKM'ye meshopt ile sıkıştırılıp girer
(`npx @gltf-transform/cli meshopt <ham> public/modeller/binalar/dirlik-spor-kulubu.glb`).
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import blender_uc_yapi as B  # noqa: E402  (yardımcılar: kutu, yer, Cephe, pencere, kapi, cati, kaide...)

KIMLIK = "kurucu_bina_muzkrwr7"
B.RENK.update({
    # kulübün renkleri (marka kiti; Dirlik SK logosu): lacivert kapı ve kepenk, krem silme
    "lacivert": "#0E1C4F", "krem": "#F3EFE8",
})
# pencere(): kepenk rengi bu iki addan seçilir; bu modelde ikisi de lacivert
B.RENK["kepenk"] = B.RENK["lacivert"]
B.RENK["yesil_kepenk"] = B.RENK["lacivert"]
kutu, KAT = B.kutu, B.KAT

GOVDE_EN, GOVDE_BOY = 15.0, 7.4   # DENEME
GOVDE_Y0 = -0.4                    # gövdenin ön yüzü (yerel y); önünde avlu


def govde(r, en, boy):
    """İki katlı taş gövde (0,0)-(en,boy), OFSET'e göre; önü -Y (stada)."""
    yuk = 2 * KAT
    kutu(0.02, 0.02, 0, en - 0.02, boy - 0.02, yuk, "harc")
    C = B.dort_cephe(en, boy)
    orta = en / 2
    # zemin kat: ortada çift kanatlı kemerli kapı (lacivert), iki yanında ikişer büyük pencere
    B.kapi(C["on"], orta, r, en=1.4, boy=2.45, renk="lacivert", cift=True, kemer=True, basamak=False)
    for u in (1.9, 4.6, en - 4.6, en - 1.9):
        B.pencere(C["on"], u, 0.85, r, en=1.15, boy=1.6, kepenk="acik")
    # üst kat: aynı sıra; ortada balkon kapısı
    for u in (1.9, 4.6, en - 4.6, en - 1.9):
        B.pencere(C["on"], u, KAT + 0.75, r, en=1.15, boy=1.5, kepenk="acik")
    B.pencere(C["on"], orta, KAT + 0.12, r, en=1.2, boy=2.15, kepenk="acik")
    # yanlar ve arka
    for s_ in ("sol", "sag"):
        for k in (0, 1):
            for u in (2.2, boy - 2.2):
                B.pencere(C[s_], u, k * KAT + 0.85, r, en=0.95, boy=1.4, kepenk="acik" if r.random() < 0.7 else "kapali")
    for k in (0, 1):
        for u in (2.4, 5.9, en - 5.9, en - 2.4):
            B.pencere(C["arka"], u, k * KAT + 0.85, r, en=1.0, boy=1.4, kepenk="acik" if r.random() < 0.6 else "kapali")
    for c in C.values():
        B.tas_orgu(c, yuk, r, yogun=0.55)
        B.kose_taslari(c, yuk, r)
        # krem kat silmesi ve saçak altı silmesi
        c.kutu(-0.07, c.en + 0.07, KAT - 0.1, KAT + 0.08, 0.0, 0.1, "krem")
        c.kutu(-0.07, c.en + 0.07, yuk - 0.22, yuk, 0.0, 0.1, "krem")
        # taş etek
        c.kutu(-0.04, c.en + 0.04, 0, 0.45, 0.0, 0.09, "tas_koyu")
    # balkon: taş döşeme, altında üç taş kurtağzı, demir korkuluk
    b0, b1, d = orta - 1.6, orta + 1.6, 1.15
    C["on"].kutu(b0, b1, KAT - 0.06, KAT + 0.1, 0.0, d, "tas2")
    for u in (b0 + 0.25, orta, b1 - 0.25):
        C["on"].kutu(u - 0.14, u + 0.14, KAT - 0.5, KAT - 0.06, 0.0, d - 0.15, "tas3")
    zk = KAT + 0.1
    C["on"].kutu(b0, b1, zk + 0.95, zk + 1.0, d - 0.07, d - 0.01, "demir")
    C["on"].kutu(b0, b1, zk + 0.1, zk + 0.14, d - 0.07, d - 0.01, "demir")
    for (a, b) in ((b0, b0 + 0.05), (b1 - 0.05, b1)):
        C["on"].kutu(a, b, zk, zk + 1.0, 0.05, d - 0.01, "demir")
        C["on"].kutu(a, b, zk + 0.95, zk + 1.0, 0.05, d - 0.01, "demir")
    u = b0 + 0.15
    while u < b1 - 0.1:
        C["on"].kutu(u - 0.015, u + 0.015, zk + 0.1, zk + 0.97, d - 0.06, d - 0.02, "demir")
        u += 0.13
    # kapının iki yanında saksı (balkonun altı)
    for u in (orta - 1.25, orta + 1.25):
        C["on"].kutu(u - 0.22, u + 0.22, 0, 0.42, 0.1, 0.55, "saksi")
        C["on"].kutu(u - 0.3, u + 0.3, 0.42, 0.95, 0.05, 0.6, r.choice(["asma", "zeytin"]))
    h = B.cati(en, boy, yuk, r, tip="kirma", sacak=0.45)
    B.baca(2.6, boy / 2 + 0.6, yuk, yuk + h + 0.5)
    B.baca(en - 2.6, boy / 2 + 0.6, yuk, yuk + h + 0.5)
    return yuk


def bank(x0, y0, x1, y1, z, r):
    """Ahşap bank: taş ayaklar, ahşap oturak (uzun kenar x ya da y boyunca)"""
    uzun_x = (x1 - x0) >= (y1 - y0)
    n = 3
    for k in range(n):
        t = 0.1 + 0.8 * k / (n - 1)
        if uzun_x:
            xx = x0 + (x1 - x0) * t
            kutu(xx - 0.12, y0 + 0.05, z, xx + 0.12, y1 - 0.05, z + 0.4, "tas3")
        else:
            yy = y0 + (y1 - y0) * t
            kutu(x0 + 0.05, yy - 0.12, z, x1 - 0.05, yy + 0.12, z + 0.4, "tas3")
    kutu(x0, y0, z + 0.4, x1, y1, z + 0.48, "ahsap")


def dirlik_kulup_evi():
    r = random.Random(1957)
    B.temizle()
    h = B.yer(KIMLIK)
    E, Bo = h.en / 2, h.boy / 2   # 11 x 7,5
    # yere uyan ot örtüsü (taban kutusunu da belirler: tam en x boy)
    B.yer_ortusu(h, -E, -Bo, E, Bo, 1.5, "kuru_ot", ust=0.08)

    # avlu: önde tabanın bütün eni boyunca düz taş seki; yerin en yüksek yerine göre
    ay0, ay1 = -Bo, GOVDE_Y0
    lo, hi = B.yer_bandi(h, -E, ay0, E, ay1, 8)
    zA = hi + 0.08
    B.kaide(-E, ay0, E, ay1 + 0.3, lo - 0.4, zA, r)
    y = ay0 + 0.05
    while y < ay1 - 0.05:   # döşeme taşları
        x = -E + 0.05 + r.uniform(0, 0.3)
        hy = min(r.uniform(0.55, 0.75), ay1 - y)
        while x < E - 0.1:
            w = r.uniform(0.6, 1.0)
            kutu(x, y, zA, min(x + w, E - 0.05), y + hy - 0.05, zA + r.uniform(0.03, 0.05), r.choice(["tas3", "tas1", "tas4", "tas2"]))
            x += w + 0.05
        y += hy
    # avlu duvarı: alçak taş duvar, krem harpuşta; ortada stada bakan açık giriş, iki taş baba
    kal, yd = 0.4, 0.85
    gx = 1.4
    for (x0, y0, x1, y1) in ((-E, ay0, -gx - 0.35, ay0 + kal), (gx + 0.35, ay0, E, ay0 + kal),
                             (-E, ay0 + kal, -E + kal, ay1), (E - kal, ay0 + kal, E, ay1)):
        # yan duvarlar ön duvarın arkasından başlar: üst üste binen yüzler render'da kararıyordu
        kutu(x0, y0, zA, x1, y1, zA + yd, "tas_koyu")
        # yüzde tek tek taşlar
        uzun_x = (x1 - x0) > (y1 - y0)
        L = (x1 - x0) if uzun_x else (y1 - y0)
        for sira, (za, zb) in enumerate(((0.05, 0.42), (0.45, 0.8))):
            s = r.uniform(0, 0.3) if sira else 0.0
            while s < L - 0.15:
                w = min(r.uniform(0.45, 0.8), L - s)
                if uzun_x:
                    kutu(x0 + s, y0 - 0.03, zA + za, x0 + s + w - 0.04, y1 + 0.03, zA + zb, r.choice(B.TASLAR))
                else:
                    kutu(x0 - 0.03, y0 + s, zA + za, x1 + 0.03, y0 + s + w - 0.04, zA + zb, r.choice(B.TASLAR))
                s += w
        on_duvar = y0 == ay0
        kutu(x0 - 0.06, y0 - 0.06 if on_duvar else y0 + 0.06, zA + yd, x1 + 0.06, y1 + 0.06 if on_duvar else y1, zA + yd + 0.1, "krem")
    for sx in (-1, 1):
        x = sx * (gx + 0.35 / 2 + 0.05)
        kutu(x - 0.33, ay0 - 0.05, zA, x + 0.33, ay0 + kal + 0.05, zA + 1.6, "tas2")
        kutu(x - 0.4, ay0 - 0.12, zA + 1.6, x + 0.4, ay0 + kal + 0.12, zA + 1.75, "krem")
        kutu(x - 0.18, ay0 + 0.02, zA + 1.75, x + 0.18, ay0 + kal - 0.02, zA + 1.95, "tas_koyu")
    # avluda iki bank (yan duvarların önünde, karşı karşıya), saksılar, bir zeytin
    bank(-E + kal + 0.1, ay0 + 1.6, -E + kal + 0.6, ay0 + 4.2, zA + 0.04, r)
    bank(E - kal - 0.6, ay0 + 1.6, E - kal - 0.1, ay0 + 4.2, zA + 0.04, r)
    for (x, yy) in ((-E + 0.9, ay0 + 0.9), (E - 0.9, ay0 + 0.9), (-gx - 0.9, ay0 + 0.85), (gx + 0.9, ay0 + 0.85)):
        kutu(x - 0.22, yy - 0.22, zA, x + 0.22, yy + 0.22, zA + 0.4, "saksi")
        kutu(x - 0.32, yy - 0.32, zA + 0.4, x + 0.32, yy + 0.32, zA + 0.9, r.choice(["asma", "zeytin"]))
        kutu(x - 0.06, yy - 0.06, zA + 0.9, x + 0.06, yy + 0.06, zA + 1.0, r.choice(["cicek", "cicek2"]))
    B.zeytin_agaci(-6.6, ay0 + 4.6, zA, r, 0.85)

    # gövde: avlunun arkasında, sekiden bir basamak yukarıda; arkada yer iner, gövde taş kaideye oturur
    gx0 = -GOVDE_EN / 2
    zB = zA + 0.16
    glo, _ = B.yer_bandi(h, gx0, GOVDE_Y0, gx0 + GOVDE_EN, GOVDE_Y0 + GOVDE_BOY, 8)
    B.kaide(gx0 - 0.15, GOVDE_Y0, gx0 + GOVDE_EN + 0.15, GOVDE_Y0 + GOVDE_BOY + 0.15, glo - 0.4, zB, r)
    # arkadaki kaidede küçük bodrum pencereleri (yer indiği için açıkta kalan yüz)
    arka = B.Cephe(gx0 + GOVDE_EN + 0.15, GOVDE_Y0 + GOVDE_BOY + 0.15, -1, 0, 0, 1, GOVDE_EN + 0.3, 0.0)
    for u in (3.0, 7.6, 12.2):
        zz = h(gx0 + GOVDE_EN + 0.15 - u, GOVDE_Y0 + GOVDE_BOY + 0.4)
        if zB - zz > 1.6:
            arka.kutu(u - 0.45, u + 0.45, zz + 0.5, zz + 1.1, 0.0, 0.05, "cam")
            arka.kutu(u - 0.55, u + 0.55, zz + 0.4, zz + 0.5, 0.0, 0.1, "tas2")
            for k in range(4):
                uu = u - 0.33 + k * 0.22
                arka.kutu(uu - 0.02, uu + 0.02, zz + 0.5, zz + 1.1, 0.05, 0.08, "demir")
    B.OFSET[:] = [gx0, GOVDE_Y0, zB]
    govde(r, GOVDE_EN, GOVDE_BOY)
    B.OFSET[:] = [0.0, 0.0, 0.0]
    # kapının önünde sekiden gövdeye tek basamak
    kutu(-1.3, GOVDE_Y0 - 0.45, zA, 1.3, GOVDE_Y0, zB, "tas_koyu")

    # yanlarda ve arkada: yere uyan zeytin ve çalı
    for (x, yy, o) in ((-9.4, 4.6, 0.8), (9.3, 5.4, 0.75)):
        B.zeytin_agaci(x, yy, h(x, yy), r, o)
    for _ in range(10):
        x = r.choice([r.uniform(-E + 0.6, gx0 - 0.8), r.uniform(-gx0 + 0.8, E - 0.6)])
        yy = r.uniform(GOVDE_Y0 + 0.8, Bo - 0.6)
        B.calilik(x, yy, h(x, yy), r, r.uniform(0.3, 0.5))
    B.disari("dirlik-spor-kulubu")


if __name__ == "__main__":
    dirlik_kulup_evi()
    print("tamam")
