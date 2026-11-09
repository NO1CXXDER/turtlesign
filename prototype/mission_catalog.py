"""Validate scenario content before embedding it in the app or review sheet."""
import json
import math
from pathlib import Path
LOCALES = ['en', 'ja', 'zh-CN', 'zh-TW', 'zh-HK']

def validate_missions(data, pack):
    def check(ok, message):
        if not ok: raise ValueError(message)
    def translations(value, label):
        check(isinstance(value, dict) and set(value) == set(LOCALES), f'{label}: locales')
        check(all(isinstance(v,str) and v.strip() for v in value.values()), f'{label}: text')
    check(data.get('schemaVersion') == 1 and data.get('locales') == LOCALES, 'Mission schema/locales')
    check(isinstance(data.get('missions'),list) and data['missions'], 'Missing missions')
    cards={c['id']:c for c in pack['cards']}; photos={p['file']:p for p in pack['photos']}; ids=set(); bundle_ids={b['id'] for b in pack['bundles']}
    for m in data['missions']:
        check(isinstance(m.get('id'),str) and m['id'] not in ids, 'Duplicate mission');ids.add(m['id'])
        check(m.get('status') in ['draft','content-ready'] and type(m.get('published')) is bool,'Publication state')
        check(not m['published'] or m['status']=='content-ready','Draft published')
        check(m.get('access') in ['basic','pass'] and type(m.get('essential')) is bool,'Access metadata')
        check(m.get('category') in ['travel','food','daily','shopping','sightseeing'],'Mission category')
        links=m.get('sourceBundleIds');check(isinstance(links,list) and links and len(links)==len(set(links)) and all(b in bundle_ids for b in links),'Mission bundle links')
        check(type(m.get('estimatedMinutes')) is int and m['estimatedMinutes']>0,'Duration')
        check(isinstance(m.get('prerequisites'),list),'Prerequisites')
        for key in ['title','goal','scopeNote','completion']:translations(m.get(key),key)
        check(isinstance(m.get('steps'),list) and len(m['steps'])>=1,'Steps')
        if 'chapters' in m:
            chapters=m['chapters'];check(isinstance(chapters,list) and 1<=len(chapters)<=6,'Journey chapters')
            chapter_ids=[c.get('id') for c in chapters];check(all(chapter_ids) and len(set(chapter_ids))==len(chapter_ids),'Chapter IDs')
            for c in chapters:translations(c.get('title'),'Chapter title')
            sequence=[s.get('chapterId') for s in m['steps']];check(all(c in chapter_ids for c in sequence),'Unknown chapter')
            positions=[chapter_ids.index(c) for c in sequence];check(positions==sorted(positions) and set(sequence)==set(chapter_ids),'Chapter sequence')
        steps=set()
        for index,s in enumerate(m['steps']):
            check(s.get('id') and s['id'] not in steps,'Step ID');steps.add(s['id'])
            check(s.get('expressionId') in cards,'Unknown expression');c=cards[s['expressionId']]
            check(s.get('imageId') in photos and s['imageId'] in [c['imageId']]+[v['imageId'] for v in c.get('variants',[])],'Photo/expression mismatch')
            target=s.get('target');check(isinstance(target,list) and len(target)==4 and all(type(x) in (float,int) and math.isfinite(x) for x in target),'Target')
            x,y,w,h=target;check(x>=0 and y>=0 and w>0 and h>0 and x+w<=1 and y+h<=1,'Target bounds')
            check(s.get('checkpoint')=={'from':index,'to':index+1},'Broken checkpoint sequence')
            for key in ['photoContext','situation','question','hint','explanation']:translations(s.get(key),key)
            opts=s.get('options');check(isinstance(opts,list) and len(opts)==3,'Three options required')
            option_ids=[o.get('id') for o in opts];check(all(option_ids) and len(set(option_ids))==3 and s.get('correctOptionId') in option_ids,'Answer IDs')
            for o in opts:translations(o.get('text'),'Option')
            for locale in LOCALES:check(len({o['text'][locale].strip() for o in opts})==3,'Duplicate translated options')
    for m in data['missions']:check(all(x in ids and x!=m['id'] for x in m['prerequisites']),'Invalid prerequisite')
    return data

def load_missions(root,pack):
    return validate_missions(json.loads((Path(root)/'content/missions.json').read_text()),pack)
