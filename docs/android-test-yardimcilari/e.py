#!/usr/bin/env python3
"""Emülatör test yardımcısı: e.py shot <ad> | ui [filtre] | tap <metin> [n] | xy x y | logs | key <kod> | text <yazı>"""
import os, re, subprocess, sys, time
import xml.etree.ElementTree as ET

ADB = os.path.expanduser('~/Library/Android/sdk/platform-tools/adb')
D = os.environ.get('EMU_CIKTI', '/tmp/eroute-emu')
os.makedirs(D, exist_ok=True)
PKG = 'com.eroutes.app'


def adb(*a, binary=False, timeout=40):
    r = subprocess.run([ADB, *a], capture_output=True, timeout=timeout)
    return r.stdout if binary else r.stdout.decode('utf-8', 'replace')


def shot(name, scale=0.5):
    from PIL import Image
    import io
    raw = adb('exec-out', 'screencap', '-p', binary=True)
    im = Image.open(io.BytesIO(raw))
    im.save(f'{D}/{name}-full.png')
    w, h = im.size
    im.resize((int(w * scale), int(h * scale)), Image.LANCZOS).save(f'{D}/{name}.png')
    print(f'{D}/{name}.png')


def dump():
    for _ in range(3):
        adb('shell', 'rm', '-f', '/sdcard/ui.xml')
        adb('shell', 'uiautomator', 'dump', '/sdcard/ui.xml')
        x = adb('exec-out', 'cat', '/sdcard/ui.xml')
        if x.strip().startswith('<?xml'):
            return ET.fromstring(x)
        time.sleep(0.6)
    raise SystemExit('uiautomator dump başarısız')


def nodes(root):
    out = []
    for n in root.iter('node'):
        b = re.findall(r'\d+', n.get('bounds', ''))
        if len(b) != 4:
            continue
        x1, y1, x2, y2 = map(int, b)
        out.append({
            'text': n.get('text', ''), 'desc': n.get('content-desc', ''),
            'click': n.get('clickable') == 'true', 'cls': n.get('class', '').split('.')[-1],
            'b': (x1, y1, x2, y2), 'pkg': n.get('package', ''),
            'en': n.get('enabled') == 'true', 'sel': n.get('selected') == 'true',
            'chk': n.get('checked') == 'true', 'foc': n.get('focused') == 'true',
        })
    return out


def ui(filt=None, onlyclick=False):
    for n in nodes(dump()):
        label = n['text'] or n['desc']
        if not label and not n['click']:
            continue
        if onlyclick and not n['click']:
            continue
        if filt and filt.lower() not in (n['text'] + ' ' + n['desc']).lower():
            continue
        x1, y1, x2, y2 = n['b']
        flags = ''.join([
            'C' if n['click'] else '-', 'S' if n['sel'] else '', 'K' if n['chk'] else '',
            'F' if n['foc'] else '', '' if n['en'] else '!dis'])
        w, h = (x2 - x1) / 2.625, (y2 - y1) / 2.625
        t = n['text'].replace('\n', '⏎')
        d = n['desc'].replace('\n', '⏎')
        print(f"[{flags}] {n['cls'][:14]:14} ({(x1+x2)//2},{(y1+y2)//2}) {w:.0f}x{h:.0f}dp  t={t!r}" + (f" d={d!r}" if d else ''))


def tap(text, idx=0, exact=False):
    ns = nodes(dump())
    m = [n for n in ns if (text == n['text'] or text == n['desc'])]
    if not m and not exact:
        m = [n for n in ns if text.lower() in (n['text'] + ' ' + n['desc']).lower()]
    if not m:
        raise SystemExit(f'bulunamadı: {text}')
    n = m[idx]
    x1, y1, x2, y2 = n['b']
    x, y = (x1 + x2) // 2, (y1 + y2) // 2
    adb('shell', 'input', 'tap', str(x), str(y))
    print(f'tap {text!r} @ ({x},{y}) [{len(m)} eşleşme]')


def logs():
    out = adb('logcat', '-d', '-v', 'time', 'AndroidRuntime:E', 'ReactNativeJS:W', 'ReactNative:E', 'unknown:E', '*:F', '*:S')
    lines = [l for l in out.splitlines() if l.strip() and not l.startswith('---------')]
    print('\n'.join(l[:400] for l in lines[-60:]) or '(temiz)')


if __name__ == '__main__':
    c = sys.argv[1]
    a = sys.argv[2:]
    if c == 'shot':
        shot(a[0], float(a[1]) if len(a) > 1 else 0.5)
    elif c == 'ui':
        ui(a[0] if a else None)
    elif c == 'uic':
        ui(a[0] if a else None, onlyclick=True)
    elif c == 'tap':
        tap(a[0], int(a[1]) if len(a) > 1 else 0)
    elif c == 'xy':
        adb('shell', 'input', 'tap', a[0], a[1])
    elif c == 'logs':
        logs()
    elif c == 'key':
        adb('shell', 'input', 'keyevent', a[0])
    elif c == 'text':
        adb('shell', 'input', 'text', a[0])
    elif c == 'swipe':
        adb('shell', 'input', 'swipe', *a)
    elif c == 'front':
        print(adb('shell', 'dumpsys', 'activity', 'activities').split('topResumedActivity')[1][:160] if 'topResumedActivity' in adb('shell', 'dumpsys', 'activity', 'activities') else '?')
