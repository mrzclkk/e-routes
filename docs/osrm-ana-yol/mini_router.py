"""Analiz amaçlı mini yönlendirici: OSM (Overpass) grafında OSRM car.lua'ya yakın hızlarla Dijkstra.

Amaç: "erişim kısıtları (destination/private) olmasaydı rota ne olurdu?" sorusunu cevaplamak.
Dönüş cezası, ışık cezası yok — yalnız mesafe/hız. Karşılaştırma için kısıtlı ve kısıtsız iki kez çalıştırılır.
"""
import heapq
import json
import math
import sys

HIZ = {  # km/s, OSRM car.lua varsayılanları
    'motorway': 90, 'motorway_link': 45, 'trunk': 85, 'trunk_link': 40,
    'primary': 65, 'primary_link': 30, 'secondary': 55, 'secondary_link': 25,
    'tertiary': 40, 'tertiary_link': 20, 'unclassified': 25, 'residential': 25,
    'living_street': 10, 'service': 15,
}
KISIT = {'destination', 'private', 'delivery', 'customers'}
YASAK = {'no', 'agricultural', 'forestry', 'emergency', 'psv'}


def erisim(t):
    for k in ('motorcar', 'motor_vehicle', 'vehicle', 'access'):
        if k in t:
            return t[k]
    return None


def mesafe(a, b):
    R = 6371000
    p1, p2 = math.radians(a[0]), math.radians(b[0])
    dp, dl = p2 - p1, math.radians(b[1] - a[1])
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))


def graf(dosya, kisitlara_uy):
    d = json.load(open(dosya))
    nod = {e['id']: (e['lat'], e['lon']) for e in d['elements'] if e['type'] == 'node'}
    kenar = {}
    for w in (e for e in d['elements'] if e['type'] == 'way'):
        t = w['tags']
        hw = t.get('highway')
        if hw not in HIZ:
            continue
        a = erisim(t)
        if a in YASAK:
            continue
        if kisitlara_uy and a in KISIT:
            continue  # OSRM: kısıtlı yoldan geçiş yok (başlangıç/varış dışında)
        v = HIZ[hw] / 3.6
        ow = t.get('oneway')
        if t.get('junction') == 'roundabout' and ow is None:
            ow = 'yes'
        n = w['nodes']
        for i in range(1, len(n)):
            u, x = n[i - 1], n[i]
            if u not in nod or x not in nod:
                continue
            m = mesafe(nod[u], nod[x])
            bilgi = (m / v, m, t.get('name', ''), hw, a)
            if ow != '-1':
                kenar.setdefault(u, []).append((x, bilgi))
            if ow not in ('yes', 'true', '1', '-1'):
                kenar.setdefault(x, []).append((u, bilgi))
            if ow == '-1':
                kenar.setdefault(x, []).append((u, bilgi))
    return nod, kenar


def en_yakin(nod, kenar, p):
    return min((n for n in nod if n in kenar), key=lambda n: mesafe(nod[n], p))


def yol(nod, kenar, a, b):
    s, h = en_yakin(nod, kenar, a), en_yakin(nod, kenar, b)
    dist = {s: 0.0}
    onceki = {}
    pq = [(0.0, s)]
    while pq:
        t, u = heapq.heappop(pq)
        if u == h:
            break
        if t > dist.get(u, 1e18):
            continue
        for x, bilgi in kenar.get(u, []):
            nt = t + bilgi[0]
            if nt < dist.get(x, 1e18):
                dist[x] = nt
                onceki[x] = (u, bilgi)
                heapq.heappush(pq, (nt, x))
    if h not in dist:
        return None
    parca, u = [], h
    while u != s:
        u, bilgi = onceki[u]
        parca.append(bilgi)
    parca.reverse()
    sure = sum(p[0] for p in parca)
    uzun = sum(p[1] for p in parca)
    ana = sum(p[1] for p in parca if p[3].split('_')[0] in ('trunk', 'primary', 'secondary', 'tertiary', 'motorway'))
    adlar = []
    for p in parca:
        if p[2] and (not adlar or adlar[-1] != p[2]):
            adlar.append(p[2])
    return dict(sure=sure, uzun=uzun, ana=ana, adlar=adlar)


if __name__ == '__main__':
    dosya = sys.argv[1]
    a = tuple(map(float, sys.argv[2].split(',')))
    b = tuple(map(float, sys.argv[3].split(',')))
    for etiket, uy in (('Kısıtlara UYARAK (OSRM gibi)', True), ('Kısıtsız (destination yok sayılırsa)', False)):
        nod, kenar = graf(dosya, uy)
        r = yol(nod, kenar, a, b)
        if not r:
            print(etiket, '→ yol yok')
            continue
        print(f"{etiket:38} {r['uzun']:6.0f} m  {r['sure']/60:4.1f} dk  ana yol %{100*r['ana']/max(r['uzun'],1):3.0f} | {' > '.join(r['adlar'][:9])}")
