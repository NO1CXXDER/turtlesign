from pathlib import Path
import json, base64
from PIL import Image
root=Path(__file__).parent
from content_catalog import load_pack
from typecast_assets import attach_typecast_audio
from mission_catalog import load_missions

pack=load_pack(root)
pack['missionCatalog']=load_missions(root,pack)
mission_images={s['imageId'] for m in pack['missionCatalog']['missions'] for s in m['steps']}
for photo in pack['photos']:
    if photo['file'] in mission_images:
        photo['width'],photo['height']=Image.open(root/'assets'/photo['file'].replace('.jpg','-web.jpg')).size
audio_count=attach_typecast_audio(root,pack)
photos,cards,bundles=pack['photos'],pack['cards'],pack['bundles']
html=(root/'template.html').read_text().replace('__CSS__',(root/'styles.css').read_text()).replace('__CONTENT__',json.dumps(pack,ensure_ascii=False).replace('</','<\\/')).replace('__JS__',(root/'i18n.js').read_text().replace('__LOCALES__',(root/'locales.json').read_text())+'\n'+(root/'travel.js').read_text()+'\n'+(root/'missions.js').read_text()+'\n'+(root/'state-validation.js').read_text()+'\n'+(root/'app.js').read_text())
logo='data:image/png;base64,'+base64.b64encode((root/'assets/nubigo-logo.png').read_bytes()).decode()
favicon='data:image/png;base64,'+base64.b64encode((root/'assets/nubigo-favicon.png').read_bytes()).decode()
html=html.replace('__APP_LOGO__',logo).replace('__APP_FAVICON__',favicon)
mascot='data:image/png;base64,'+base64.b64encode((root/'assets/turtle-mascot-v1.png').read_bytes()).decode()
html=html.replace('__TURTLE_MASCOT__',mascot).replace('__PHOTO_COUNT__',str(len(photos))).replace('__CARD_COUNT__',str(len(cards))).replace('__APP_VERSION__',pack['appVersion'])
(root.parent/'design.html').write_text(html)
(root/'assets/content.json').write_text(json.dumps([{k:v for k,v in c.items() if k not in ('photo','audio')} for c in cards],ensure_ascii=False,indent=2))
print(f'design.html built: {len(html.encode())/1024/1024:.2f} MB, {len(cards)} expressions, {len(photos)} embedded photos')

print(f'Typecast audio bundled: {audio_count}/{len(cards)} expressions')
