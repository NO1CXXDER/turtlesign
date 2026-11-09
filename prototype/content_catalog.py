"""Validate authored content before producing any generated application files."""
import base64
import json
import math
import re
from pathlib import Path


def required_text(row, fields, label):
    for key in fields:
        if not isinstance(row.get(key), str) or not row[key].strip():
            raise ValueError(f'{label}: missing {key}')


def validate_image(row, indices, label):
    required_text(row, ['imageId', 'alt'], label)
    if row['imageId'] not in indices:
        raise ValueError(f'Unknown image for {label}')
    target = row.get('target')
    if not isinstance(target, list) or len(target) != 4 or any(type(n) not in (int, float) or not math.isfinite(n) for n in target):
        raise ValueError(f'Invalid target for {label}')
    x, y, width, height = target
    if x < 0 or y < 0 or width <= 0 or height <= 0 or x + width > 1 or y + height > 1:
        raise ValueError(f'Target out of bounds for {label}')


def validate_catalog(catalog, photos, assets):
    if catalog.get('schemaVersion') != 1:
        raise ValueError('Unsupported content schemaVersion')
    required_text(catalog, ['version'], 'Content catalog')
    if not re.fullmatch(r'\d+\.\d+(?:\.\d+)?', catalog['version']):
        raise ValueError('Invalid content version')
    if not isinstance(photos, list) or not photos:
        raise ValueError('Missing photos')
    photo_indices = {}
    titles = set()
    for index, photo in enumerate(photos):
        if not isinstance(photo, dict):
            raise ValueError('Invalid photo')
        required_text(photo, ['file', 'title', 'source', 'author', 'license'], 'Photo')
        name = photo['file']
        if not re.fullmatch(r'photo-\d+\.jpg', name) or name in photo_indices or photo['title'] in titles:
            raise ValueError(f'Duplicate or invalid photo identity: {name}')
        if not photo['source'].startswith('https://'):
            raise ValueError(f'Invalid photo source: {name}')
        if photo['license'] != 'Public domain' and not photo.get('licenseUrl', '').startswith(('https://', 'http://')):
            raise ValueError(f'Missing license link: {name}')
        image = assets / name.replace('.jpg', '-web.jpg')
        if not image.is_file() or not image.read_bytes().startswith(b'\xff\xd8'):
            raise ValueError(f'Missing or invalid JPEG: {name}')
        photo_indices[name] = index
        titles.add(photo['title'])
    if not isinstance(catalog.get('cards'), list) or not catalog['cards']:
        raise ValueError('Missing expression cards')
    ids = set()
    for card in catalog['cards']:
        if not isinstance(card, dict):
            raise ValueError('Invalid expression card')
        required_text(card, ['id', 'korean', 'english', 'context', 'category', 'imageId', 'alt'], 'Expression')
        cid = card['id']
        if not re.fullmatch(r'exp_\d{3,}', cid) or cid in ids:
            raise ValueError(f'Duplicate or invalid expression ID: {cid}')
        ids.add(cid)
        validate_image(card, photo_indices, cid)
        variants = card.get('variants', [])
        if not isinstance(variants, list):
            raise ValueError(f'Invalid variants for {cid}')
        image_ids = {card['imageId']}
        for variant in variants:
            if not isinstance(variant, dict):
                raise ValueError(f'Invalid variant for {cid}')
            validate_image(variant, photo_indices, cid)
            if variant['imageId'] in image_ids:
                raise ValueError(f'Duplicate image variant for {cid}')
            image_ids.add(variant['imageId'])
            if 'context' in variant:
                required_text(variant, ['context'], cid)
    if not isinstance(catalog.get('bundles'), list) or not catalog['bundles']:
        raise ValueError('Missing learning packs')
    bundle_ids, covered = set(), set()
    for bundle in catalog['bundles']:
        if not isinstance(bundle, dict):
            raise ValueError('Invalid learning pack')
        required_text(bundle, ['id', 'title', 'subtitle', 'goal', 'coverImageId', 'icon', 'color'], 'Learning pack')
        if bundle.get('category') not in {'travel','food','daily','shopping','sightseeing'}:
            raise ValueError('Invalid learning pack category')
        bid = bundle['id']
        if not re.fullmatch(r'[a-z][a-z0-9-]*', bid) or bid in bundle_ids:
            raise ValueError(f'Duplicate or invalid learning pack ID: {bid}')
        bundle_ids.add(bid)
        if bundle['coverImageId'] not in photo_indices:
            raise ValueError(f'Unknown cover image for {bid}')
        expressions = bundle.get('expressions')
        if not isinstance(expressions, list) or not 1 <= len(expressions) <= 10 or any(not isinstance(cid, str) or cid not in ids for cid in expressions):
            raise ValueError(f'Invalid expressions for {bid}')
        if len(set(expressions)) != len(expressions):
            raise ValueError(f'Duplicate expression in {bid}')
        covered.update(expressions)
    if covered != ids:
        raise ValueError('Expressions missing from learning packs: ' + ', '.join(sorted(ids - covered)))
    return photo_indices


def load_pack(root):
    root = Path(root)
    catalog = json.loads((root / 'content/catalog.json').read_text())
    photos = json.loads((root / 'assets/sources.json').read_text())
    indices = validate_catalog(catalog, photos, root / 'assets')
    app_version = json.loads((root.parent / 'package.json').read_text())['version']
    if not isinstance(app_version, str) or not re.fullmatch(r'\d+\.\d+\.\d+', app_version):
        raise ValueError('Invalid application version')
    for photo in photos:
        data = (root / 'assets' / photo['file'].replace('.jpg', '-web.jpg')).read_bytes()
        photo['data'] = 'data:image/jpeg;base64,' + base64.b64encode(data).decode()
    cards = [dict(id=c['id'], korean=c['korean'], english=c['english'], context=c['context'],
                  category=c['category'], photoIndex=indices[c['imageId']], imageId=c['imageId'],
                  target=c['target'], alt=c['alt']) for c in catalog['cards']]
    for source, card in zip(catalog['cards'], cards):
        if source.get('variants'):
            card['variants'] = [dict(v, photoIndex=indices[v['imageId']]) for v in source['variants']]
    bundles = [dict({k: v for k, v in b.items() if k != 'coverImageId'}, cover=indices[b['coverImageId']]) for b in catalog['bundles']]
    return dict(schemaVersion=catalog['schemaVersion'], version=catalog['version'], appVersion=app_version,
                photos=photos, cards=cards, bundles=bundles)
