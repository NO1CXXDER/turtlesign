# nubigo · 인터랙티브 HTML 프로토타입

현재 앱 표시 버전은 **0.10.9**, 콘텐츠는 **1.3.1**, 설계 문서는 **0.10**이다. `../design.html`은 CSS·JavaScript·사진·캐릭터를 포함한 독립 HTML이며, 파일을 열어 체험할 때 빌드나 의존성 설치가 필요 없다. 현재 브라우저 기능 검증은 Google Chrome 기준이다. Safari·모바일 실기기 호환은 별도 검증한다.

제품 정책과 화면 명세는 [통합 PRD·SRS](../PRD_SRS.md), 미구현 개선점은 [개선 목록](../IMPROVEMENTS.md), 실행할 검증 목록은 [루트 README](../README.md)를 따른다.

## 체험 흐름

1. Continue → Show meaning 또는 예시 카드 위로 쓸어올리기 → 버튼/좌우 자기평가 → 완료 안내 → Choose a learning pack. 평가 전에는 Skip practice & choose a pack으로 건너뛰고, 완료 후에는 Try practice again으로 다시 연습할 수 있다.
2. 공항·이동·식사·생활·메뉴·카페·나들이·기차표·역 안내판·공원 등 12개 묶음 중 선택 → 상세 미리보기 → 실제 학습 시작. 선택·미리보기에서는 무료 한도를 쓰지 않는다. 묶음 선택 하단의 Explore all signs는 전체 간판 세션이다.
3. Show meaning / Hide meaning 버튼으로 뜻을 열고 닫는다. 사진 또는 하단 손잡이를 위로 끌면 뜻이 열리고 아래로 끌면 접힌다. 사진 단순 탭과 손잡이 단순 클릭은 펼침 동작이 아니다. 휠·트랙패드와 손잡이 포커스 후 방향키도 지원한다.
4. 왼쪽 Learn again / 오른쪽 Know it. 버튼·마우스·터치를 지원하며 정확도 점수가 아닌 자기평가다. 작은 글자는 자동 확대되고 Full photo / Focus on sign으로 전체 사진과 전환한다.
5. Undo는 직전 평가 1개를 되돌린다. 학습을 닫은 뒤 Home의 Continue session으로 재개한다. 결과에서 Home으로 나가면 해당 결과의 Undo는 종료된다.
6. 무료는 현지 날짜당 신규 일반 세션 1회, 미학습 표현만 최대 10개다. 같은 세션 재개는 추가 횟수가 아니며 복습·성장은 잠긴다.
7. Turtle Pass의 Try Turtle Pass로 실제 결제 없는 체험 권한을 켠다. Settings의 End preview로 해제해도 먹이·성장은 보존한다.
8. 패스 학습 화면에서 실제 활동 시간 5분 **초과** 시 하루 먹이 1개를 저장한다. 무조작 30초·배경·팝업·사진 오류·다른 탭 제어 시간은 제외한다. My turtle에서는 보유 먹이를 한 개 또는 전부 줄 수 있다. 누적 30개마다 레벨이 오른다.

데스크톱 오른쪽 도구와 모바일 ◈는 시연 전용이다. 샘플 복습은 현재 기록을 시연 데이터로 바꾸고 패스를 켠다. ‘학습 5분 초과 시연’은 같은 날짜 지급 한도를 유지한다. ‘처음부터 체험’은 패스를 포함해 시연 상태 전체를 초기화한다.

## 현재 구현과 정식 앱의 차이

| 항목 | 현재 HTML | 정식 요구·제약 |
|---|---|---|
| 콘텐츠 | 63개 고유 표현·이미지 25장(사진 23장·메뉴 2장), 학습에 쓰는 이미지는 24장 | 60표현 수량 목표 충족. 독립 검수·녹음은 미완료 |
| 묶음 | 기존 7묶음 유지 + 기차표 9 / 역 안내판 7 / 공원 6 / 카페 선택 6 / 메뉴 재료 6개 | 공항버스는 같은 ID로 공유. 묶음 수 합계는 고유 표현 수와 다름 |
| 음성 | 타입캐스트 은경 MP3 81개 내장 | 내장 음성은 오프라인 재생. 파일이 없는 표현만 기기 한국어 TTS 사용. 발음 품질 별도 검수 필요 |
| 저장 | schema=1 단일 localStorage 레코드 | 계정·서버·기기 간 동기화·백업 복원 없음 |
| 결제 | pass boolean으로 체험 전환 | 실제 결제·구매 복원·만료 검증 없음 |
| 계측 | 평가·되돌리기 이벤트 | 전체 파일럿 행동 이벤트·제품 효과 측정 없음 |
| 버전 | package.json 앱 0.10.9, catalog.json 콘텐츠 1.3.1 | 설정·오류 정보·Android versionName은 같은 원천 사용 |
| 콘텐츠 업데이트 | 기존 ID·큐 보존, 알 수 없는 큐 ID는 읽기 오류 | 새 세션에 contentVersion 저장. 구버전 큐 유지. 삭제 항목별 복구는 미구현 |

