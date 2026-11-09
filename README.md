# nubigo

한국을 방문했거나 방문할 외국인을 위한 실제 간판 사진 기반 한국어 학습 앱의 설계 및 인터랙티브 프로토타입입니다.

- [Android Studio에서 열기·실기기 실행](ANDROID.md)
- [통합 PRD·SRS](PRD_SRS.md)
- [추가 개선점과 우선순위](IMPROVEMENTS.md)
- [인터랙티브 HTML](design.html): 브라우저에서 직접 열 수 있습니다.
- [프로토타입 개발·검증 안내](prototype/README.md)
- [사진 출처와 라이선스](prototype/assets/sources.json)

## 현재 상태

앱 버전 0.10.9 · 콘텐츠 버전 1.6.0 · 설계 문서 0.10. 고유 표현 81개·사진과 원본 메뉴 이미지 30장·학습 묶음 15개를 포함합니다. 기차표 구매·역 안내판·공원·카페 선택·메뉴 재료 묶음을 추가했습니다. 무료 하루 1세션·거북패스 체험·학습/먹이/누적 성장 흐름을 시연합니다.

홈에는 항상 펼친 월간 학습 달력과 한국 도착일까지 남은 날을 표시하는 등딱지 디데이가 있습니다. 도착 날짜를 누르면 해당 월로 이동합니다.

최소 60표현의 수량 목표는 충족했으며 독립 콘텐츠 검수·검수 녹음·실제 결제·실기기 성능/접근성·사용자 학습 효과 검증은 남아 있습니다. 설정의 수량·버전은 실제 빌드 데이터에서 표시합니다. 삭제 콘텐츠 복구·접근성·콘텐츠 확대 등 후속 항목은 개선 목록에서 추적합니다.

## 빌드

Python 3 환경에서 다음을 실행합니다. 이미지와 캐릭터는 HTML에 포함되므로 결과물은 단일 파일로 실행됩니다.

```sh
python3 -m pip install Pillow
python3 prototype/build.py
```

수정 원본은 `prototype/template.html`, `prototype/styles.css`, `prototype/app.js`, `prototype/build.py`, `prototype/content/catalog.json` 및 `prototype/assets/`입니다. 원본 변경 후 `design.html`도 다시 빌드해 함께 커밋합니다. 실제 결제는 없으며 거북패스는 체험 전환으로 시연합니다.

## 검증

Playwright와 Google Chrome을 사용할 수 있는 Node.js 환경에서 실행합니다.

```sh
node prototype/pass-qa.cjs
node prototype/pass-edge-qa.cjs
node prototype/growth-qa.cjs
node prototype/journey-qa.cjs
node prototype/first-flow-qa.cjs
node prototype/readability-growth-qa.cjs
node prototype/sync-timer-qa.cjs
node prototype/recovery-schedule-qa.cjs
node prototype/progress-guards-qa.cjs
python3 -m unittest discover -s prototype -p test_fetch_assets.py
```

일반 기능 회귀는 Google Chrome 기준이며, 모바일 검색·화면 키보드·시스템 Back은 0.10.5에서 Galaxy S22의 실제 Android 앱으로도 확인했습니다. 테스트는 별도의 브라우저 컨텍스트를 사용합니다. 캡처 결과 `prototype/qa/`는 Git에 포함하지 않습니다. 기존 `prototype/qa.js`는 초기 학습 흐름 검증 스크립트로 현재 권한 정책과 일부 기대값이 다릅니다.

## 브랜치와 커밋

- `main`: 검증된 시연 기준 버전.
- `codex/작업명`: `main`에서 분기하는 작업 브랜치. 예: `codex/learning-packs`.
- 문서와 코드를 같은 변경 단위로 수정·검증·커밋하고 PR로 `main`에 병합합니다.
- 병합 후 작업 브랜치를 삭제합니다. 별도 `develop` 브랜치는 사용하지 않습니다.

## 자산

사진별 저작자·원본 링크·이용 조건은 `prototype/assets/sources.json` 및 앱의 Photo credits 화면에 기록되어 있습니다. 거북이 로고와 캐릭터는 이 프로젝트의 디자인 자산입니다. 사진의 개별 라이선스가 저장소 전체에 적용되는 것은 아닙니다.


