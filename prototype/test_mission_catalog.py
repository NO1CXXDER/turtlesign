"""Reject broken scenario content before it can enter generated builds."""
import copy
import unittest
from pathlib import Path
from content_catalog import load_pack
from mission_catalog import load_missions, validate_missions

class MissionContractTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        root = Path(__file__).parent
        cls.pack = load_pack(root)
        cls.data = load_missions(root, cls.pack)

    def test_authored_package(self):
        mission = self.data['missions'][0]
        self.assertEqual(len(mission['steps']), 5)
        self.assertTrue(mission['published'])
        self.assertEqual(mission['access'], 'basic')

    def test_shopping_mission_and_photos(self):
        mission = next(m for m in self.data['missions'] if m['id'] == 'beauty-shopping')
        self.assertEqual(len(mission['steps']), 6)
        self.assertEqual(mission['access'], 'pass')
        self.assertTrue(mission['published'])
        self.assertEqual(mission['steps'][-1]['expressionId'], 'exp_061')
        for step in mission['steps']:
            self.assertIn(step['imageId'], ['photo-26.jpg','photo-27.jpg','photo-28.jpg','photo-29.jpg'])

    def test_session_expansion(self):
        rows={m['id']:m for m in self.data['missions']}
        self.assertEqual(len(rows),7)
        self.assertEqual(sum(len(m['steps']) for m in rows.values()),38)
        for name,count,category,access in [('train-ticket-trip',6,'travel','pass'),('cafe-ordering',5,'food','pass'),('everyday-stops',5,'daily','basic'),('restaurant-ordering',5,'food','pass')]:
            self.assertEqual((len(rows[name]['steps']),rows[name]['category'],rows[name]['access']),(count,category,access))

    def test_connected_journey_chapters(self):
        mission=next(m for m in self.data['missions'] if m['id']=='arrival-to-neighborhood')
        self.assertEqual([s['chapterId'] for s in mission['steps']],['airport','airport','rail','rail','stay','stay'])
        broken=copy.deepcopy(self.data)
        broken['missions'][-1]['steps'][0]['chapterId']='stay'
        with self.assertRaises(ValueError): validate_missions(broken,self.pack)
        broken=copy.deepcopy(self.data)
        del broken['missions'][-1]['chapters'][0]['title']['ja']
        with self.assertRaises(ValueError): validate_missions(broken,self.pack)

    def test_rejects_broken_content(self):
        def wrong_category(m): m['category']='unknown'
        def wrong_bundle(m): m['sourceBundleIds']=['missing']
        def missing_locale(m): del m['steps'][0]['hint']['zh-HK']
        def wrong_answer(m): m['steps'][0]['correctOptionId'] = 'missing'
        def wrong_photo(m): m['steps'][0]['imageId'] = 'photo-21.jpg'
        def wrong_crop(m): m['steps'][0]['target'] = [.95,0,.2,.1]
        def broken_path(m): m['steps'][1]['checkpoint']['from'] = 0
        def duplicate_choice(m): m['steps'][0]['options'][1]['text'] = m['steps'][0]['options'][0]['text'].copy()
        def missing_prerequisite(m): m['prerequisites'] = ['missing']
        def published_draft(m): m.update(status='draft',published=True)
        for mutate in [wrong_category,wrong_bundle,missing_locale,wrong_answer,wrong_photo,wrong_crop,broken_path,duplicate_choice,missing_prerequisite,published_draft]:
            with self.subTest(case=mutate.__name__):
                data=copy.deepcopy(self.data);mutate(data['missions'][0])
                with self.assertRaises(ValueError): validate_missions(data,self.pack)

if __name__ == '__main__': unittest.main()