사진·뜻·평가·복습은 외부 요청 없이 동작하며 사진 출처 링크를 누르면 외부 페이지로 이동한다. 로컬 파일과 localhost는 같은 학습 저장소로 간주하지 않는다. 브라우저 데이터 삭제·기기 변경 시 기록 보존은 보장하지 않는다.

## 화면과 저장 보호

Welcome·Practice·Home·Review·My turtle·Turtle Pass·Choose your pack·Learning pack·Study·Result·Settings·Content issue·Photo credits를 연결한다. 사진 확대·세션 교체·초기화·읽기/쓰기 오류·급여 보상·성장 비교·거북이 확대·탭 제어 안내를 포함한다.

같은 저장소에서는 Web Locks로 한 탭만 기록을 변경한다. 다른 탭은 둘러볼 수 있으며 Continue here로 제어를 넘겨받고 최신 기록을 불러온다. 이전 탭에서 실패한 급여·평가는 자동 재실행하지 않는다. 저장 직전 원문 비교도 수행한다. Web Locks 미지원 환경의 원문 비교만으로는 완전한 동시 쓰기 원자성을 보장하지 않는다.

저장 실패 시 평가·급여 상태를 확정하지 않는다. 읽기 실패 시 자동 초기화하지 않고 재시도·설정 진입을 제공한다. Settings의 Reset learning progress는 학습·설정·날짜별 한도·먹이·성장을 삭제하지만 패스 상태와 기본 사진은 유지한다.

## 디자인과 성장

전체 UI에 둥근 글꼴 스택을 사용하며, 미지원 글리프는 시스템 대체 글꼴로 표시한다. 밝은 초록·하늘색·노랑, 굵은 테두리와 입체 버튼을 사용한다. 로고는 승인 원본 `assets/nubigo-logo-source.png`에서 생성한 `assets/nubigo-logo.png`, 성장 캐릭터는 기존 승인 자산 `assets/turtle-mascot-v1.png`다. 이전 turtle-logo.svg는 보관하되 런타임에서는 참조하지 않는다. 얼굴·팔·다리·배는 크림색, 등딱지는 뒤쪽 옆으로 보이는 초록색이다.

뜻 패널은 접힌 상태에서 28px와 손잡이만 보인다. 수직 48px 이상 이동 시 펼침/접힘을 확정하며 짧은 이동은 복귀한다. 수평 평가는 사진에서만 시작한다. 접힌 뜻은 inert 처리한다.

캐릭터는 승인된 PNG를 한 번 포함해 재사용한다. 원본 1246×1262 좌표의 머리·목 영역과 몸 영역을 분리하고 팔·등딱지는 몸에 고정한다. 목의 양쪽 윤곽은 턱부터 어깨까지 별도 베지어 곡선으로 다시 그린다. 머리/몸의 분리 경계를 다르게 잡아 남은 원본 목의 꺾임을 제거하고, 어깨 쪽으로 완만하게 넓어지는 형태와 두께가 점차 바뀌는 채운 윤곽선을 사용한다. 가로 절단선·사각 연결부가 드러나지 않게 한다. 얼굴과 몸의 원본 비율은 유지한다. 성장량은 누적 급여 수이며 목은 60개까지 단계당 20 원본 좌표, 이후에는 증가 폭을 완만하게 하는 로그 곡선으로 계속 길어진다. 숫자·레벨·먹이 기록은 압축하지 않는다. 일반 화면의 초기 크기는 성장 영역의 약 1/30이고, 30개 이후 그림 전체와 눈금을 맞춘다. 확대·보상·비교는 알아보기 쉬운 별도 배율을 사용한다. 급여 즉시 확대 피드백을 열고 90ms 준비 후 520ms 동안 목 윤곽·몸 위치·카메라 비율을 보간하고 몸 전체가 튀는 효과는 사용하지 않는다. reduced-motion에서는 최종 모습으로 즉시 표시한다. 연결 목은 원본 몸보다 뒤에 그려 끝선을 가리고, 급여 전후 본문 스크롤 위치를 유지한다. 확대 창 닫기·Back·다른 화면 이동 시 시각 효과를 종료하며 별도 보상창을 예약하지 않는다. 급여 저장은 1회이며 시각 효과 중단으로 취소되지 않는다.