## 사진 추가

기본 실행은 현재 목록 검증만 수행합니다. 새 사진은 Commons 파일 제목으로 명시적으로 추가합니다. 기존 사진 순서·메타데이터·파일은 유지합니다.

```sh
python3 prototype/fetch_assets.py
python3 prototype/fetch_assets.py --add-title 'Commons photo title.jpg' --width 2000
python3 prototype/build.py
```

새 사진은 표시 글자·목표 영역·맥락을 확인한 뒤 `prototype/content/catalog.json`에 표현을 추가합니다. 도구는 사진 추가를 한 번에 하나씩 실행하며, 기존 사진의 자동 갱신은 하지 않습니다.


## 문서 유지 규칙

정책·화면이 바뀌면 PRD의 관련 요약·상세·요구사항·검증 기준을 함께 수정합니다. 구현되지 않은 목표와 현재 HTML 상태를 구분하며, 새 제안은 IMPROVEMENTS.md에 근거·우선순위·완료 조건을 기록합니다. 문서만 개정하는 경우 앱 버전을 함께 올릴 필요는 없습니다.


## v0.9 학습 개선

사진 오류는 Result/Home의 Retry unavailable photos로 같은 세션의 실패 항목만 재시도합니다. 기존 평가·하루 한도는 유지합니다. 결과에 다음 복습 일정을 안내하고, 새 예정일은 세션 시작일이 아닌 실제 평가일로 계산합니다. 공항 새 세션은 같은 사진의 카드가 연속하지 않도록 배치하며 기존 저장 큐는 유지합니다.


## v0.10 기록 보호·복습 단계

읽기 실패 중 일반 저장을 차단하고 명시적 초기화만 예외로 허용합니다. 같은 표현의 복습 단계는 현지 날짜당 한 번만 늘어나며, 같은 날 추가 연습은 예정일을 미루지 않습니다. 무료로 이미 본 묶음에서는 새 학습 가능 문구 대신 다른 묶음 선택을 제공합니다.


## Android 뒤로가기 검증

`npm run android:sync` 후 `node prototype/android-back-qa.cjs`로 모달·뜻 패널·화면 복귀와 Home의 네이티브 종료 요청 규칙을 확인합니다. 실제 기기의 시스템 Back은 재빌드·업데이트 설치 후 별도로 확인합니다. 네이티브 연결 설명은 ANDROID.md를 따릅니다.

## 콘텐츠 확장

표현·묶음·이미지 출처는 [콘텐츠 목록](CONTENT_CATALOG.md)을 따릅니다. 새 개발 브랜치는 `codex/next-improvements`입니다. 기존 표현 ID와 진행 중 세션을 유지하며 새 표현은 미학습 상태로 추가됩니다. 메뉴 가격·영업시간·흡연 안내의 현행 정보는 제공하지 않으며 사진 속 글씨 읽기에 사용합니다.

`npm run android:sync` 후 `node prototype/content-expansion-qa.cjs`로 새 카드와 묶음을 검증합니다.

## 콘텐츠 ID와 버전 검증

표현·묶음 원본은 `prototype/content/catalog.json`이며 명시적 ID는 재정렬해도 유지합니다. imageId/coverImageId로 사진을 연결하고 빌드 시 photoIndex로 변환합니다. 생성된 `assets/content.json`은 직접 편집하지 않습니다. 새 표현은 사용하지 않은 ID를 지정하고 콘텐츠 수정 시 catalog.version을 올립니다. ID를 다른 표현에 재사용하지 않습니다.

```sh
python3 -m unittest discover -s prototype -p 'test_content_catalog.py'
npm run android:sync
node prototype/content-metadata-qa.cjs
```

잘못된 콘텐츠는 HTML 생성 전에 실패합니다. 앱 버전은 package.json, 콘텐츠 버전·스키마는 catalog.json이 기준이며 설정·오류 정보·Android 앱에 반영합니다. 새 세션에는 콘텐츠 버전을 기록하고, 구버전 세션은 재작성하지 않습니다.

