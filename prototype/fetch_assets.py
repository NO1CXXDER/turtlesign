from urllib.request import urlopen, Request
from urllib.parse import urlencode
from pathlib import Path
import json, re, time, subprocess
root=Path(__file__).parent
base='https://commons.wikimedia.org/w/api.php?'
def api(params):
    return json.loads(subprocess.check_output(['curl','-f','-sS','-L','--max-time','35',base+urlencode(dict(params,format='json'))]))
titles=['YakPharmacy.jpg','부평우체국 간판.jpg','진양호동물원 간판.jpg','서울역 간판 2024.jpg','입구 (1).jpg','COVID19 South Korea pharmacy with sold out sign.jpg','Seoul-Insadong-A restaurant entrance-03.jpg','KOCIS Korea Malbok Samgyetang 01 (9493375752).jpg','Starbucks cafe.jpg','보성체육공원 자전거 보관소.jpg']
result=api({'action':'query','prop':'imageinfo','iiprop':'url|extmetadata','titles':'|'.join('File:'+t for t in titles)})
records=[]
for i,p in enumerate(result['query']['pages'].values()):
    if 'imageinfo' not in p: print('MISSING',p['title']); continue
    info=p['imageinfo'][0]; meta=info['extmetadata']; strip=lambda k:re.sub('<[^>]+>','',meta.get(k,{}).get('value',''))
    filename=f'photo-{len(records):02d}.jpg'
    data=subprocess.check_output(['curl','-f','-sS','-L','--max-time','40',info['url']])
    (root/'assets'/filename).write_bytes(data)
    r={'title':p['title'],'file':filename,'source':info['descriptionurl'],'original':info['url'],'author':strip('Artist'),'license':strip('LicenseShortName'),'licenseUrl':strip('LicenseUrl'),'description':strip('ImageDescription')}
    records.append(r)
    print(filename,p['title'],r['author'],r['license'],len(data),flush=True)
(root/'assets'/'sources.json').write_text(json.dumps(records,ensure_ascii=False,indent=2))