1/5/10개 급여 때 이야기가 열리고 30개마다 진화 보상을 표시한다. 결석·패스 해제로 성장이 줄지 않는다. 세션 평가는 객관적 숙달이나 성장 점수로 표현하지 않는다.

## 사진과 콘텐츠 관리

Wikimedia Commons 실제 사진을 사용하며 저작자·출처·라이선스는 [sources.json](assets/sources.json)과 앱의 Photo credits에 기록한다. 축소·압축·방향 적용만 수행하고 간판 문자를 생성·보정하지 않는다. 버스 사진의 2020년 운행 공지는 현재 운행 정보가 아니다. 출구 사진은 공항화물청사역 출구이며 입국장 사진으로 설명하지 않는다.

```sh
python3 prototype/fetch_assets.py
python3 prototype/fetch_assets.py --add-title 'Commons photo title.jpg' --width 2000
python3 prototype/build.py
```

명령은 저장소 루트에서 실행한다. 첫 명령은 검증만 한다. 추가 도구는 기존 제목·순서·메타데이터·고해상도 파일을 보존하고 새 사진만 끝에 추가한다. 병렬로 여러 사진을 추가하지 않는다. 새 사진의 글자·맥락·target과 라이선스를 확인한 뒤 content/catalog.json에 명시적 ID와 imageId로 표현을 추가한다.

**표현 ID는 content/catalog.json에 명시한다.** 기존 ID를 다른 표현에 재사용하지 않는다. 표현 순서를 바꿔도 ID와 이미지 연결은 유지한다. 사진은 sources.json의 고정 파일명으로 연결하고 묶음 표지는 coverImageId를 사용한다. 빌드가 ID·사진·출처·좌표·묶음 참조를 검증한 뒤 photoIndex를 생성한다. generated content.json은 직접 편집하지 않는다.

## 편집·빌드·검증

- `template.html`: 미리보기와 앱 컨테이너.
- `styles.css`: 반응형 스타일.
- `app.js`: 화면·학습·저장·제스처.
- `state-validation.js`: 렌더링·저장 전 알려진 필드와 세션/Undo 연결 검사. build.py가 app.js 앞에 포함한다.
- `content/catalog.json`: 명시적 표현 ID·이미지 ID·묶음·콘텐츠 버전 원본.
- `content_catalog.py`: 빌드 전 콘텐츠 검증·사진 연결.
- `build.py`: 검증된 데이터로 독립 HTML 빌드.
- `assets/sources.json`: 사진 출처 목록. `assets/content.json`: 생성된 표현 목록.
- `serve.py`: 선택 미리보기 서버. `python3 prototype/serve.py` 후 http://127.0.0.1:8791 접속.

원본 수정 후 `python3 prototype/build.py`로 루트 design.html을 다시 생성해 함께 커밋한다. 파일 체험은 별도 서버가 필요 없다.

현재 정책 검증은 루트 README의 pass / pass-edge / growth / journey / first-flow / readability-growth / sync-timer / recovery-schedule / progress-guards와 사진 도입 Python 테스트를 사용한다. `qa.js`는 초기 정책 기준의 참고용 스크립트이며 현재 합격 판정에 사용하지 않는다. 캡처 `qa/`는 Git에서 제외한다. 각 검증은 별도 브라우저 환경을 사용한다.

Chrome 기능 검증 통과와 정식 NFR 충족을 구분한다. 실기기 성능·음성 품질·200% 글자 확대·VoiceOver/TalkBack·접근성 대비·학습 효과는 별도로 검증해야 한다. 화면 바로가기의 Result는 레이아웃 시연이며 실제 완료 검증은 학습 큐를 끝내는 흐름으로 수행한다.


