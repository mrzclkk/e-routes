"""Türkiye çapı: erişimi kısıtlı / yapım hâlinde kalmış ana yollar ve OSRM'in onlardan kaçıp kaçmadığı.

Girdi: Overpass çıktısı (out tags geom), OSRM taban URL'si, il eşlemesi için il_ata.ts.
Çıktı: konsola özet + JSON (iller, en etkili yollar).
"""
import collections
import json
import math
import subprocess
import sys

DOSYA, OSRM, CIKTI, PROJE, IL_ATA = sys.argv[1:6]
EN_AZ_M = 300          # etki ölçülecek en kısa yol parçası
OLCULECEK = 400        # en uzun bu kadar parça OSRM ile ölçülür


def mesafe(a, b):
    R = 6371000
    p1, p2 = math.radians(a[0]), math.radians(b[0])
    dp, dl = p2 - p1, math.radians(b[1] - a[1])
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))


def tur(t):
    if t.get('highway') == 'construction':
        return 'yapım hâlinde'
    for k in ('motorcar', 'motor_vehicle', 'vehicle', 'access'):
        if t.get(k) in ('destination', 'private', 'delivery', 'customers', 'no'):
            return f'{k}={t[k]}'
    return '?'


d = json.load(open(DOSYA))
yollar = []
for w in (e for e in d['elements'] if e['type'] == 'way'):
    g = [(p['lat'], p['lon']) for p in w.get('geometry', [])]
    if len(g) < 2:
        continue
    uz = sum(mesafe(g[i - 1], g[i]) for i in range(1, len(g)))
    t = w['tags']
    sinif = t.get('construction') if t.get('highway') == 'construction' else t.get('highway')
    yollar.append(dict(id=w['id'], ad=t.get('name', ''), sinif=sinif, tur=tur(t), uz=uz,
                       bas=g[0], son=g[-1], orta=g[len(g) // 2], oneway=t.get('oneway', '')))

# il ata
noktalar = [{'lat': y['orta'][0], 'lon': y['orta'][1]} for y in yollar]
o = subprocess.run(['node', '--import', 'tsx', IL_ATA], input=json.dumps(noktalar), capture_output=True,
                   text=True, cwd=PROJE)
iller = json.loads(o.stdout)
for y, il in zip(yollar, iller):
    y['il'] = il

print(f'Toplam kısıtlı/yapım hâlinde ana yol parçası: {len(yollar)}  ({sum(y["uz"] for y in yollar)/1000:.0f} km)')
for tr, n in collections.Counter(y['tur'].split('=')[0] if '=' in y['tur'] else y['tur'] for y in yollar).most_common():
    print(f'   {tr:16} {n}')
print('   ayrıntı:', dict(collections.Counter(y['tur'] for y in yollar).most_common(8)))
print('\nİllere göre (km, ilk 15):')
il_km = collections.Counter()
for y in yollar:
    il_km[y['il']] += y['uz'] / 1000
for il, km in il_km.most_common(15):
    print(f'   {il:16} {km:6.1f} km  ({sum(1 for y in yollar if y["il"] == il)} parça)')


def rota(a, b):
    u = (f"{OSRM}/route/v1/driving/{a[1]:.6f},{a[0]:.6f};{b[1]:.6f},{b[0]:.6f}"
         "?overview=false&alternatives=false")
    for _ in range(2):
        r = subprocess.run(['curl', '-s', '-m', '15', u], capture_output=True, text=True)
        try:
            j = json.loads(r.stdout)
            if j.get('code') == 'Ok':
                return j['routes'][0]
        except ValueError:
            pass
    return None


aday = sorted((y for y in yollar if y['uz'] >= EN_AZ_M), key=lambda y: -y['uz'])[:OLCULECEK]
print(f'\nOSRM etkisi: en uzun {len(aday)} parça için "yolun başından sonuna" rota soruluyor…')
for y in aday:
    r = rota(y['bas'], y['son'])
    y['osrm_m'] = r['distance'] if r else None
    y['osrm_sn'] = r['duration'] if r else None
olculen = [y for y in aday if y['osrm_m']]
kacan = [y for y in olculen if y['osrm_m'] > 1.5 * y['uz'] + 200]
print(f'   ölçülen {len(olculen)}; OSRM\'in yoldan KAÇTIĞI (rota > 1,5 × yol + 200 m): {len(kacan)}')
print('   en büyük dolambaçlar (il · yol · etiket · yol uzunluğu → OSRM rotası):')
for y in sorted(kacan, key=lambda y: -(y['osrm_m'] - y['uz']))[:25]:
    print(f"     {y['il']:12} {(y['ad'] or '(adsız)')[:26]:26} {y['sinif'] or '':10} {y['tur']:22} {y['uz']:6.0f} m → {y['osrm_m']:6.0f} m"
          f"  (+{(y['osrm_m']-y['uz'])/1000:.1f} km)  osm.org/way/{y['id']}")
json.dump(dict(yollar=yollar, il_km=il_km.most_common()), open(CIKTI, 'w'), ensure_ascii=False)
