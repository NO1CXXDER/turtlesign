from pathlib import Path
import json, base64
root=Path(__file__).parent
photos=json.loads((root/'assets/sources.json').read_text())
for p in photos:
    p['data']='data:image/jpeg;base64,'+base64.b64encode((root/'assets'/p['file'].replace('.jpg','-web.jpg')).read_bytes()).decode()
rows=[
('약국','Pharmacy','A place to buy medicine. Look for this word on pharmacy signs.','Everyday services',4,[.50,.16,.08,.43],'Red and white lettering on a glass-fronted shop.'),
('품절','Sold out','An item is no longer available. This notice was photographed in 2020.','Shops',0,[.16,.15,.22,.38],'A printed notice on a glass door beside vertical lettering.'),
('커피','Coffee','A familiar word to look for when you want a cup of coffee.','Food & drink',3,[.51,.02,.22,.115],'A shop entrance with illuminated Korean lettering.'),
('자전거 보관소','Bicycle parking','A designated place to leave your bicycle.','Travel & stays',5,[.48,.46,.4,.052],'A small roofed area with a blue sign.'),
('우체국','Post office','A place to send letters and parcels. This sign includes a place name.','Everyday services',6,[.834,.58,.032,.11],'A public building with a tall red and white sign.'),
('역','Station','This word appears at the end of many station names, such as 서울역.','Travel & stays',7,[.49,.315,.084,.075],'Large Korean letters near the top of a public building.'),
('동물원','Zoo','A place where you can see animals. The other letters are the zoo’s name.','Travel & stays',9,[.445,.61,.41,.19],'A wooden entrance sign with animal illustrations.'),
('약','Medicine','This single character is often displayed outside a pharmacy.','Shops',4,[.7,.05,.23,.3],'Large red Korean lettering on a glass storefront.'),
('정식','Set meal','A meal served with several dishes together. Try zooming in on the yellow sign.','Food & drink',2,[.40,.449,.035,.034],'An alley lined with wooden buildings and vertical signs.'),
('환영합니다','Welcome','A friendly greeting that welcomes visitors to a place.','Everyday services',8,[.57,.39,.38,.2],'Two lines of large Korean lettering on a stone-filled wall.'),
('출구','Exit','An exit leading outside. This photo shows an airport-area rail station exit, not terminal arrivals.','Airport arrival',11,[.498,.605,.025,.02],'A yellow exit label on an airport cargo terminal station sign.'),
('공항','Airport','The airport part of 인천공항, the Korean name of Incheon Airport.','Airport arrival',10,[.445,.10,.143,.16],'An airport station sign naming Incheon Airport Terminal 2.'),
('터미널','Terminal','A terminal building. The number before this word identifies the terminal.','Airport arrival',10,[.71,.12,.14,.16],'A terminal number and Korean lettering on an airport station sign.'),
('서울역','Seoul Station','The name of Seoul Station, a destination shown on this airport train sign.','Getting to your stay',10,[.48,.76,.14,.12],'The Seoul Station destination shown beside a direction arrow.'),
('공항버스','Airport bus','A bus serving the airport. This historical photo also includes a 2020 service notice; it is not current travel advice.','Getting to your stay',12,[.15,.18,.325,.066],'An airport bus stop sign above a historical service notice.'),
('환승','Transfer','Follow this sign when changing to a connecting flight. This photo shows an airport transfer sign.','Airport arrival',13,[.774,.389,.029,.024],'White Korean lettering below Transfer on a green overhead sign.'),
('타는 곳','Boarding point','The place to board a vehicle. On this sign it identifies where to board the airport bus. The dated notice below is historical.','Airport arrival',12,[.52,.178,.31,.065],'Large Korean lettering after 공항버스 on a bus stop sign.'),
]
cards=[]
for i,(ko,en,ctx,cat,photo,target,alt) in enumerate(rows):
    cards.append(dict(id=f'exp_{i+1:03}',korean=ko,english=en,context=ctx,category=cat,photoIndex=photo,imageId=photos[photo]['file'],target=target,alt=alt))
bundles=[
 dict(id='airport',title='Airport arrival',subtitle='Find your way after landing.',goal='Recognize airport, terminal, exit, transfer and bus boarding signs.',cover=10,expressions=['exp_012','exp_016','exp_011','exp_015','exp_013','exp_017'],icon='plane',color='blue'),
 dict(id='getting-around',title='Getting to your stay',subtitle='Read the signs on your way into the city.',goal='Recognize station names and airport bus signs.',cover=7,expressions=['exp_006','exp_014','exp_015'],icon='train',color='green'),
 dict(id='first-meal',title='Your first meal',subtitle='Spot a set meal and a coffee stop.',goal='Recognize set-meal and coffee signs.',cover=2,expressions=['exp_009','exp_003'],icon='bowl',color='amber'),
]
pack=dict(photos=photos,cards=cards,bundles=bundles)
html=(root/'template.html').read_text().replace('__CSS__',(root/'styles.css').read_text()).replace('__CONTENT__',json.dumps(pack,ensure_ascii=False).replace('</','<\\/')).replace('__JS__',(root/'app.js').read_text())
logo='data:image/svg+xml;base64,'+base64.b64encode((root/'assets/turtle-logo.svg').read_bytes()).decode()
html=html.replace('__TURTLE_LOGO__',logo)
mascot='data:image/png;base64,'+base64.b64encode((root/'assets/turtle-mascot-v1.png').read_bytes()).decode()
html=html.replace('__TURTLE_MASCOT__',mascot).replace('__PHOTO_COUNT__',str(len(photos))).replace('__CARD_COUNT__',str(len(cards)))
(root.parent/'design.html').write_text(html)
(root/'assets/content.json').write_text(json.dumps([{k:v for k,v in c.items() if k!='photo'} for c in cards],ensure_ascii=False,indent=2))
print(f'design.html built: {len(html.encode())/1024/1024:.2f} MB, {len(cards)} expressions, {len(photos)} embedded photos')
