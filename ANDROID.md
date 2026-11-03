# nubigo Android 실행

기존 HTML을 Capacitor 8.5.3으로 연결한 안드로이드 프로젝트다. 앱 ID는 `com.turtlesign.app`, 표시 이름은 nubigo다. 기존 설치의 기록을 유지하기 위해 앱 ID는 변경하지 않는다. Android Studio에서는 저장소 루트가 아닌 **android 폴더**를 Open한다.

## 준비

- Node.js 22 이상, Python 3.
- Android Studio **2025.2.1 이상**. 이 맥은 2026.2로 업데이트되어 있다.
- Android SDK Platform 36, Platform-Tools, 프로젝트가 요청하는 Build-Tools.
- Java 21. Android Studio의 Gradle JDK도 Java 21로 지정한다. 이 맥에는 Microsoft OpenJDK 21이 설치되어 있다. 기존 Java 25 기본값 대신 프로젝트와 호환되는 JDK를 선택한다.

공식 환경 기준: https://capacitorjs.com/docs/getting-started/environment-setup

## 실행 순서

저장소 루트에서:

```sh
npm ci
npm run android:sync
npm run android:open
```

직접 여는 경우 Android Studio → Open → `/Users/hoseo/Documents/ChatGPT/중간 프로젝트/android` 선택. Gradle 프로젝트 가져오기가 제안되면 진행하고 동기화가 끝날 때까지 기다린다.

Settings → Build, Execution, Deployment → Build Tools → Gradle의 Gradle JDK를 Java 21로 지정한다. 구버전 Android Studio에서 AGP 버전 미지원 오류가 나면 IDE를 업데이트한다. 이 프로젝트의 Gradle 파일을 임의로 낮추지 않는다.

안드로이드 스마트폰의 개발자 옵션에서 USB 디버깅을 켜고 데이터 케이블로 연결한다. 휴대폰에서 디버깅 허용을 승인한 뒤 Android Studio의 실행 대상에 휴대폰을 선택하고 app을 Run한다. 최소 Android API는 24다. 휴대폰 실기기 실행은 별도 확인이 필요하다.

## 파일과 변경 반영

- `prototype/`: 기존 화면·로직 원본.
- `design.html`: 브라우저용 독립 프로토타입.
- `scripts/build_android_web.py`: 앱용 HTML 생성. 가짜 상태바·미리보기 도구·장식 프레임만 숨긴다.
- `www/index.html`: 생성물. Git 제외.
- `capacitor.config.json`: 앱 이름·ID·웹 자산 경로.
- `android/`: 네이티브 프로젝트. Gradle 파일·MainActivity 등 소스는 Git 관리 대상.
- `android/app/src/main/assets/public/`: Capacitor가 복사한 생성물. Git 제외.
- `.idea`, `.gradle`, `local.properties`, build 폴더: 로컬 설정·빌드 결과. Git 제외.

원본을 고친 뒤 `npm run android:sync`를 실행하고 다시 빌드한다. www 또는 복사된 Android 자산을 직접 수정하지 않는다. 기존 브라우저 기록과 새로 설치한 앱의 WebView 기록은 별도 저장소이며 자동 이전하지 않는다.

## 현재 범위

학습 UI·거북패스 체험·로컬 저장을 앱 안에서 실행하는 구조다. 실제 결제·앱스토어 배포·기기 간 동기화는 포함하지 않는다. Android WebView의 한국어 음성 지원, 안전 영역, 키보드 접근성 및 나머지 실제 휴대폰 동작은 실기기 검증이 필요하다. 시스템 뒤로가기 구현·검증은 아래 절을 따른다. SDK 설치와 프로젝트 생성만으로 수업의 전체 구현 완료 조건을 충족했다고 간주하지 않는다.

## 준비 확인 기록 (2026-10-20)

Java 21 환경에서 `:app:assembleDebug` 빌드 성공 및 앱 ID/버전(0.10.0)을 확인했다. 앱용 웹 화면의 온보딩·묶음·학습 평가와 390/320px 배치를 별도 Chrome에서 확인했다. 연결된 Galaxy S22(SM-S901N)의 Android WebView 실행과 시스템 뒤로가기를 확인했다. 상세 검증 범위는 아래 기록을 따른다. APK는 android/app/build/outputs/apk/debug/app-debug.apk에 생성된다.


## Android 시스템 뒤로가기