## v0.9 사진 복구와 복습 일정

Result/Home의 Retry unavailable photos는 완료 세션의 사진 오류 항목만 pending으로 복구한다. 동일 세션 ID·큐 순서·무료 한도·평가 기록을 유지하고 Undo는 종료한다. 무료 사용자는 이미 시작한 무료 세션의 실패 카드만 재시도할 수 있다. 패스 세션은 체험 종료 후 잠긴다. 새 날짜에도 복구가 새 일일 세션을 소비하지 않는다. 다른 세션으로 교체하기 전 현재 세션에 제공한다.

Result는 자기평가 옆에 다음 복습 날짜와 반복 이유를 표시한다. 무료는 일정 참고만 가능하고 뜻·음성·복습 실행은 잠긴다. 새 평가는 실제 평가 순간의 현지 날짜에 +1/+3/+7/+14일을 더하고 ratedAt/ratingDate를 이벤트에 저장한다. 기존 예정일을 소급 변경하지 않으며 Undo는 이전 상태로 복구한다.

공항 기본 큐는 공항 → 환승 → 출구 → 공항버스 → 터미널 → 타는 곳으로, 같은 사진이 연속하지 않는다. 기존 저장 큐·표현 ID·사진 인덱스는 유지한다. recovery-schedule-qa.cjs는 일부/전체 사진 오류·구버전 skipped·실패 재시도·날짜 변경·패스 권한·자정의 복습 간격·Undo를 검증한다.


## v0.10 읽기 실패 보호·일일 단계·무료 안내

readFailure에서는 공통 save 함수가 일반 저장을 차단한다. Settings에서 재읽기·명시적 초기화·버전/출처만 제공한다. 시연 도구도 저장 차단을 우회하지 않으며 초기화는 확인창을 거친다. 읽지 못한 체험 권한은 초기화 시 Free로 복귀한다고 안내한다. 정상 초기화는 기존 패스를 유지한다.

표현별 lastKnownAdvanceDate로 같은 현지 날짜의 단계 증가를 한 번으로 제한한다. 추가 Know it은 예정일을 유지한다. Learn again은 0단계·다음 날로 당기며 이미 그날 증가했다면 이후 Know it도 그 상태를 유지한다. 구버전은 마지막 know 평가 시각의 현지 날짜를 사용하고 Undo는 날짜 필드까지 복원한다.

무료 묶음은 all-seen/daily-used/new-signs 상태별 문구와 CTA를 제공한다. 모두 본 묶음은 Choose another pack이 주요 행동이며 복습 패스 안내는 보조다. progress-guards-qa.cjs가 손상 기록 보존·초기화 실패/재시도·재읽기·일일 증가·무료 묶음 상태를 검증한다.

목 연결 검증은 `node prototype/turtle-neck-qa.cjs`로 실행한다. 0/1/5/10/29/30/31/60/90/365 단계와 단일·일괄 급여 중간 프레임, 확대·비교·작은 화면·reduced-motion을 확인한다. 캐릭터 PNG 자체는 편집하지 않는다.

## 저장 필드 검증

state-validation.js는 localStorage에서 읽은 값과 새로 저장할 값을 검사한다. 날짜·평가·단계·시간·지급 플래그·거북이 정수·이벤트·큐·cursor·Undo 참조가 잘못되면 기존 오류 안내를 사용하고 원문을 유지한다. 구버전 선택 필드 누락은 호환하지만 잘못된 타입을 권한/시간으로 강제 변환하지 않는다. 과거 learning 항목은 현재 콘텐츠에 없어도 보존하고 다음 복습일 계산에서 제외한다. 알 수 없는 큐 ID는 자동 삭제하지 않는다.

`node prototype/state-validation-qa.cjs`는 손상 32사례, 읽기 오류 중 조작·초기화 취소의 원문 보존, 정상 Undo/재실행, 구버전 기본값/무료 세션 한도, 저장 전 정수 초과를 확인한다. 이 검증은 삭제 콘텐츠 항목별 큐 복구나 모든 역사 이벤트 상호 일관성 감사를 구현했다는 의미는 아니다.


## 학습 UI/UX 개선

