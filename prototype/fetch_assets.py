"""Append Commons photos without changing existing photo indices or files."""
from pathlib import Path
from urllib.parse import urlencode
import argparse
import json
import os
import re
import subprocess
import tempfile

ASSETS = Path(__file__).parent / 'assets'
API = 'https://commons.wikimedia.org/w/api.php?'


def fetch_bytes(url):
    return subprocess.check_output(['curl', '-f', '-sS', '-L', '--max-time', '45', url])


def metadata(title, width):
    title = title if title.startswith('File:') else 'File:' + title
    data = json.loads(fetch_bytes(API + urlencode(dict(action='query', format='json', prop='imageinfo', iiprop='url|extmetadata', iiurlwidth=width, titles=title))))
    pages = list(data['query']['pages'].values())
    if len(pages) != 1 or 'imageinfo' not in pages[0]:
        raise ValueError('Commons photo not found: ' + title)
    page = pages[0]
    info = page['imageinfo'][0]
    meta = info.get('extmetadata', {})
    def field(key):
        return re.sub('<[^>]+>', '', meta.get(key, {}).get('value', ''))
    record = dict(title=page['title'], source=info['descriptionurl'], original=info['url'], author=field('Artist'), license=field('LicenseShortName'), licenseUrl=field('LicenseUrl'), description=field('ImageDescription'))
    if not record['author'] or not record['license']:
        raise ValueError('Missing author or license: ' + title)
    return record, info.get('thumburl', info['url'])


def read_catalog(folder):
    rows = json.loads((folder / 'sources.json').read_text())
    files = [r['file'] for r in rows]
    if len(files) != len(set(files)) or len({r['title'] for r in rows}) != len(rows):
        raise ValueError('Duplicate photo identity')
    for r in rows:
        if Path(r['file']).name != r['file'] or not r['file'].endswith('.jpg'):
            raise ValueError('Invalid photo filename')
        if not (folder / r['file'].replace('.jpg', '-web.jpg')).is_file():
            raise ValueError('Missing optimized photo: ' + r['file'])
    return rows


def atomic_write(path, data):
    fd, temporary = tempfile.mkstemp(dir=path.parent, prefix='.photo-import-')
    try:
        with os.fdopen(fd, 'wb') as out:
            out.write(data)
        os.replace(temporary, path)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def add_photo(folder, title, width=2000):
    rows = read_catalog(folder)
    title = title if title.startswith('File:') else 'File:' + title
    existing = next((r for r in rows if r['title'] == title), None)
    if existing:
        return existing  # An idempotent rerun never replaces curated metadata or high-resolution files.
    record, url = metadata(title, width)
    existing = next((r for r in rows if r['title'] == record['title'] or r['original'] == record['original']), None)
    if existing:
        return existing
    index = max([int(re.fullmatch(r'photo-(\d+)\.jpg', r['file'])[1]) for r in rows] + [-1]) + 1
    record['file'] = f'photo-{index:02d}.jpg'
    image = folder / f'photo-{index:02d}-web.jpg'
    if image.exists():
        raise ValueError('Uncatalogued file exists: ' + str(image))
    data = fetch_bytes(url)
    if not data.startswith(b'\xff\xd8'):
        raise ValueError('Expected a JPEG photo')
    atomic_write(image, data)
    try:
        atomic_write(folder / 'sources.json', (json.dumps(rows + [record], ensure_ascii=False, indent=2) + '\n').encode())
    except Exception:
        image.unlink()
        raise
    return record


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--add-title', help='Commons File title; append one photo. Existing titles are unchanged.')
    parser.add_argument('--width', type=int, default=2000)
    args = parser.parse_args()
    if not 320 <= args.width <= 4000:
        parser.error('--width must be between 320 and 4000')
    if args.add_title:
        print(json.dumps(add_photo(ASSETS, args.add_title, args.width), ensure_ascii=False, indent=2))
    else:
        print(f'Validated {len(read_catalog(ASSETS))} photos. No downloads or changes.')