MainActivity가 AndroidX OnBackPressedDispatcher로 시스템 뒤로가기를 받아 WebView의 SignKorean.handleBack을 호출한다. 앱 내부에서는 브라우저의 페이지 이력 대신 화면 상태로 이동한다. 가려진 팝업이 없는 Home에서 handleBack이 false를 반환하면 네이티브가 moveTaskToBack(true)로 앱을 배경으로 이동해 사용자가 나갈 수 있게 한다. 웹 화면이 아직 준비되지 않았거나 저장 처리 중이어도 뒤로가기를 소비하고 앱을 종료하지 않는다.

우선순위는 팝업 닫기 → 뜻 패널 접기 → 현재 화면의 상위 화면 복귀다. 학습은 저장된 세션을 유지하고 진입 탭으로, 사진 출처는 설정으로, 묶음 상세는 묶음 목록으로, 패스는 진입 화면으로 돌아간다. Home에서는 앱을 나가고, Welcome에서는 그대로 머문다. 추가 웹 이력은 만들지 않는다. 읽기 실패 안내는 뒤로가기로 해제하지 않는다. 휴대폰의 홈 버튼·최근 앱 전환은 별도의 OS 동작이다.

```sh
npm run build
node prototype/android-back-qa.cjs
```

이 스크립트는 앱 내 상태별 뒤로가기와 기록 보존을 별도 Chrome에서 검증한다. 실제 네이티브 연결 검증은 APK 재설치 후 시스템 Back 입력으로 확인한다. 앱 업데이트는 adb install -r로 진행하고 데이터 초기화 명령은 사용하지 않는다.

### 뒤로가기 수정 검증 기록

AndroidX 콜백을 포함한 디버그 APK 빌드, 별도 Chrome의 android-back / first-flow / recovery-schedule 검증을 수행했다. 연결된 갤럭시에 `adb install -r`로 업데이트 설치했다. 잠금 해제된 Galaxy S22(SM-S901N)에서 실제 KEYCODE_BACK 입력으로 출처→설정→Home, 초기화 팝업 취소, 묶음 상세→묶음 목록→Home, 연습 뜻 패널 접기→Welcome 복귀를 확인했다. 초기 검증에서는 Home에 머무르도록 확인했으나, 이후 사용자 요청에 따라 Home에서는 앱을 나가도록 변경했다. 변경 후 검증은 아래 기록을 따른다. 검증 전후 로컬 저장 원문을 비교해 기존 학습·먹이·패스 기록이 변경되지 않았음을 확인했다. 학습 세션·사진 확대·읽기 오류 등 나머지 상태별 분기는 별도 Chrome 검증 범위다.

### Home에서 나가기 재검증 (2026-10-20)

사용자 요청에 따라 Home에서는 시스템 Back으로 앱을 나가도록 수정했다. Java 21 디버그 빌드와 android-back-qa.cjs 검증을 통과했다. Galaxy S22에 기존 데이터를 유지한 채 업데이트 설치하고, 초기화 팝업 닫기 → Settings 복귀 → Home 복귀를 확인했다. Home에서 시스템 Back으로 앱이 전면에서 벗어나는 동작을 2회 확인했으며, 매번 다시 열었을 때 Home과 로컬 저장 원문이 유지됨을 비교했다. 앱 태스크는 배경으로 이동하며 프로세스를 강제 종료하지 않는다.

## 콘텐츠 확장 확인 (2026-10-20)

34표현·21이미지·7묶음으로 확장했다. `npm run android:sync` 후 Java 21의 `:app:assembleDebug` 빌드를 통과했으며 Galaxy S22에 `adb install -r`로 기존 데이터 삭제 없이 업데이트했다. 별도 Chrome에서 content-expansion / first-flow / journey / progress-guards 검증을 통과했다. 새 17개 카드의 이미지 로딩·뜻·평가와 작은 화면 배치를 확인하고 새 타깃 영역을 화면 캡처로 수동 검수했다. 이번 콘텐츠 확장의 전체 실기기 학습 검증은 별도 수행하지 않았다. 상세 자료는 CONTENT_CATALOG.md를 따른다.

## 콘텐츠 ID·버전 통합 점검 (2026-10-20)

콘텐츠 1.2는 content/catalog.json에서 관리하고 앱 버전은 package.json에서 읽는다. Android versionName도 package.json을 사용한다. Python 콘텐츠/사진 검증 8개와 Chrome의 content-metadata, content-expansion, first-flow, progress-guards, android-back 검증을 통과했다. Java 21 APK 빌드도 성공했다. 이번 작업은 휴대폰 재연결/설치 없이 수행했으며 기존 실기기 검증 기록을 새 버전 검증으로 간주하지 않는다.

