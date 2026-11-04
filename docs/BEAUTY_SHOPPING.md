# 화장품 쇼핑 콘텐츠 · 2026-11-04

콘텐츠 1.5.0, 미션 카탈로그 0.2.0. 앱 버전은 0.10.9를 유지한다.

## 추가된 사용자 흐름

- 학습 묶음 → Shopping → **Shop for beauty products**: 신규 표현 6개를 사진 카드로 학습한다.
- 홈 → Your travel preparation / View plan → **Shop for beauty products** → Preview scenario → Start mission: 6문항 상황형 미션을 진행한다.
- 기존 공항·철도 미션과 새 쇼핑 미션을 각각 선택할 수 있다. 진행 중인 학습이나 미션이 있으면 그 기록을 이어가며 덮어쓰지 않는다.
- 쇼핑에 관심을 선택한 패스 사용자의 여행 준비 추천에 새 묶음을 반영한다.
- 무료 사용자는 묶음 및 시나리오 미리보기를 볼 수 있다. 새 묶음과 미션의 학습 시작은 터틀 패스 대상이다. 기존 무료 기본 4개 묶음 및 한국 날짜 기준 하루 1세션 정책은 유지한다.

## 학습 내용

| 순서 | 상황 | 사진에서 읽는 정보 | 학습 목표 |
| --- | --- | --- | --- |
| 1 | 매장 찾기 | OLIVE YOUNG | 올리브영이라는 한국어 이름을 실제 영어 간판과 연결 |
| 2 | 기초화장품 찾기 | 기초대전의 기초 | 화장품 매장에서의 기초 = 스킨케어 이해 |
| 3 | 향수 찾기 | 향수 | 제품 종류 구분 |
| 4 | 향수 시험하기 | 시향 종이 이용해 주세요 | 시향 종이를 사용하라는 안내 이해 |
| 5 | 행사 확인 | 1+1 | 대상 제품의 하나 구매 시 하나 추가 제공 의미 이해 |
| 6 | 계산 줄 서기 | 입구 | 매장 출입구가 아닌 계산 대기줄 진입 위치 이해 |

신규 카드 exp_076–exp_081은 OLIVE YOUNG, 기초, 향수, 시향 종이, 1+1, 수분이다. 마지막 미션은 기존 exp_061(입구)의 추가 사진을 사용한다. 사진에 보이지 않는 상품명이나 안내 문구를 정답 근거로 만들지 않는다.

총 81개 표현·15개 학습 묶음·30개 사진/메뉴 이미지·2개 미션이다. 사진은 2020–2024년 자료이며 현재 매장 동선이나 할인 행사를 보장하지 않는다. 미리보기와 해설에 촬영 시점과 맥락을 표시한다.

## 사진 출처와 이용 조건

| 자산 | 출처 | 저작자 | 이용 조건 |
| --- | --- | --- | --- |
| photo-26-web.jpg | [OliveYoung store.png](https://commons.wikimedia.org/wiki/File:OliveYoung_store.png) | Pkccccj | CC BY-SA 4.0 |
| photo-27-web.jpg | [원주단구점 22.17.55](https://commons.wikimedia.org/wiki/File:2020-04-17_22.17.55_%EC%98%AC%EB%A6%AC%EB%B8%8C%EC%98%81_%EC%9B%90%EC%A3%BC%EB%8B%A8%EA%B5%AC%EC%A0%90.jpg) | Choi Kwang-mo | CC0 |
| photo-28-web.jpg | [원주단구점 22.18.09](https://commons.wikimedia.org/wiki/File:2020-04-17_22.18.09_%EC%98%AC%EB%A6%AC%EB%B8%8C%EC%98%81_%EC%9B%90%EC%A3%BC%EB%8B%A8%EA%B5%AC%EC%A0%90.jpg) | Choi Kwang-mo | CC0 |
| photo-29-web.jpg | [Olive Young Myeongdong.jpg](https://commons.wikimedia.org/wiki/File:Olive_Young_Myeongdong.jpg) | Sgroey | CC BY-SA 4.0 |

배포 이미지에는 JPEG 변환/압축 및 일부 크기 조정이 적용되었다. 원본 프레임을 보존하고 화면에서 필요한 영역을 확대한다. CC BY-SA 사진 파생물은 동일 라이선스를 유지한다. 저작자·원본 링크·라이선스는 sources.json과 앱의 사진 출처에서 확인할 수 있다.

사진 로드 전후에 같은 확대 함수를 사용해 작은 안내문이 원래의 넓은 영역으로 되돌아가지 않도록 했다. 전체 사진 보기 버튼으로 주변 맥락도 확인할 수 있다.

## 번역과 검증

외부 번역 서비스에 전송하지 않고 영어·일본어·중국어 간체·대만 번체·홍콩 번체로 작성했다. 문제, 선택지, 힌트, 해설, 사진 설명 및 새 카드 설명을 포함한다. 원어민 검수는 별도로 수행하지 않았다.

- `python3 -m unittest discover -s prototype -p 'test_*catalog.py'`: 콘텐츠 연결·번역 누락·좌표·정답 계약 등 7개 테스트 통과. 잘못된 콘텐츠의 빌드 차단 테스트에 누락되어 있던 모듈 복사도 보완했다.
- `node prototype/missions-unit.cjs`: 답안 기록·힌트·저장·일일 보상 계약 통과.
- `prototype/shopping-qa.cjs`: Chrome 320×740에서 5개 언어의 쇼핑 필터, 묶음, 6문항 및 결과 확인. 질문/해설의 locale 일치, 가로 넘침·사진 확대 좌표, 오답·힌트·재접속, 다른 미션 완료 시 보상 중복 방지, 무료 게이트, 기존 미션 보존 검사 통과.
- `QA_EDGE_ONLY=1 ... prototype/missions-play-qa.cjs`: 기존 미션의 사진 오류 재시도, 저장 실패 복구, 이동 애니메이션과 동작 줄이기, 복습·보상·일반 세션 보호 검사 통과.
- `QA_STATE_ONLY=1 ... prototype/travel-plan-qa.cjs`: 무료 한도·재접속·참고 목록·패스 종료 후 진행 보존 검사 통과.
- `:app:assembleDebug --offline`: Android APK 빌드 성공. 이번 변경은 휴대폰에 설치하지 않았다.

Playwright 실행 시 `NODE_PATH=/Users/hoseo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules`를 사용했다. 화면 증거는 Git에서 제외된 `prototype/qa/shopping/`에 저장한다.
