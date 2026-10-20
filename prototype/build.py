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
('화장실', 'Restroom', 'Look for this word when you need a toilet. The symbols show facilities for women and men.', 'Everyday essentials', 14, [0.01, 0.08, 0.68, 0.9], 'White Korean letters and yellow restroom symbols on a green sign.'),
('편의점', 'Convenience store', 'A small shop for snacks, drinks and everyday supplies. The first character on this sign belongs to the shop name.', 'Everyday essentials', 15, [0.34, 0.26, 0.56, 0.48], 'Blue Korean letters on a white convenience-store sign.'),
('24시', '24 hours', 'This sign advertises 24-hour opening. It is a photographed example; check the shop for its current hours.', 'Everyday essentials', 15, [0.26, 0.83, 0.19, 0.14], 'White opening-hours lettering beside OPEN on a green strip.'),
('김밥', 'Gimbap', 'Rice and fillings rolled in seaweed. Recognize this word when looking for a quick meal.', 'Eating out', 16, [0.08, 0.12, 0.84, 0.76], 'Two white Korean characters on yellow and blue sign panels.'),
('매표소', 'Ticket office', 'A place to get admission tickets. The arrow on this museum sign points to the ticket office.', 'A day out', 17, [0.294, 0.404, 0.18, 0.074], 'Large white lettering and a left arrow on a red museum sign.'),
('입장권', 'Admission ticket', 'A ticket for entering a venue. This photographed notice says tickets are issued at the animation museum.', 'A day out', 17, [0.222, 0.492, 0.038, 0.023], 'The first word in a smaller white notice below the ticket-office heading.'),
('박물관', 'Museum', 'Look for this word at the end of a museum name. Here it is part of 애니메이션박물관.', 'A day out', 17, [0.365, 0.331, 0.05, 0.019], 'The museum part of a white venue name near the top of the red sign.'),
('녹차', 'Green tea', 'A tea made from green tea leaves. It appears in the tea section of this original cafe menu. Menu items and prices are examples, not current offers.', 'A cafe break', 18, [0.524, 0.414, 0.056, 0.046], 'A green-tea menu entry in the right-hand column.'),
('초코라떼', 'Chocolate latte', 'A chocolate-flavored milk drink. This original cafe menu is for reading practice; recipes and prices can change.', 'A cafe break', 18, [0.044, 0.502, 0.1, 0.05], 'A chocolate-latte menu entry in the left-hand column.'),
('딸기라떼', 'Strawberry latte', 'A strawberry-flavored milk drink. This menu labels it a winter seasonal item; availability is only an example.', 'A cafe break', 18, [0.043, 0.69, 0.103, 0.049], 'A strawberry-latte entry followed by a seasonal-menu note.'),
('유자차', 'Citron tea', 'A drink made with yuja, a citrus fruit. Here it appears after the place name 고흥 on an original cafe menu.', 'A cafe break', 18, [0.582, 0.704, 0.08, 0.051], 'The citron-tea part of a handmade-tea menu entry.'),
('파스타', 'Pasta', 'A familiar menu word for pasta. On this line it follows shrimp, basil and pesto. This menu is an example, not a current offer.', 'Eating out', 19, [0.238, 0.136, 0.09, 0.05], 'The pasta word at the end of the first menu item in the left column.'),
('피자', 'Pizza', 'Look for this word when choosing a pizza. Here it appears after assorted mushrooms. This is an original menu example.', 'Eating out', 19, [0.62, 0.136, 0.055, 0.05], 'The pizza word at the end of the first item in the right column.'),
('샐러드', 'Salad', 'A common menu word for salad. Here it follows blueberry, ricotta and cheese. Ingredients and prices are examples only.', 'Eating out', 19, [0.743, 0.754, 0.074, 0.05], 'The salad word at the end of a menu item in the lower-right section.'),
('주문시간', 'Ordering hours', 'The period when orders are accepted. The bottom note refers to kitchen ordering hours, which may differ from shop opening hours. The pictured times are historical examples.', 'Eating out', 19, [0.123, 0.9, 0.112, 0.041], 'White ordering-hours text on a black strip at the bottom of the menu.'),
('금연구역', 'No-smoking area', 'An area where smoking is prohibited. This sign identifies the rest-stop building and passageways; the dated fine notice is not current legal guidance.', 'Everyday essentials', 20, [0.338, 0.592, 0.088, 0.019], 'Red no-smoking-area lettering in the middle of an outdoor notice.'),
('흡연구역', 'Smoking area', 'A designated area for smoking. This sign names a separate location below its no-smoking notice; it does not permit smoking everywhere.', 'Everyday essentials', 20, [0.318, 0.654, 0.065, 0.015], 'Black smoking-area lettering in a smaller line below the warning.'),
]
cards=[]
for i,(ko,en,ctx,cat,photo,target,alt) in enumerate(rows):
    cards.append(dict(id=f'exp_{i+1:03}',korean=ko,english=en,context=ctx,category=cat,photoIndex=photo,imageId=photos[photo]['file'],target=target,alt=alt))
bundles=[
 dict(id='airport',title='Airport arrival',subtitle='Find your way after landing.',goal='Recognize airport, terminal, exit, transfer and bus boarding signs.',cover=10,expressions=['exp_012','exp_016','exp_011','exp_015','exp_013','exp_017'],icon='plane',color='blue'),
 dict(id='getting-around',title='Getting to your stay',subtitle='Read the signs on your way into the city.',goal='Recognize station names and airport bus signs.',cover=7,expressions=['exp_006','exp_014','exp_015'],icon='train',color='green'),
 dict(id='first-meal',title='Your first meal',subtitle='Spot a set meal and a coffee stop.',goal='Recognize set-meal and coffee signs.',cover=2,expressions=['exp_009','exp_003'],icon='bowl',color='amber'),

 dict(id='everyday-essentials',title='Everyday essentials',subtitle='Find a restroom, a shop or a pharmacy.',goal='Read restroom, convenience-store, opening-hours and smoking-area signs.',cover=14,expressions=['exp_018','exp_019','exp_033','exp_001','exp_020','exp_005','exp_034','exp_002','exp_008'],icon='shop',color='green'),
 dict(id='eating-out',title='Read a food menu',subtitle='Choose a quick meal and read ordering hours.',goal='Recognize gimbap, pasta, pizza, salad and kitchen ordering hours.',cover=16,expressions=['exp_021','exp_029','exp_009','exp_030','exp_031','exp_032'],icon='bowl',color='amber'),
 dict(id='cafe-break',title='A cafe break',subtitle='Find familiar words on a drink menu.',goal='Recognize coffee, green tea, chocolate latte, strawberry latte and citron tea.',cover=18,expressions=['exp_025','exp_003','exp_026','exp_027','exp_028'],icon='cup',color='blue'),
 dict(id='day-out',title='A day out',subtitle='Read ticket and attraction signs.',goal='Recognize ticket office, admission ticket, museum and attraction signs.',cover=17,expressions=['exp_022','exp_007','exp_023','exp_010','exp_024','exp_004'],icon='ticket',color='green'),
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
