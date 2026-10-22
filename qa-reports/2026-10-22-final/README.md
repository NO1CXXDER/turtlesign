# 계획 5번 · 통합 검증 · Android 앱 0.10.5

2026-10-22, 계획 1~4번의 최종 앱을 통합 검증했다. 확인한 범위에서 회귀 오류는 발견되지 않았다. 앱 동작·버전은 0.10.5를 유지하고 실기기 이동 검사와 검증 근거를 추가했다.

검증 대상 앱 소스는 `f1185cffbebdd0de013c9132034345b5068f4258`이다. 이번 커밋은 검증 스크립트와 문서·결과만 추가한다.

## 검사 결과

| 검사 | 결과 | 근거 |
|---|---|---|
| 웹 자산 빌드·Capacitor 동기화 | 통과 | `npm run android:sync` |
| Python 콘텐츠·빌드 단위 검사 | 8/8 통과 | `python3 -m unittest discover -s prototype -p 'test_*.py'` |
| Chrome 회귀 스크립트 | 27/27 통과 | [스크립트별 결과](browser-results.json), 총 151.42초 |
| Android 디버그 APK 빌드 | 통과 | `assembleDebug --offline`, 93 tasks, BUILD SUCCESSFUL |
| 설치 APK와 빌드 APK 일치 | 통과 | [해시·산출물 비교](artifact-results.json), APK 전체 바이트 동일 |
| 실제 Samsung 화면 키보드·시스템 Back | 통과 | [검색 재검사](device-search-results.json) |
| 실제 앱 핵심 화면 이동·시스템 Back | 통과 | [이동 검사](device-navigation-results.json) |
| 실기기 학습 기록 보존 | 통과 | 두 실기기 검사의 시작/종료 저장 원문이 각각 동일 |

Chrome 회귀에는 무료/패스, 일일 한도, 세션 시작·이어하기·Undo, 복습/회상, 먹이·성장, 저장 실패·다중 탭 충돌, 사진 오류, Home 추천·상세 복귀, 첫 연습, 검색·한글 조합·날짜 갱신 등이 포함된다. 작은 화면 검사는 각 스크립트에 정의된 320px 등의 뷰포트로 수행했다. 해당 결과는 실제 Android 입력기 검사와 구분한다.

Gradle의 기존 `flatDir` 메타데이터 경고가 있었으나 빌드는 성공했다.

## 휴대폰과 설치본

Galaxy S22(SM-S901N), Android 16, WebView 155.0.8059.43에서 실행했다. 설치 버전·package.json·빌드 메타데이터의 버전은 모두 0.10.5이며 콘텐츠는 1.3.1, 63표현·25이미지·12묶음이다.

설치된 `base.apk`를 읽어 로컬 APK와 비교했다. SHA-256은 둘 다 `a46c290247a0fd2f3fe3b4aa8f0a2a7224c80a861c1b14eb9ff108c9ed3bcb78`이며 ZIP 항목 444개도 동일하다. APK의 `assets/public/index.html`은 현재 소스로 다시 생성한 `www/index.html`과 동일하다. 이미 같은 설치본이므로 이번 검증에서는 재설치하지 않았다.

실제 앱에서 다음을 확인했다.

- Home의 추천 3개, 상세 진입 후 **Android 시스템 Back**으로 Home 스크롤·선택 포커스 복원.
- 전체 보기의 검색어 초기화와 12개 묶음 표시, Back으로 Home 복귀.
- Settings의 버전과 Photo credits 25개, Back으로 Settings를 거쳐 Home 복귀.
- Review·My turtle·오늘의 학습 계획 화면을 열고 Back으로 Home 복귀.
- 실제 Samsung 키보드를 연 상태에서 영어 검색과 첫 결과 가시성, Done/Enter, 지우기·빈 결과 복구.
- 첫 Back은 실제 키보드 닫기, 두 번째 Back은 Home 복귀. 상세에서 목록으로 돌아올 때 검색어·스크롤·선택 위치 유지.
- 앱을 배경으로 보낸 후 재진입할 때 검색 입력 노드·검색어 유지.

실기기에서는 학습 시작·평가·급여·권한 전환·초기화를 수행하지 않았다. 저장 원문은 비교만 하며 보고서에 포함하지 않는다. 검사 종료 화면은 Home이다.

| 현재 실제 앱 | 캡처 |
|---|---|
| Home | [휴대폰 화면](screenshots/home.png) |
| 화면 키보드가 열린 검색 | [휴대폰 화면과 Samsung 키보드](screenshots/search-keyboard.png) |

키보드가 열리면 WebView는 360×466 CSS px이며 첫 결과 하단은 360px로 키보드 위에 완전히 보였다. 한글 키를 직접 눌러 `커피`를 조합한 검사는 [계획 4번 결과](../2026-10-22-mobile-search/README.md)에 기록되어 있다. 이번 최종 재검사는 영어 입력으로 수행했다.

## 재현

웹 회귀에는 Node 22 이상, Python 3, Playwright와 Chrome이 필요하다. 이 환경에서는 Playwright가 설치된 공용 런타임의 `node_modules`를 `NODE_PATH`로 지정했다.

```sh
npm run android:sync
python3 -m unittest discover -s prototype -p 'test_*.py'
python3 - <<'PY'
import pathlib, subprocess
for script in sorted(pathlib.Path('prototype').glob('*-qa.cjs')):
    subprocess.run(['node', str(script)], check=True, timeout=180)
PY
JAVA_HOME='/Applications/Android Studio.app/Contents/jbr/Contents/Home' ./android/gradlew -p android assembleDebug --offline
```

실기기 검사는 허용된 시험 기기의 debug 앱이 온보딩을 마친 Home에 있고 화면 키보드가 닫힌 상태에서 실행한다. `TS_ADB`는 ADB 절대 경로, `TS_ANDROID_SERIAL`은 선택 기기, `TS_CDP_URL`은 그 앱의 WebView에 연결한 디버깅 주소다. 두 스크립트는 실제 입력과 화면 이동을 수행한다. 데이터 시드·초기화·복원은 하지 않는다. 기본 출력은 Git 제외 경로다.

```sh
node scripts/mobile_search_device_qa.cjs
node scripts/navigation_device_qa.cjs
```

## 남은 개선 범위

기능 회귀 통과가 모든 UX 후보의 완료를 뜻하지는 않는다. [상태별 점검](../2026-10-22-ui-audit/README.md)의 UX-01·03·06은 0.10.3~0.10.4에서 처리했다. UX-02(거북이 화면의 Feed 행동 가시성), UX-04(작은 오늘의 학습 화면에서 추천 행동 위치), UX-05의 남은 보조 타깃은 후속 개선으로 유지한다. 계획 4번의 검색·키보드 개선은 UX-04와 별개다.

TalkBack·OS 글자 확대·다른 기기/입력기·실제 음질·이용자 관찰은 이번 최종 검증에 포함하지 않았다.
