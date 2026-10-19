import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import fetch_assets as assets


class PhotoImportTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.folder = Path(self.temp.name)
        self.rows = [dict(file='photo-11.jpg', title='File:Existing.jpg', original='original', targetNote='curated')]
        (self.folder / 'sources.json').write_text(json.dumps(self.rows))
        (self.folder / 'photo-11-web.jpg').write_bytes(b'original high-resolution photo')

    def test_existing_is_unchanged_without_network(self):
        before = (self.folder / 'sources.json').read_bytes()
        with patch.object(assets, 'metadata', side_effect=AssertionError('network')):
            self.assertEqual(assets.add_photo(self.folder, 'Existing.jpg'), self.rows[0])
        self.assertEqual(before, (self.folder / 'sources.json').read_bytes())
        self.assertEqual((self.folder / 'photo-11-web.jpg').read_bytes(), b'original high-resolution photo')

    def test_append_preserves_order_metadata_and_rerun(self):
        record = dict(title='File:New.jpg', original='new-original')
        with patch.object(assets, 'metadata', return_value=(record, 'url')), patch.object(assets, 'fetch_bytes', return_value=b'\xff\xd8new-photo'):
            result = assets.add_photo(self.folder, 'New.jpg')
        rows = assets.read_catalog(self.folder)
        self.assertEqual(rows[0], self.rows[0])
        self.assertEqual(result['file'], 'photo-12.jpg')
        self.assertEqual(len(rows), 2)
        with patch.object(assets, 'metadata', side_effect=AssertionError('network')):
            assets.add_photo(self.folder, 'New.jpg')
        self.assertEqual(assets.read_catalog(self.folder), rows)

    def test_download_failure_does_not_mutate(self):
        before = (self.folder / 'sources.json').read_bytes()
        with patch.object(assets, 'metadata', return_value=(dict(title='File:New.jpg', original='new'), 'url')), patch.object(assets, 'fetch_bytes', side_effect=RuntimeError('offline')):
            with self.assertRaises(RuntimeError):
                assets.add_photo(self.folder, 'New.jpg')
        self.assertEqual(before, (self.folder / 'sources.json').read_bytes())
        self.assertFalse((self.folder / 'photo-12-web.jpg').exists())

    def test_manifest_failure_removes_staged_photo(self):
        write = assets.atomic_write
        def fail_manifest(path, data):
            if path.name == 'sources.json':
                raise OSError('disk full')
            write(path, data)
        with patch.object(assets, 'metadata', return_value=(dict(title='File:New.jpg', original='new'), 'url')), patch.object(assets, 'fetch_bytes', return_value=b'\xff\xd8photo'), patch.object(assets, 'atomic_write', side_effect=fail_manifest):
            with self.assertRaises(OSError):
                assets.add_photo(self.folder, 'New.jpg')
        self.assertEqual(assets.read_catalog(self.folder), self.rows)
        self.assertFalse((self.folder / 'photo-12-web.jpg').exists())


if __name__ == '__main__':
    unittest.main()