긴 뜻 설명은 본문 안에서 스크롤하며 사진·28px 손잡이의 스와이프는 유지합니다. 묶음 상세에서 돌아오면 목록 위치와 선택 포커스를 복원합니다. 결과는 사진 재시도, 패스의 보유 먹이 급여, 다음 묶음 선택 순서로 다음 행동을 안내하고 홈 이동도 제공합니다. 날짜 변경·전경 복귀 시 탐색 화면 안내를 갱신하며 학습 한도를 자동 소비하지 않습니다.

`npm run android:sync` 후 `node prototype/usability-qa.cjs`로 무료/패스 결과, 기록 보존, 목록 복귀, 320px 긴 설명의 터치·키보드 스크롤, 다음 날 안내를 검증합니다. 글자 확대는 뜻 본문 두 배의 브라우저 검사이며 실기기 OS 확대·TalkBack 검증은 별도입니다.


## 저장 학습과 복습 빈 상태 검증

`node prototype/flow-clarity-qa.cjs`는 같은/다른 묶음에서 저장 세션 재개, 무료 한도와 완료 상태, 전체 Seen 유료 연습 재개, 패스 안내 복귀/활성화, 첫 학습·예정된 복습의 빈 상태, 날짜 변경, 세션 교체 확인, 320px 및 오프라인 원문 보존을 검증한다. 카드 디자인 캡처는 기존 qa/에 저장한다. 원본은 app.js/styles.css이며 design.html은 다시 빌드한다.


## 발음 조작 개선

한국어 음성이 늦게 준비되면 잠시 기다리고, 같은 버튼으로 취소할 수 있습니다. 오류 안내와 재시도는 뜻 영역 안에서 처리해 읽던 설명 위치를 유지합니다. 화면 이동 후 이전 요청이 뒤늦게 소리를 재생하거나 화면을 갱신하지 않도록 취소합니다.

`npm run android:sync` 후 `node prototype/audio-ux-qa.cjs`로 모의 음성 엔진의 지연·실패·취소·재시도·기록 보존을 검사합니다. 실제 기기의 발음 품질과 한국어 TTS 설치 상태는 별도 검증 대상입니다.


## 화면 이동·선택 맥락 유지

하단 탭을 오가면 각 화면의 읽던 위치를 복원하고, 현재 탭을 다시 눌러도 화면을 초기화하지 않습니다. 설정 스위치·신고 항목은 화면 전체를 다시 그리지 않고 상태만 갱신합니다. 신고 유형은 방향키와 Home/End로 선택할 수 있습니다.

`npm run android:sync` 후 `node prototype/context-ux-qa.cjs`로 탭 위치·포커스, 설정 저장 실패/재시도, 신고 선택/복사/복귀와 기록 보존을 확인합니다. 실제 기기의 화면 읽기 검증은 별도입니다.


## 선택형 회상 학습

거북패스 사용자는 학습 결과의 Recall 버튼으로 방금 본 표현 중 최대 두 개를 떠올려 볼 수 있습니다. Learn again 표현을 우선하며 기존 손잡이를 위로 올려 뜻을 확인한 뒤 다음 카드로 이동합니다. 사진 오류는 건너뛰며 점수나 새 자기평가를 저장하지 않습니다. 원래 복습 일정·세션은 유지하고 결과 이탈 시 Undo만 기존 규칙대로 종료합니다.

실제 활동 시간은 기존 먹이 조건에 합산합니다. 무료 복습 제한은 유지하며, 회상 위치는 실행 중에만 보관합니다. 같은 사진을 이용한 자기 확인이므로 객관적 학습 효과 검증과는 구분합니다.

`npm run android:sync` 후 `node prototype/recall-qa.cjs`로 권한·진행·기록 보존·오류·뒤로가기·시간 보상을 검사합니다.


## 콘텐츠 1.3과 사진 변형

content/catalog.json의 선택적 variants는 같은 표현의 imageId·target·alt 및 필요한 사진별 context를 정의한다. 빌드가 사진 참조·좌표·중복·맥락을 검증한다. 새 패스 세션은 마지막 평가 사진의 다음 사진을 고르고 큐의 imageId에 고정한다. 예전 큐는 기본 사진을 유지하며 Undo·실패 사진 재시도·회상에서도 사진을 유지한다. learning.lastImageId는 선택 필드이며 평가 전에는 갱신하지 않는다.