## 거북이 성장 표시

턱과 어깨의 원래 윤곽 사이를 다시 그려 목의 꺾임을 줄이고, 어깨 쪽으로 완만하게 넓어지는 곡선과 두께가 달라지는 윤곽선을 사용합니다. 머리와 몸은 서로 다른 경계로 분리해 원본의 목 조각이 중복되지 않게 하며 팔·등딱지는 몸에 고정합니다. 급여 시 목과 카메라 비율을 부드럽게 바꾸며 얼굴과 몸을 늘리지 않습니다. 60개 이후에는 표시상 길이 증가를 완만하게 조정하며 실제 성장 수치와 레벨은 그대로 유지합니다. 급여 즉시 확대된 성장 화면을 열어 90ms 준비·520ms 성장·110ms 마무리로 변화를 보여줍니다. 닫기·뒤로가기·화면 이동 시 이미 저장한 성장은 유지하고 지연 팝업을 남기지 않습니다. 목→몸→머리 순서로 겹쳐 그려 접합부 끝선이 몸 위로 드러나지 않게 합니다. `node prototype/turtle-neck-qa.cjs`와 `node prototype/growth-animation-qa.cjs`로 단계별 연결·중간 프레임·모션 감소·기록 보존·중단 동작을 검증합니다.

## 저장 기록 검사

`prototype/state-validation.js`는 읽기·저장 전에 학습 시간과 복습 값, 세션 진행 위치, Undo와 실제 평가 이벤트 연결을 검사합니다. 잘못된 기록은 원문을 덮어쓰지 않고 읽기 오류로 안내합니다. 구버전 기본값은 메모리에서 적용하며 정상 기록은 이어서 사용할 수 있습니다. 현재 팩에 없는 과거 표현의 학습 이력은 보존하고 복습 날짜 안내에서 제외합니다.

```sh
npm run android:sync
node prototype/state-validation-qa.cjs
```

삭제된 표현이 진행 중 큐에 포함된 경우의 항목별 자동 복구와 저장 스키마 버전별 이전은 아직 구현하지 않았습니다.


## 학습 UI/UX 개선

긴 뜻 설명은 본문 안에서 스크롤하며 사진·28px 손잡이의 스와이프는 유지합니다. 묶음 상세에서 돌아오면 목록 위치와 선택 포커스를 복원합니다. 결과는 사진 재시도, 패스의 보유 먹이 급여, 다음 묶음 선택 순서로 다음 행동을 안내하고 홈 이동도 제공합니다. 날짜 변경·전경 복귀 시 탐색 화면 안내를 갱신하며 학습 한도를 자동 소비하지 않습니다.

`npm run android:sync` 후 `node prototype/usability-qa.cjs`로 무료/패스 결과, 기록 보존, 목록 복귀, 320px 긴 설명의 터치·키보드 스크롤, 다음 날 안내를 검증합니다. 글자 확대는 뜻 본문 두 배의 브라우저 검사이며 실기기 OS 확대·TalkBack 검증은 별도입니다.


## 저장 학습과 빈 복습 화면

진행 중인 묶음 상세에서는 새 학습 대신 이어하기를 우선 표시합니다. 다른 묶음을 둘러볼 때도 저장 묶음 이름·남은 수를 확인해 재개할 수 있습니다. 복습할 항목이 없으면 첫 학습 안내 또는 다음 복습일을 보여주고 학습 묶음으로 연결합니다. 진행 중 세션과 무료 한도는 유지합니다.

`npm run android:sync` 후 `node prototype/flow-clarity-qa.cjs`로 재개·잠긴 패스의 원래 화면 복귀·완료 후 안내·빈 복습·날짜 갱신·320px·기록 보존을 검증합니다.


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


## 콘텐츠 확대 2단계

기존 34개 표현에 29개를 추가해 63표현을 제공합니다. 실제 사진 4장을 추가하고 역·서울역·승차권에는 대체 사진을 연결했습니다. 패스의 다음 세션에서 사진을 교대로 선택하되 같은 표현의 복습 이력을 공유합니다. 기존 진행 큐·무료 한도·복습 간격은 유지합니다.

