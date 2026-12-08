#!/usr/bin/env python3
"""Ortak özel günler listesi: public/ozel-gunler.json (8 Aralık 2026, Kemal).

DK Lite'ın etkinlik takviminden (src/veri/oyun-ayarlari.json → takvim) üretilir;
çıktı elle düzenlenmez, bu betik yeniden çalıştırılır. Oyuna özgü alanlar (ürün,
tema, açılış pencereleri once / sonra, mevsimlik) listeye girmez; ad oyundaki
görünen addır, not aynen taşınır.

Kullanım (KKM deposunun kökünden):
  python3 gen/ozel_gunler.py [AYAR_DOSYASI] [--tarih YYYY-AA-GG]
AYAR_DOSYASI verilmezse yan klasördeki DK Lite deposunun ana dalından okunur:
  git -C ../dk-lite show origin/main:src/veri/oyun-ayarlari.json
"""
import json
import subprocess
import sys
from datetime import date, timedelta
from pathlib import Path

KOK = Path(__file__).resolve().parent.parent
CIKTI = KOK / 'public' / 'ozel-gunler.json'

# Oyundaki tür kimliği → listedeki tür (resmi | dini | ozel | ada)
TURLER = {
    'cocuk-bayrami': 'resmi', 'deniz-senligi': 'resmi', 'genclik-bayrami': 'resmi', 'zafer-bayrami': 'resmi', 'cumhuriyet-bayrami': 'resmi',
    'ramazan-bayrami': 'dini', 'kurban-bayrami': 'dini',
    'dirlik-kulup-gunu': 'ada', 'bag-bozumu': 'ada', 'zeytin-hasadi': 'ada', 'surek-gelenegi': 'ada',
    'yilbasi': 'ozel', 'sevgililer-gunu': 'ozel', 'kadinlar-gunu': 'ozel', 'emek-gunu': 'ozel', 'hidirellez': 'ozel',
    'anneler-gunu': 'ozel', 'babalar-gunu': 'ozel', 'ogretmenler-gunu': 'ozel',
}
# Arifesi olan günler (bayramın ilk gününden bir önceki gün)
ARIFELI = {'ramazan-bayrami', 'kurban-bayrami'}

ACIKLAMA = (
    'Ortak özel günler listesi (Kemal, 8 Aralık 2026): resmi bayramlar, dini bayramlar, özel günler ve Düzada '
    'evreninin günleri (ada). Oyunlara bağlı değildir; oyunlar ve KKM buradan okuyabilir. gen/ozel_gunler.py '
    'üretir (kaynak: DK Lite etkinlik takvimi); elle düzenlenmez. baslangic–bitis günün kendisidir (tek günse '
    'aynı); bayramlarda arife ayrı alandadır. Oyunların açılış pencereleri bu listeye girmez.'
)


def ayarlari_oku(yol: str | None) -> dict:
    if yol:
        return json.loads(Path(yol).read_text(encoding='utf-8'))
    yazi = subprocess.run(
        ['git', '-C', str(KOK.parent / 'dk-lite'), 'show', 'origin/main:src/veri/oyun-ayarlari.json'],
        check=True, capture_output=True, text=True,
    ).stdout
    return json.loads(yazi)


def gunleri_uret(takvim: dict) -> list[dict]:
    adlar = {g['tur']: g['ad'] for g in takvim['gunler']}
    satirlar = []
    for e in takvim['etkinlikler']:
        tur = e['tur']
        if tur not in TURLER:
            raise SystemExit(f'Bilinmeyen tür: {tur} (TURLER tablosuna eklenmeli)')
        bas = date.fromisoformat(e['gun'])
        if e.get('bitis'):
            bit = date.fromisoformat(e['bitis'])
        else:
            bit = bas + timedelta(days=max(1, int(e.get('gunSayisi', 1))) - 1)
        satir = {
            'id': f'{tur}-{bas.year}',
            'ad': adlar[tur],
            'tur': TURLER[tur],
            'baslangic': bas.isoformat(),
            'bitis': bit.isoformat(),
        }
        if tur in ARIFELI:
            satir['arife'] = (bas - timedelta(days=1)).isoformat()
        if e.get('not'):
            satir['not'] = e['not']
        satirlar.append(satir)
    satirlar.sort(key=lambda s: (s['baslangic'], s['bitis'], s['id']))
    kimlikler = [s['id'] for s in satirlar]
    if len(kimlikler) != len(set(kimlikler)):
        raise SystemExit('Aynı kimlik iki kez çıktı')
    return satirlar


def main() -> None:
    argumanlar = sys.argv[1:]
    tarih = date.today().isoformat()
    if '--tarih' in argumanlar:
        i = argumanlar.index('--tarih')
        tarih = argumanlar[i + 1]
        del argumanlar[i:i + 2]
    ayar = ayarlari_oku(argumanlar[0] if argumanlar else None)
    gunler = gunleri_uret(ayar['takvim'])
    veri = {'_aciklama': ACIKLAMA, 'guncellendi': tarih, 'gunler': gunler}
    CIKTI.write_text(json.dumps(veri, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'{CIKTI.relative_to(KOK)}: {len(gunler)} gün')


if __name__ == '__main__':
    main()