## 거북이 목 성장 개선 (2026-10-20)

목 연결을 곡선 기반으로 바꾸고 급여 시 부드러운 보간과 장기 성장의 시각적 길이 조정을 적용했다. 승인된 PNG 원본과 먹이·성장 기록은 유지한다. Chrome에서 turtle-neck(0~365 단계·급여 중간 프레임·모션 감소), readability-growth, journey 검증 및 Java 21 APK 빌드를 통과했다. 이번 버전은 휴대폰에 설치하지 않았다.

## 저장 기록 보호 보강 (2026-10-20)

알려진 저장 필드·cursor·Undo 연결을 읽기/쓰기 전에 검사하도록 변경했다. 정상 구버전 기본값과 무료 세션 한도는 유지하고 손상 원문을 자동 초기화하지 않는다. state-validation의 손상 32사례·원문 보존·구버전 재개·안전 정수 초과 검사와 progress-guards, first-flow, recovery-schedule, sync-timer, turtle-neck Chrome 검증을 통과했다. Python 콘텐츠/사진 검증 8개와 Java 21 APK 빌드도 통과했으며 휴대폰에는 설치하지 않았다.


## UI/UX 개선 검증 (2026-10-20)

뜻 본문 내부 스크롤, 묶음 목록 위치/포커스 복귀, 결과의 사진 재시도·거북이·다음 묶음 연결, 날짜 변경/전경 복귀 안내를 보완했다. usability-qa, android-back, sync-timer Chrome 검증과 Java 21 디버그 APK 빌드를 통과했다. 이번 변경은 휴대폰에 업데이트 설치하지 않았으며 실제 기기의 글꼴 확대·TalkBack 검증은 별도로 수행해야 한다.


## 학습 재개·복습 빈 상태 개선 (2026-10-20)

묶음 상세의 이어하기 우선, 저장 묶음 이름/남은 수 안내, 패스 안내 후 원래 화면 복귀, 복습 빈 상태의 다음 예정일·학습 탐색을 추가했다. flow-clarity/first-flow/progress-guards/android-back/usability/state-validation Chrome 검증을 통과했다. Android 디버그 APK를 다시 빌드했으며 휴대폰에는 설치하지 않았다. 실제 기기의 글꼴 확대·TalkBack 확인은 별도다.


## 발음 준비·실패 흐름 개선 (2026-10-20)

한국어 음성 목록 준비를 최대 1.8초 기다리고 취소/오류 상태를 뜻 본문 안에서 갱신한다. 화면 이동·연습 평가·사진 오류 뒤의 늦은 재생/콜백을 차단한다. audio-ux/usability/first-flow/android-back/sync-timer Chrome 검증 및 디버그 APK 빌드를 통과했다. 음성 엔진은 모의 객체로 오류/지연을 재현했으며 실제 기기 발음 품질·설치 상태는 확인하지 않았다. 이번 작업에서 휴대폰 재설치는 하지 않았다.


## 탭·설정·신고 맥락 보존 (2026-10-20)

하단 탭별 위치 복원, 활성 탭 재선택 시 화면 유지, 자동 발음 설정과 신고 선택의 부분 갱신을 추가했다. context-ux와 기존 무료/패스·학습·성장·재개·발음·뒤로가기·타이머 회귀를 Chrome에서 확인했다. 320px 및 높이 420px의 키보드 포커스도 확인했다. APK를 다시 빌드했으며 휴대폰 재설치·TalkBack 검증은 수행하지 않았다.


## 선택형 회상 학습 (2026-10-21)

패스 학습 결과에 최대 두 장의 선택형 회상을 추가했다. recall-qa와 기존 결과·발음·뒤로가기·활동 시간 회귀를 통과하고 Android 디버그 APK를 빌드했다. 무료 잠금·기존 이력/예정일·먹이 정책은 유지한다. 회상 위치는 재실행 시 이어지지 않으며 완료된 원래 세션은 보존한다. 실제 기기 설치와 사용자 학습 효과 검증은 수행하지 않았다.


## 콘텐츠 1.3 확대 (2026-10-21)