`npm run android:sync` 후 `node prototype/content-variants-qa.cjs`와 content-expansion/content-metadata 검증을 실행합니다. 전체 표현·묶음·사진별 출처는 CONTENT_CATALOG.md를 따릅니다.


## 오늘의 학습으로 짧은 묶음 이어가기

패스 사용자는 Home·My turtle·Result의 `Your daily practice`에서 실제 누적 시간과 남은 시간을 보고 다음 학습을 선택합니다. 진행 중 세션·실패 사진·획득 먹이·예정 복습을 우선 안내하고, 그 외에는 미학습 표현이 많은 다른 묶음을 추천합니다. 최근 회상과 전체 묶음 선택도 가능합니다.

계획/미리보기 시간은 집계하지 않고 실제 학습·회상 활동만 기존 하루 기록에 합산합니다. 정확한 예상 소요 시간을 약속하거나 오늘 먹이를 받은 뒤 추가 먹이를 제공하지 않습니다. 실사용자의 소요 시간·동기 검증은 별도입니다.

`npm run android:sync` 후 `node prototype/daily-practice-qa.cjs`로 권한·탐색 중 기록 보존·추천·복귀·보상·날짜 변경·320px를 검증합니다.


## 실기기 QA 수정 (0.10.1)

Android WebView에 Web Speech API가 없는 경우에도 발음할 수 있도록 `KoreanAudioPlugin`을 추가했습니다. Android는 네이티브 TextToSpeech, 브라우저 미리보기는 기존 Web Speech를 사용합니다. 음성 준비·재생 중 취소, 화면 이동·백그라운드 중지, 한국어 음성 데이터 미지원 시 설정 진입을 처리합니다. `node prototype/native-audio-qa.cjs`는 동기/비동기 리스너 핸들과 늦은 콜백을 검증합니다. 실제 음질·볼륨은 별도 청취 확인 대상입니다.

확대 버튼의 마우스 호버 대비, 복습 대상의 영어 단복수, 남은 학습시간의 기간 표기를 수정했습니다. 콘텐츠 1.3.1에서는 자몽 에이드의 대표 의미를 `Grapefruit drink`로 표시하고 한국 카페의 `ade` 표기를 설명합니다. 저장 구조와 학습 표현 ID는 유지합니다.


## 키보드 학습과 팝업 포커스

뜻 패널을 닫으면 손잡이로 포커스를 복원합니다. 평가 버튼으로 학습을 진행하면 다음 카드의 뜻 손잡이, 마지막 카드 뒤에는 결과 제목으로 이동합니다. 연습 카드 완료 시에는 묶음 선택 버튼을 안내합니다. 손잡이는 수직 슬라이더로 명시합니다.

팝업 동안 앱·탭 제어 배너·미리보기 도구를 inert 처리하고, Tab/Shift+Tab은 표시 중인 활성 요소 안에서 순환합니다. 사진 확대의 최소/최대 배율에서는 비활성화되는 버튼 대신 반대 배율 버튼으로 포커스를 이동합니다. 닫으면 원래 버튼으로 돌아옵니다.

`node prototype/focus-qa.cjs`로 실제 키 입력, 확대 한계, 팝업 복귀, 연속 평가와 저장 기록 보존을 검증합니다. TalkBack 실기기 검증은 별도입니다.


## 0.10.2 · 뜻 보기 버튼과 묶음 검색

학습·연습·회상에서 `Show meaning` / `Hide meaning` 버튼으로 뜻을 열고 닫습니다. 사진/손잡이 스와이프와 키보드 조작도 사용할 수 있습니다. 일반 학습의 오류 신고는 뜻 버튼 옆 깃발 아이콘으로 이동했습니다. 뜻 버튼은 최소 48px 높이이며 평가 버튼은 하단에 유지합니다.

묶음 선택에서 영어·한국어로 묶음 이름이나 포함 표현을 검색할 수 있습니다. 결과 수·검색 지우기·검색 결과 없음 안내를 제공하고, 상세에서 돌아오면 검색어와 선택 위치를 유지합니다. 검색은 현재 실행 중에만 기억하며 기록·무료 한도는 바꾸지 않습니다.

