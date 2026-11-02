"""Export the approved nubigo artwork for web and Android, without redrawing it.

The source includes a white surround outside its rounded tile. Only connected
near-white exterior pixels are removed; cream skin and the white mouth survive.
Android adaptive layers use 64dp artwork on the standard 108dp layer canvas.
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / 'prototype/assets'
RES = ROOT / 'android/app/src/main/res'
BG = '#3BCC10'
SCALES = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}


def pixels(image):
    return image.get_flattened_data() if hasattr(image, 'get_flattened_data') else image.getdata()


def export():
    source = Image.open(ASSETS / 'nubigo-logo-source.png').convert('RGB')
    candidate = Image.new('L', source.size)
    candidate.putdata([255 if min(p) > 225 and max(p) - min(p) < 35 else 0 for p in pixels(source)])
    ImageDraw.floodfill(candidate, (0, 0), 128)
    alpha = candidate.point(lambda v: 0 if v == 128 else 255)
    art = source.convert('RGBA')
    art.putalpha(alpha)
    art = art.crop(alpha.getbbox())
    web = art.resize((512, 512), Image.Resampling.LANCZOS)
    web.save(ASSETS / 'nubigo-logo.png', optimize=True)
    web.resize((64, 64), Image.Resampling.LANCZOS).save(ASSETS / 'nubigo-favicon.png', optimize=True)

    nodpi = RES / 'drawable-nodpi'
    nodpi.mkdir(exist_ok=True)
    web.save(nodpi / 'nubigo_logo.png', optimize=True)
    mono = Image.new('RGBA', web.size, (255, 255, 255, 0))
    mono.putalpha(Image.frombytes('L', web.size, bytes(
        round(max(0, min(1, (130 - max(r, g, b)) / 70)) * a)
        for r, g, b, a in pixels(web)
    )))
    mono.save(nodpi / 'nubigo_monochrome.png', optimize=True)

    for density, scale in SCALES.items():
        folder = RES / f'mipmap-{density}'
        folder.mkdir(exist_ok=True)
        icon = web.resize((round(48 * scale),) * 2, Image.Resampling.LANCZOS)
        icon.save(folder / 'ic_launcher.png', optimize=True)
        icon.save(folder / 'ic_launcher_round.png', optimize=True)
        foreground = Image.new('RGBA', (round(108 * scale),) * 2)
        size = round(64 * scale)
        thumb = web.resize((size, size), Image.Resampling.LANCZOS)
        pos = (foreground.width - size) // 2
        foreground.alpha_composite(thumb, (pos, pos))
        foreground.save(folder / 'ic_launcher_foreground.png', optimize=True)

    # Density PNGs are the pre-26 fallback; obsolete anydpi turtle vectors shadowed them.
    for name in ['ic_launcher.xml', 'ic_launcher_round.xml']:
        (RES / 'mipmap-anydpi' / name).unlink(missing_ok=True)
    for existing in RES.glob('drawable*/splash.png'):
        existing.unlink()
    (RES / 'drawable/splash.xml').write_text('''<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:drawable="@android:color/white"/>
    <item android:width="168dp" android:height="168dp" android:gravity="center" android:drawable="@drawable/nubigo_logo"/>
</layer-list>
''')
    inset = '''<inset xmlns:android="http://schemas.android.com/apk/res/android" android:drawable="@drawable/{asset}" android:inset="20.37037%"/>
'''
    (RES / 'drawable/nubigo_adaptive_foreground.xml').write_text(inset.format(asset='nubigo_logo'))
    (RES / 'drawable/nubigo_monochrome_foreground.xml').write_text(inset.format(asset='nubigo_monochrome'))
    (RES / 'drawable-v24/ic_launcher_foreground.xml').write_text(inset.format(asset='nubigo_logo'))
    (RES / 'drawable/ic_launcher_background.xml').write_text(f'''<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><solid android:color="{BG}"/></shape>
''')
    (RES / 'values/ic_launcher_background.xml').write_text(f'<resources><color name="ic_launcher_background">{BG}</color><color name="nubigo_background">{BG}</color></resources>\n')
    for version in ['v26', 'v33']:
        folder = RES / f'mipmap-anydpi-{version}'
        folder.mkdir(exist_ok=True)
        adaptive = '''<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/nubigo_background"/>
    <foreground android:drawable="@drawable/nubigo_adaptive_foreground"/>
'''
        if version == 'v33':
            adaptive += '    <monochrome android:drawable="@drawable/nubigo_monochrome_foreground"/>\n'
        adaptive += '</adaptive-icon>\n'
        for name in ['ic_launcher.xml', 'ic_launcher_round.xml']:
            (folder / name).write_text(adaptive)
    print('nubigo: approved original retained; web/favicon, 5 Android densities, adaptive/themed icon and legacy splash exported.')


if __name__ == '__main__':
    export()