`node prototype/content-variants-qa.cjs`는 사진 교대·기존 큐 호환·맥락·재개/Undo/회상/재시도·잘못 연결된 사진의 원문 보호를 검증한다. 전체 목록과 출처는 ../CONTENT_CATALOG.md를 따른다.


## 오늘의 학습으로 짧은 묶음 이어가기

패스 사용자는 Home·My turtle·Result의 `Your daily practice`에서 실제 누적 시간과 남은 시간을 보고 다음 학습을 선택합니다. 진행 중 세션·실패 사진·획득 먹이·예정 복습을 우선 안내하고, 그 외에는 미학습 표현이 많은 다른 묶음을 추천합니다. 최근 회상과 전체 묶음 선택도 가능합니다.

계획/미리보기 시간은 집계하지 않고 실제 학습·회상 활동만 기존 하루 기록에 합산합니다. 정확한 예상 소요 시간을 약속하거나 오늘 먹이를 받은 뒤 추가 먹이를 제공하지 않습니다. 실사용자의 소요 시간·동기 검증은 별도입니다.

`npm run android:sync` 후 `node prototype/daily-practice-qa.cjs`로 권한·탐색 중 기록 보존·추천·복귀·보상·날짜 변경·320px를 검증합니다.


## 묶음 검색 (0.10.2)

Choose your pack의 Find a learning pack에서 영어·한국어로 상황이나 표현을 찾는다. 대소문자와 연속 공백은 무시하고, 모든 검색 단어가 묶음 이름/설명/포함 표현에 있는 묶음을 표시한다. 결과 수·지우기·빈 결과 안내를 제공한다. 상세 복귀 시 검색과 목록 맥락을 유지하며 로컬 학습 기록에는 저장하지 않는다. discovery-ux-qa.cjs로 검색과 명시적 뜻 버튼을 검증한다.


## Home 추천 (0.10.3)

Home에는 3개 추천만 표시한다. 새 표현이 있는 묶음을 우선하고 같은 그룹에서는 현재/직전 세션의 묶음을 뒤로 보낸다. 그룹 안의 기존 카탈로그 순서는 유지한다. 모든 표현을 본 경우에는 익숙한 묶음을 보여 주되 무료 복습 가능으로 안내하지 않는다. 전체 보기는 검색을 지우고 12개 목록으로 연결한다. 홈 추천 상세 복귀는 홈 위치·선택 포커스를 복원한다. home-suggestions-qa.cjs와 기존 journey/discovery/context 검증으로 확인한다.


## 첫 연습 배치 (0.10.4)

첫 연습의 뜻 보기·두 평가 버튼·건너뛰기는 본문 스크롤 밖의 하단 영역에 둔다. 사진은 가용 높이에 맞추고 긴 뜻만 내부 스크롤한다. 평가 후에는 완료 안내·묶음 선택·재연습을 표시한다. 평가 전 비활성 주요 CTA는 표시하지 않는다. 연습의 평가·시간·복습·보상은 저장하지 않으며 묶음 선택/건너뛰기에서 온보딩 완료만 기존 규칙대로 기록한다. practice-ux-qa.cjs로 배치·키보드/터치·오류 복구·기록 불변을 검증한다.


## 모바일 검색·화면 키보드 (0.10.5)

검색란에 입력하거나 검색어가 남아 있으면 제목/이용 안내를 접고 결과를 우선 표시한다. Done과 입력기의 검색 동작은 검색어를 유지한 채 입력 포커스를 해제한다. 지우기는 검색란 포커스를 유지한다. Android 화면 키보드/시스템 Back은 Galaxy S22 실제 앱에서 검증했으며 문서의 키보드는 휴대폰 화면 키보드를 뜻한다. 앱 복귀와 날짜 갱신에서는 packs 입력 DOM을 다시 만들지 않고 이용 안내와 전체 간판 행동만 갱신한다. 상세 복귀는 기존 검색·스크롤·선택 묶음 맥락을 유지하며 키보드를 자동 재호출하지 않는다. 웹 회귀와 실제 IME 검증은 각각 mobile-search-qa.cjs와 scripts/mobile_search_device_qa.cjs로 구분한다.


### 0.10.8 버튼 표시와 성장 상세