`node prototype/discovery-ux-qa.cjs`로 검색/초기화/복귀, 뜻 버튼의 클릭·키보드, 신고 복귀, 다음 카드 초기화, 320×568 화면과 오프라인·저장 보존을 검사합니다.


## UI/UX 상태별 점검 (2026-10-22)

[앱 0.10.2 상태별 점검 보고서](qa-reports/2026-10-22-ui-audit/README.md)에 3개 화면 크기·15개 상태의 캡처 45장과 측정 결과를 기록했습니다. 작은 화면의 첫 연습·급여 진입, 긴 홈 목록 등 6개 후속 개선을 확인했습니다. 화면 재배치는 이번 점검에 포함하지 않습니다.

`npm run build` 후 `node prototype/ui-audit.cjs`로 같은 흐름을 재현합니다. 기본 출력은 Git 제외 경로인 `prototype/qa/ui-audit/`입니다. 실제 기기·키보드·TalkBack 검증은 별도입니다.


## 0.10.3 · Home 추천 3개와 전체 목록

Home은 추천 묶음 3개와 `View all 12`를 표시합니다. 처음에는 공항·이동·첫 식사로 시작하며 새 표현이 남은 다른 묶음을 먼저 추천합니다. 모두 본 경우에도 무료는 둘러보기와 패스 복습 안내를 구분합니다. 전체 보기는 이전 검색어를 지우고 전체 12개를 열며 이후 검색은 기존 방식대로 사용할 수 있습니다.

추천 상세의 상단/시스템 Back은 Home의 읽던 위치와 선택 포커스를 복원합니다. 전체 목록 상세는 기존 목록으로 돌아갑니다. 360px 이하에서는 홈 장식 거북이를 숨겨 문구 겹침을 방지합니다. 이어하기·사진 재시도·먹이 안내 우선순위, 세션·일일 한도·복습·성장 규칙은 유지합니다.

`node prototype/home-suggestions-qa.cjs`로 신규/학습 중/완료/패스/전체 학습 상태, 추천·목록 복귀·전체 검색 초기화·읽기 전용 탐색과 320px를 확인합니다. [변경 전후 화면과 스크롤 비교](qa-reports/2026-10-22-home/README.md)를 기록했습니다.


## 0.10.4 · 처음부터 보이는 연습 조작

첫 연습은 사진/뜻 본문과 하단 조작을 나누어 320×568에서도 뜻 보기·두 평가 버튼·연습 건너뛰기를 스크롤 없이 제공합니다. 평가 전에는 비활성 묶음 선택 버튼을 표시하지 않고, 평가 후 완료 안내와 활성 `Choose a learning pack`, `Try practice again`으로 연결합니다. 연습 선택은 실제 평가나 복습·시간·일일 한도로 저장하지 않습니다.

사진 오류에서는 재시도와 연습 건너뛰기를 제공하며, 동작하지 않던 일반 학습용 Skip sign을 제거했습니다. 뜻이 열려 있으면 시스템/브라우저 뒤로가기는 먼저 뜻을 닫습니다. `node prototype/practice-ux-qa.cjs`로 모바일 세 크기·데스크톱, 완료/재연습/오류/건너뛰기·큰 뜻 글자·키보드·터치 스와이프·기록 보존을 확인합니다. [변경 전후 화면과 검증 범위](qa-reports/2026-10-22-practice/README.md)를 기록했습니다.


## 0.10.5 · 휴대폰 화면 키보드와 검색 복귀

휴대폰 검색 중에는 큰 제목·이용 안내를 접고 검색란을 상단에 유지해 결과를 먼저 보여줍니다. Done 또는 휴대폰 키보드의 검색 버튼으로 키보드만 닫고 검색어는 유지합니다. 지우기와 빈 결과 복구는 입력을 이어갈 수 있게 하며, 한글 조합·앱 전경 복귀·날짜 갱신에서 입력란을 교체하지 않습니다.

