import copy
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

from content_catalog import load_pack, validate_catalog

ROOT = Path(__file__).parent


class ContentCatalogTests(unittest.TestCase):
    def setUp(self):
        self.catalog = json.loads((ROOT / 'content/catalog.json').read_text())
        self.photos = json.loads((ROOT / 'assets/sources.json').read_text())

    def test_current_content_and_stable_identity_after_reordering(self):
        before = load_pack(ROOT)
        with tempfile.TemporaryDirectory() as folder:
            project = Path(folder)
            proto = project / 'prototype'
            (proto / 'content').mkdir(parents=True)
            (proto / 'assets').symlink_to((ROOT / 'assets').resolve(), target_is_directory=True)
            shutil.copyfile(ROOT.parent / 'package.json', project / 'package.json')
            self.catalog['cards'].reverse()
            self.catalog['bundles'].reverse()
            (proto / 'content/catalog.json').write_text(json.dumps(self.catalog))
            after = load_pack(proto)
        self.assertEqual({c['id']: c for c in before['cards']}, {c['id']: c for c in after['cards']})
        self.assertEqual({b['id']: b for b in before['bundles']}, {b['id']: b for b in after['bundles']})
        self.assertEqual(len(after['cards']), 81)
        self.assertEqual(after['appVersion'], json.loads((ROOT.parent / 'package.json').read_text())['version'])

    def test_invalid_content_is_rejected(self):
        mutations = {
            'duplicate card ID': lambda c: c['cards'].append(copy.deepcopy(c['cards'][0])),
            'missing meaning': lambda c: c['cards'][0].update(english=''),
            'unknown variant photo': lambda c: c['cards'][5]['variants'][0].update(imageId='photo-999.jpg'),
            'overflow variant target': lambda c: c['cards'][5]['variants'][0].update(target=[0,0,2,1]),
            'duplicate variant photo': lambda c: c['cards'][5]['variants'].append(copy.deepcopy(c['cards'][5]['variants'][0])),
            'empty variant context': lambda c: c['cards'][13]['variants'][0].update(context=''),
            'unknown photo': lambda c: c['cards'][0].update(imageId='photo-999.jpg'),
            'negative target': lambda c: c['cards'][0].update(target=[-.1, 0, .2, .2]),
            'overflow target': lambda c: c['cards'][0].update(target=[.9, 0, .2, .2]),
            'zero target': lambda c: c['cards'][0].update(target=[0, 0, 0, .2]),
            'nonfinite target': lambda c: c['cards'][0].update(target=[float('nan'), 0, .2, .2]),
            'boolean target': lambda c: c['cards'][0].update(target=[True, 0, .2, .2]),
            'unknown pack expression': lambda c: c['bundles'][0]['expressions'].append('exp_999'),
            'duplicate pack expression': lambda c: c['bundles'][0]['expressions'].append(c['bundles'][0]['expressions'][0]),
            'unknown cover': lambda c: c['bundles'][0].update(coverImageId='photo-999.jpg'),
            'unknown category': lambda c: c['bundles'][0].update(category='unknown'),
            'missing category': lambda c: c['bundles'][0].pop('category'),
            'duplicate pack ID': lambda c: c['bundles'].append(copy.deepcopy(c['bundles'][0])),
            'uncovered card': lambda c: c['cards'].append(dict(c['cards'][0], id='exp_999')),
        }
        for label, mutate in mutations.items():
            with self.subTest(label=label):
                catalog = copy.deepcopy(self.catalog)
                mutate(catalog)
                with self.assertRaises(ValueError):
                    validate_catalog(catalog, self.photos, ROOT / 'assets')

    def test_photo_identity_file_and_attribution_checks(self):
        for label, change in [
            ('missing file', lambda p: p[0].update(file='photo-999.jpg')),
            ('missing author', lambda p: p[0].update(author='')),
            ('missing license', lambda p: p[0].update(license='')),
            ('missing license URL', lambda p: p[0].update(licenseUrl='')),
            ('duplicate photo', lambda p: p.append(copy.deepcopy(p[0]))),
        ]:
            with self.subTest(label=label):
                photos = copy.deepcopy(self.photos)
                change(photos)
                with self.assertRaises(ValueError):
                    validate_catalog(self.catalog, photos, ROOT / 'assets')

    def test_failed_build_preserves_previous_output(self):
        with tempfile.TemporaryDirectory() as folder:
            project = Path(folder)
            proto = project / 'prototype'
            (proto / 'content').mkdir(parents=True)
            asset_dir = proto / 'assets'
            asset_dir.mkdir()
            for file in (ROOT / 'assets').iterdir():
                if file.is_file() and file.name != 'content.json':
                    (asset_dir / file.name).symlink_to(file.resolve())
            for file in ['build.py', 'content_catalog.py', 'typecast_assets.py', 'mission_catalog.py', 'template.html', 'styles.css', 'app.js']:
                shutil.copyfile(ROOT / file, proto / file)
            shutil.copyfile(ROOT.parent / 'package.json', project / 'package.json')
            self.catalog['cards'][0]['target'] = [0, 0, 2, 2]
            (proto / 'content/catalog.json').write_text(json.dumps(self.catalog))
            output = project / 'design.html'
            output.write_text('previous-good-build')
            generated = asset_dir / 'content.json'
            generated.write_text('previous-good-content')
            result = subprocess.run([sys.executable, str(proto / 'build.py')], capture_output=True, text=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn('Target out of bounds', result.stderr)
            self.assertEqual(output.read_text(), 'previous-good-build')
            self.assertEqual(generated.read_text(), 'previous-good-content')


if __name__ == '__main__':
    unittest.main()
