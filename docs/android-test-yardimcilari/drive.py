#!/usr/bin/env python3
"""drive.py <başlangıç_m> <bitiş_m> [hız m/sn=14] [yan_sapma_m=0] — rota çizgisi boyunca emülatör konumunu yürütür."""
import json, math, os, subprocess, sys, time
ADB = os.path.expanduser('~/Library/Android/sdk/platform-tools/adb')
D = os.environ.get('EMU_CIKTI', '/tmp/eroute-emu')
c = json.load(open(f'{D}/route.json'))['routes'][0]['geometry']['coordinates']
def dist(a, b):
    k = math.cos(math.radians(a[1])) * 111320
    return math.hypot((a[0]-b[0])*k, (a[1]-b[1])*110540)
cum = [0]
for i in range(1, len(c)): cum.append(cum[-1] + dist(c[i-1], c[i]))
def at(m, off=0):
    m = max(0, min(cum[-1], m))
    for i in range(1, len(c)):
        if cum[i] >= m:
            t = (m - cum[i-1]) / max(1e-9, cum[i]-cum[i-1])
            lon = c[i-1][0] + (c[i][0]-c[i-1][0])*t; lat = c[i-1][1] + (c[i][1]-c[i-1][1])*t
            if off:
                k = math.cos(math.radians(lat)) * 111320
                dx, dy = (c[i][0]-c[i-1][0])*k, (c[i][1]-c[i-1][1])*110540
                n = math.hypot(dx, dy) or 1
                lon += (dy/n*off)/k; lat += (-dx/n*off)/110540
            return lon, lat
    return c[-1][0], c[-1][1]
a, b = float(sys.argv[1]), float(sys.argv[2])
v = float(sys.argv[3]) if len(sys.argv) > 3 else 14
off = float(sys.argv[4]) if len(sys.argv) > 4 else 0
m = a
while True:
    lon, lat = at(m, off)
    subprocess.run([ADB, 'emu', 'geo', 'fix', f'{lon:.6f}', f'{lat:.6f}'] + ([] if os.environ.get('NOVEL') else ['0', '8', f'{v*1.94:.1f}']), capture_output=True)
    if m >= b: break
    m = min(b, m + v); time.sleep(1)
print(f'konum: {lat:.6f},{lon:.6f}  ({m:.0f}/{cum[-1]:.0f} m)')