63표현·25이미지·12묶음으로 확장하고 역·서울역·승차권에 같은 ID의 대체 사진을 추가했다. 새 세션의 사진 선택을 큐에 고정하며 기존 큐·재개·Undo·회상·사진 재시도에서는 선택 사진을 보존한다. Python 검증 8개, 콘텐츠/사진 변형을 포함한 Chrome 기능 검증 13종과 디버그 APK 빌드를 통과했다. 출처·저작자·라이선스는 앱 크레딧과 CONTENT_CATALOG.md를 따른다. 이번 작업은 휴대폰에 재설치하지 않았으며 실제 학습 효과는 미검증이다.


## 오늘의 학습 화면 (2026-10-21)

패스 시간 영역에서 누적 목표와 이어하기·복습·다음 묶음·회상을 연결하는 화면을 추가했다. 계획/미리보기 시간은 제외하고 기존 실제 활동 시간과 5분 초과·하루 먹이 한 개 정책을 유지한다. daily-practice 및 주요 학습/타이머/Back 회귀와 Android 디버그 APK 빌드로 확인했다. 휴대폰 재설치·실제 사용자 소요 시간/학습 효과 관찰은 수행하지 않았다.


## 0.10.1: Android 발음 경로

`MainActivity`에서 로컬 Capacitor 플러그인 `KoreanAudioPlugin`을 등록한다. 추가 외부 라이브러리 없이 Android TextToSpeech와 UtteranceProgressListener를 사용하며, Android 11 이상에서 엔진·설정 탐색이 가능하도록 Manifest의 queries에 TTS_SERVICE와 TTS_SETTINGS를 선언한다.

발음은 미디어/음성 AudioAttributes와 한국어 Locale, 속도 0.8을 사용한다. 요청별 ID로 시작·완료·취소 콜백을 구분하고, 화면 이탈·Activity pause 시 중지, destroy 시 shutdown한다. 한국어 데이터가 없으면 `Set up Korean audio`로 시스템 음성 설정에 진입한다. 음성 데이터의 다운로드와 오프라인 사용 가능 여부는 설치된 엔진에 따른다.

Galaxy S22(Android 16/WebView 155)에서 연습·학습·회상·자동 재생의 시작/완료와 중지·화면 이동·백그라운드 취소, 설정 진입/복귀를 확인했다. 사용자는 현재 청취 확인이 어려워 **실제 음질·볼륨은 미확인**이다. 이전 QA 앱과 기존 앱을 분리하여 시험하며 기존 학습 기록은 삭제하지 않는다.


## 0.10.5 · 휴대폰 검색과 실제 화면 키보드 (2026-10-22)

실기기 확인 당시 설치 버전은 0.10.1이었다. 저장 원문을 로컬 임시 파일에 보관하고 `adb install -r`로 0.10.4 기준 확인 후 0.10.5로 업데이트했다. 데이터 삭제/학습 초기화는 하지 않았고 최종 localStorage 원문이 설치 전과 동일함을 비교했다. 기기에는 0.10.5가 설치된 상태다.

Galaxy S22(SM-S901N), Android 16, WebView 155.0.8059.43, Samsung 키보드에서 확인했다. 실제 IME 표시로 WebView 높이가 780에서 466 CSS px로 줄어든 상태에서 영어 검색, 한글 키 직접 탭의 `ㅋ→커→컾→커피` 조합, Done/키보드 검색 버튼, 검색 지우기·빈 결과 복구, 시스템 Back(먼저 키보드 닫기/다음 Home), 상세 복귀의 검색어/목록 위치, 앱 배경·전경 전환을 검사했다. 관찰된 IME 상태는 Android dumpsys input_method로 확인했다.