Galaxy S22(SM-S901N)·Android 16·Samsung 화면 키보드에서 실제 입력, 한글 조합, 시스템 Back 우선순위, 상세 복귀, 앱 전환을 확인했습니다. 휴대폰에 0.10.5를 업데이트 설치했으며 설치 전 0.10.1의 저장 원문과 동일함을 확인했습니다. 다른 기기·키보드와 TalkBack 검증 범위는 구분합니다.

[실기기 화면과 검증 결과](qa-reports/2026-10-22-mobile-search/README.md)를 기록했습니다. `node prototype/mobile-search-qa.cjs`는 축소된 뷰포트·조합 입력·날짜 변경의 웹 회귀이며, 실기기 검증은 별도 `scripts/mobile_search_device_qa.cjs`를 사용합니다.


## 계획 5번 · 0.10.5 통합 검증

1~4번 변경에 대해 Chrome 회귀 27개·Python 검사 8개와 Android 빌드를 통과했습니다. Galaxy S22의 설치 APK는 현재 빌드 APK와 전체 바이트가 동일합니다. 실제 Samsung 화면 키보드·시스템 Back·핵심 화면 이동을 재검사했으며 학습 기록은 그대로 유지됐습니다.

[통합 검증 결과와 남은 개선 범위](qa-reports/2026-10-22-final/README.md)를 기록했습니다. `scripts/navigation_device_qa.cjs`는 허용된 Android debug 앱의 Home에서 추천/전체 목록·설정/출처·복습·거북이·오늘의 학습 계획 이동과 원문 보존을 확인합니다. 실기기 환경 변수는 기존 검색 스크립트와 같습니다. 검증 스크립트·문서만 추가하므로 앱 버전은 0.10.5를 유지합니다.


## 0.10.7 · 거북이 목 윤곽 보정

턱 아래의 꺾임·틈과 등딱지가 목 안으로 겹치는 부분을 보정했습니다. 원본 얼굴/몸 비율과 성장 기록은 유지하고 목의 곡선·두께와 몸 마스크만 갱신합니다. [실기기 변경 전후 및 성장 단계 검증](qa-reports/2026-10-31-neck-design/README.md)을 기록했습니다.


## 0.10.8 · 상태에 맞는 버튼과 성장 상세

Home의 빈 복습 바로가기와 중복 거북이 방문, 결과 하단의 중복 홈 링크를 정리했습니다. 먹이는 0/1/여러 개 상태에 필요한 조작만 보여주며 성장 확대·첫날 비교는 Growth details로 통합했습니다. 비교를 펼쳐도 닫기는 화면 안에 남고, 먹이를 모두 사용한 뒤에도 포커스가 이어집니다. 뜻 보기·평가·Undo·재시도와 하단 탭은 유지합니다.

`node prototype/ui-simplification-qa.cjs`는 상태별 조작·급여 후 포커스·저장 실패/재시도·결과 이동을 검사합니다. `node prototype/button-audit.cjs before|after`는 현재 빌드의 화면/버튼 인벤토리를 저장하므로 변경 전 캡처는 수정 전에 실행합니다. [버튼 간소화의 근거와 검증 결과](qa-reports/2026-10-31-ui-simplification/README.md)를 참고하세요.

실기기 읽기 전용 탐색은 `scripts/ui_simplification_device_qa.cjs`로 확인합니다. 선택 기기/CDP/ADB와 설치 전 백업 파일을 명시해야 하며 급여·초기화는 수행하지 않습니다. Galaxy S22의 0.10.8 설치와 기존 원문 기록 보존을 확인했습니다.


## 0.10.9 · nubigo 로고와 앱 이름

승인된 nubigo 로고를 Welcome/Home·미리보기·파비콘·Android 아이콘과 시작 화면 리소스에 적용했습니다. 이름은 nubigo로 통일하며 앱 ID와 기존 저장 키는 유지합니다. 거북패스와 성장 캐릭터·학습 정책은 그대로입니다.

로고 원본은 [nubigo-logo-source.png](prototype/assets/nubigo-logo-source.png), 웹 자산은 [nubigo-logo.png](prototype/assets/nubigo-logo.png)입니다. 원본을 교체할 때만 Pillow가 설치된 Python 3에서 `npm run brand:build`로 파생 자산을 재생성하고 `npm run android:sync` 후 Android를 빌드합니다. `node prototype/brand-qa.cjs`로 로고·이름·기존 기록 보존을 확인합니다.

