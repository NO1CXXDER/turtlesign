"""Build a standalone content-review page; never writes user learning state."""
import json
from pathlib import Path
from PIL import Image
from content_catalog import load_pack
from mission_catalog import load_missions
root=Path(__file__).parent
pack=load_pack(root);data=load_missions(root,pack)
used={s['imageId'] for m in data['missions'] for s in m['steps']}
photos={p['file']:p for p in pack['photos'] if p['file'] in used}
for photo in photos.values():
    photo['width'],photo['height']=Image.open(root/'assets'/photo['file'].replace('.jpg','-web.jpg')).size
payload=json.dumps({'catalog':data,'photos':photos},ensure_ascii=False).replace('</','<\\/')
(root/'mission-preview.html').write_text((root/'mission-preview-template.html').read_text().replace('__MISSION_DATA__',payload))
print('Mission content preview built: prototype/mission-preview.html')