빈 복습 바로가기·같은 화면 이동·결과 하단 보조 홈 링크를 생략한다. My turtle의 먹이 영역은 일일 시간 안내보다 앞에 두고 먹이 0/1/2개 이상에 맞춰 조작 0/1/2개를 표시한다. 확대와 첫날 비교는 Growth details 하나로 통합하며 네이티브 details/summary로 비교를 펼친다. 제목/닫기를 유지하고 본문을 스크롤한다. 급여 후 소멸한 버튼 대신 남은 급여 버튼 또는 먹이 상태로 포커스를 복원한다. 정책/저장 형식/학습 평가와 오류 복구는 유지한다. `ui-simplification-qa.cjs`와 `button-audit.cjs`로 상태별 흐름과 표시를 확인한다.


### 0.10.9 nubigo 브랜드

브랜드 표시와 HTML 제목·파비콘·Android 이름/아이콘/시작 테마를 nubigo로 맞춘다. 앱 ID·저장 키·schema·통신 이름은 기존 값으로 유지해 브랜드 변경이 기록 초기화로 이어지지 않게 한다. 로고 원본은 재생성하지 않고 승인 PNG를 보관한다. `npm run brand:build`는 Pillow로 외곽 투명화·크기 변환·Android 마스크 여백/단색 레이어만 내보낸다. `brand-qa.cjs`는 320/390px 로고 일치와 기존 기록을 읽는 탐색이 원문을 변경하지 않는지 확인한다.

### Quiz readiness and missed-answer retry

- Home shows quiz-based readiness for airport, transport and everyday essentials; the travel plan shows all packs. Counts use each expression's latest recorded quiz answer, not swipe ratings. The same expression contributes to every relevant pack.
- Legacy records retain their learning history. Only answers in a retained quiz can be backfilled; older swipe-only history is not treated as a correct quiz answer.
- Completed quiz results offer missed-answer retry through Turtle Pass, consistent with existing review access. A retry contains only the latest attempt's incorrect questions, preserves the initial score, resumes after reload and updates readiness.
- A retry cannot consume another daily session or award another leaf/calendar completion. Spaced review remains scheduled after a corrected error.
- QA: `prototype/readiness-retry-qa.cjs` covers free/pass access, quiz completion, retry persistence, quota/reward invariants, original scores and five-language narrow layouts. Build web assets before running with Playwright available.

### Connected journey

Home → Explore journey → Start mission opens “Your first journey in Korea”: Airport (terminal/destination), Train (ticket machine/platform), Near your stay (exit/convenience store). Six real-photo questions form an imagined trip; this is not live navigation or a verified route to accommodation.

The three chapter labels and turtle path stay visible while answering. Wrong answers do not advance the turtle; correct answers advance one stop. Completing a chapter reveals the next stop. Existing mission snapshots preserve interrupted journeys, and filtered review keeps only the relevant chapters. The basic mission consumes one free daily session; existing pass and one-leaf-per-day policies remain unchanged.

`prototype/connected-journey-qa.cjs` verifies all five locales, chapter transitions, movement, reload/resume, quota, rewards and filtered review. `test_mission_catalog.py` rejects invalid chapter order and missing translations. Native-speaker review is still pending.

### Turtle Pass management

The header Free/Turtle Pass badge is a keyboard-accessible button opening a single plan-management screen. It compares only the five differing benefits (daily sessions, content access, review/retry, daily leaf, growth). Settings opens the same screen. Users can start or end the preview there; ending immediately returns to Free while retaining progress, stored leaves and growth. The screen clearly states that this is a preview without payment, subscription or automatic renewal. Production billing/cancellation is not implemented.

`prototype/pass-management-qa.cjs` covers badge/settings entry, start/end/restart, persisted state, unchanged leaf/growth data and all five locales at 320px width.

### Home horizontal overview

Home displays Calendar (default), Travel readiness, and Connected journey as horizontally snapping panels instead of stacked cards. Swipe or use the three dots (with accessible labels); arrow keys, Home and End also switch panels. Offscreen panels are inert. The swipe area fills the remaining home overview space, including the blank space below short cards, and expands for taller content. Card spacing and inset padding prevent neighboring borders from appearing at fractional widths. A fresh launch selects Calendar; returning from a pack, mission preview or travel plan retains the last selected panel. Changing calendar months does not reset the selected month. Travel plan retains its full overview. `prototype/home-deck-qa.cjs` covers native touch swipe, keyboard/tabs, snap alignment, navigation and all five locales at narrow widths.
