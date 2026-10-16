#!/usr/bin/env python3
"""
OSRM "ana yol önceliği" ölçüm aracı (2026-10-16).

Kent içi rastgele güzergâhlar sorar; her rota için ARAYOL payını (adımların ortalama
hızı <= 30 km/s olan kısım, konut/servis sınıfı) ve alternatif durumunu raporlar.
Sunucu profili değişince AYNI komutla yeniden çalıştırıp önce/sonra karşılaştırılır.

Kullanım (curl kurulu olmalı; Python'un kendi SSL deposuna güvenmiyoruz):
  python3 docs/osrm-ana-yol/olc.py https://osrm.ornek.com 150
  python3 docs/osrm-ana-yol/olc.py https://osrm.ornek.com 60 40.97,29.00,41.04,29.10   # İstanbul Kadıköy–Üsküdar

Ayarlar: BBOX (enlem/boylam kutusu), MIN/MAX_KUS (kuş uçuşu km). Sonuç yalnız konsola yazılır.
"""
import json
import math
import random
import statistics as st
import subprocess
import sys

OSRM = sys.argv[1].rstrip('/')
N = int(sys.argv[2]) if len(sys.argv) > 2 else 150
BBOX = ((40.742, 40.795), (30.310, 30.430))  # Serdivan–Adapazarı (varsayılan)
if len(sys.argv) > 3:
    g1, b1, g2, b2 = map(float, sys.argv[3].split(','))
    BBOX = ((g1, g2), (b1, b2))
MIN_KUS, MAX_KUS = 1500, 6000
ESIK_KMH = 30
random.seed(7)  # aynı güzergâhlar: önce/sonra karşılaştırılabilsin


def kus(a, b):
    p1, p2 = math.radians(a[0]), math.radians(b[0])
    dl, dp = math.radians(b[1] - a[1]), p2 - p1
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * 6371000 * math.asin(math.sqrt(h))


def arayol(adimlar):
    return sum(
        s['distance']
        for s in adimlar
        if s['distance'] > 0 and s['distance'] / max(s['duration'], 0.1) * 3.6 <= ESIK_KMH
    )


def sor(a, b):
    url = (f"{OSRM}/route/v1/driving/{a[1]:.5f},{a[0]:.5f};{b[1]:.5f},{b[0]:.5f}"
           "?alternatives=3&overview=false&steps=true")
    for _ in range(2):
        o = subprocess.run(['curl', '-s', '-m', '20', url], capture_output=True, text=True)
        try:
            j = json.loads(o.stdout)
            if j.get('code') == 'Ok':
                return j['routes']
        except ValueError:
            pass
    return None


cift = []
while len(cift) < N:
    a = (random.uniform(*BBOX[0]), random.uniform(*BBOX[1]))
    b = (random.uniform(*BBOX[0]), random.uniform(*BBOX[1]))
    if not MIN_KUS <= kus(a, b) <= MAX_KUS:
        continue
    r = sor(a, b)
    if r:
        cift.append(r)

pay = [arayol(r[0]['legs'][0]['steps']) / max(r[0]['distance'], 1) for r in cift]
print(f'çift: {len(cift)}  | en hızlı rotanın arayol payı: ortalama %{100*st.mean(pay):.1f}, medyan %{100*st.median(pay):.1f}')
for lo, hi in [(0, .1), (.1, .25), (.25, .4), (.4, .6), (.6, 1.01)]:
    print(f'  %{int(lo*100):2}–%{int(hi*100):3}: {sum(1 for p in pay if lo <= p < hi):3} çift')
agir = [(r, p) for r, p in zip(cift, pay) if p >= .4]
altsiz = sum(1 for r, _ in agir if len(r) < 2)
print(f'arayol payı >= %40: {len(agir)} çift, bunların {altsiz} tanesinde HİÇ alternatif yok '
      f'(istemci yalnız alternatif varsa seçebilir)')