[브랜드 적용 화면과 검증 결과](qa-reports/2026-11-01-nubigo-brand/README.md). 이번 버전은 사용자 요청에 따라 파일/APK만 준비했으며 휴대폰에 설치하지 않았습니다.


## 2026-11-02 · Home 카테고리 접기

Home에는 Suggested packs 제목과 View all 12만 표시합니다. 아래 추천 카드/설명은 접어두고 View all을 누르면 검색 가능한 전체 카테고리 목록으로 이동합니다. 묶음 미리보기와 학습 시작은 기존 화면을 사용하며 둘러보기는 무료 한도나 학습 기록을 변경하지 않습니다. `prototype/home-suggestions-qa.cjs`와 `journey-qa.cjs`가 새 진입 흐름을 검증합니다. 위 0.10.3의 추천 카드 배치는 이 변경으로 대체됩니다.


### 현재 UI 작업: Turtle 통합

`codex/turtle-unified`에서는 Turtle·Review 두 탭을 사용합니다. Turtle에서 학습 시작/이어하기, 거북이 급여, 학습 묶음 탐색을 수행합니다. 거북패스 보상은 하루 첫 세션의 모든 카드 평가 완료 시 먹이 1개이며 시간 기준 지급은 종료했습니다. 기존 학습·먹이·성장 기록은 유지합니다. 3탭 복원 지점은 `7ebfec8`입니다. 상세 규칙은 PRD_SRS.md 46절, 검증은 `prototype/unified-turtle-qa.cjs`를 참고하세요.

## 여행 준비·상황형 미션

여행 방문일과 관심사에 따른 추천, 공항·철도 상황형 5문항, 거북이 이동, 완료 기록과 일일 보상을 지원합니다. 개발·검증 범위는 [1단계](docs/TRAVEL_STAGE_1.md)부터 [5단계 QA 보고서](docs/TRAVEL_STAGE_5.md)까지 기록했습니다. 현재 일반 학습은 15개 묶음·81개 표현이며, 상황형 미션은 공항·철도, 화장품 쇼핑, 기차표 구매, 카페, 식당, 일상 필수의 6개·총 32문항입니다. [화장품 쇼핑 콘텐츠](docs/BEAUTY_SHOPPING.md)는 올리브영 실제 사진을 사용하며 Shopping 카테고리와 여행 준비 화면에서 찾을 수 있습니다. 실제 구매 연동은 아직 없으며 패스는 체험 상태입니다.

일반 HTML 빌드에도 사진 크기 확인을 위해 Pillow가 필요합니다. 여행 정책은 `prototype/travel.js`, 미션 상태/저장은 `prototype/missions.js`, 콘텐츠는 `prototype/content/missions.json`에서 관리합니다.

여행 정보 저장 후에는 홈으로 돌아와 추천 묶음과 추천 이유를 바로 보여줍니다. 진행 중인 학습은 이어하기를 우선하고, 무료 세션을 이미 사용한 날에는 다음 묶음 미리보기만 제공합니다. 세부 규칙은 [여행 준비 화면 후속 개선](docs/TRAVEL_STAGE_3.md)에 기록했습니다.

학습 묶음은 이동 5개·음식 5개·일상 2개·쇼핑 1개·관광 2개로 분류합니다. 상황형 세션도 이동·음식·일상·쇼핑 필터를 제공하며, 관련 묶음에서 시나리오를 미리볼 수 있습니다. [분류 점검 및 세션 확장 기록](docs/SESSION_EXPANSION.md)을 참고하세요.

## 타입캐스트 발음 음성

학습 표현 81개의 한국어 발음을 타입캐스트 은경 음성으로 생성해 `prototype/assets/typecast/`에 보관하고 HTML·Android에 내장합니다. 재생 시 API를 호출하지 않으며 API 키는 앱에 포함하지 않습니다. 내장 음성이 없는 표현에만 기존 기기 TTS를 사용합니다. 재생 기술 검증과 별개로 발음의 자연스러움은 청취 검수가 필요합니다.