Manifest에 `windowSoftInputMode="adjustResize"`를 명시하고 기존 Capacitor SystemBars의 인셋 처리를 사용한다. 별도의 키보드 크기 추정이나 중복 인셋 처리를 추가하지 않았다. 이 설정은 [Android 공식 키보드 레이아웃 문서](https://developer.android.com/develop/ui/views/layout/sw-keyboard)의 호환성 안내를 따르며 실제 Back 처리는 기존 AndroidX 콜백과 OS 동작을 실기기에서 확인했다.

[실기기 보고서](qa-reports/2026-10-22-mobile-search/README.md)에 변경 전후 전체 화면과 결과를 기록했다. 재현 스크립트는 scripts/mobile_search_device_qa.cjs이며 TS_ADB(ADB 절대 경로), TS_ANDROID_SERIAL(허용된 연결 기기), TS_CDP_URL(그 앱의 디버그 WebView 포트)을 명시해야 한다. 이미 온보딩을 마친 Home에서 실행하며 기록을 시드/초기화/복원하지 않는다. 기본 캡처는 prototype/qa/mobile-device로 출력한다. 기기 입력을 수행하므로 명시적으로 선택한 시험 기기에서만 실행한다.

이 결과를 다른 제조사·Android 버전·키보드·TalkBack 전체 검증으로 확대하지 않는다. 일반 저장·학습·성장 회귀는 별도 Chrome 검사와 Android 빌드로 확인한다.


## nubigo 로고 적용 (2026-11-01 · 0.10.9)

앱/활동 이름은 nubigo, 아이콘은 승인 PNG에서 생성한 legacy/adaptive 자산을 사용한다. API 33 이상 단색 아이콘도 포함한다. 시작 화면은 AndroidX SplashScreen과 새 앱 아이콘을 연결하고 이전 기본 splash PNG 대신 공용 로고를 사용한다. 자산 재생성은 Pillow가 설치된 Python 3에서 `npm run brand:build`로 수행한다.

Java 21 오프라인 debug 빌드를 통과하고 APK의 nubigo 라벨·0.10.9 버전·기존 앱 ID와 아이콘 리소스 참조를 확인했다. 이번 요청은 파일에만 적용하므로 실제 기기에 설치하지 않았고, 시작 화면의 실제 OS 표시도 검증하지 않았다. [브랜드 검증 보고서](qa-reports/2026-11-01-nubigo-brand/README.md)를 참고한다.

## Typecast 한국어 발음

공식 `@neosapience/typecast-js` SDK로 개발 PC에서 한국어 음성을 생성한 후 앱에 포함합니다. 앱/브라우저에서 Typecast API를 호출하거나 API 키를 보관하지 않습니다. 생성 도구의 attribution은 `source=api-page`, `generatedBy=codex`이며 manifest에도 `generated_by=codex`로 남습니다.

1. 프로젝트의 git 제외 파일 `.env.typecast`에 `TYPECAST_API_KEY`를 로컬로 설정합니다. 키를 채팅이나 코드에 넣지 마세요. Node 22 이상이 필요합니다.
2. `npm run audio:typecast -- voices "clear calm Korean adult voice for language learning"`로 후보를 확인합니다. 목소리 메타데이터만으로 한국어 억양을 검증할 수 없으므로 샘플을 청취해야 합니다.
3. 선택한 `TYPECAST_VOICE_ID`도 `.env.typecast`에 설정하고 `npm run audio:typecast -- sample exp_001`로 약국 발음 샘플을 만듭니다. 샘플은 `output/typecast-samples`에만 저장되며 앱에는 포함되지 않습니다.
4. 목소리를 확인한 뒤 `npm run audio:typecast -- generate`를 실행하면 전체 학습 표현의 음성을 생성합니다. API 사용량이 발생합니다. 동일한 표현/목소리/설정 및 정상 파일은 재사용하며 실패 시 이미 완료한 파일을 보존합니다.
5. `npm run android:sync` 후 Android를 빌드합니다. `prototype/assets/typecast/manifest.json`과 MP3는 실제 생성 후 보관할 콘텐츠이며, 빌드가 텍스트 일치와 파일 해시를 확인합니다. 표현이 변경되면 재생성해야 합니다.

Typecast 음성이 포함된 표현은 저장된 음성을 우선 재생합니다. 아직 음성을 생성하지 않은 표현은 기존 Android/브라우저 TTS를 유지합니다. Typecast 파일 재생 오류는 오류로 표시하며 다른 목소리로 몰래 대체하지 않습니다. 중지, 카드 이동, 화면 전환, 앱 백그라운드 진입 시 재생을 취소합니다.

검사: `node --test scripts/typecast-audio.test.cjs`는 가짜 API 응답으로 요청/attribution/캐시/부분 실패를 검사합니다. 실제 API 성공이나 한국어 발음 품질을 확인하는 검사는 아닙니다.

선택한 발음 목소리는 `scripts/typecast-voice.json`의 **은경**입니다. 생성 도구는 API 음성 목록에서 이름이 정확히 일치하는 항목을 찾습니다. 없거나 동명이인이 있으면 중단하며 임의의 다른 음성으로 대체하지 않습니다. `TYPECAST_VOICE_ID`를 직접 설정해도 상세 조회의 이름이 은경인지 검증합니다. API 키가 있어야 실제 음성 ID·모델 지원 여부를 확인할 수 있습니다.
