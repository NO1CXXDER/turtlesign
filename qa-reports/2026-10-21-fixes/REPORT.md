# QA 수정·재검증 결과

대상: `codex/next-improvements` 작업 내용 · 앱 **0.10.1**, 콘텐츠 **1.3.1**

기존 QA의 5개 항목을 **수정 전 재현 → 코드 수정 → 동일 경로 재시험** 순서로 처리했다. 원래 Galaxy S22 앱에도 수정 APK를 기존 데이터 유지 방식으로 설치했다. 업데이트 직전과 직후의 학습 저장 문자열은 정확히 일치한다. 실제 소리의 청취·음질·볼륨은 사용자가 지금 확인하기 어려워 미확인으로 남긴다.

[이전 QA 보고서](../2026-10-21-device/REPORT.md) · [최종 설치·기록 보존 결과](final-install-verification.json)

## 항목별 결과

| 항목 | 수정 전 재현 | 수정 및 재시험 | 판정 |
|---|---|---|---|
| Q-01 Android 발음 실패 | 같은 Galaxy S22에서 연습 카드 재생 오류와 Web Speech API 부재를 다시 확인. [수정 전](screenshots/before-native-audio.png) | Android TextToSpeech 플러그인 추가. 연습·학습·회상·자동 재생의 시작/완료 콜백, 중지, 화면 이동·백그라운드 취소와 설정 진입을 실기기 확인. [수정 후](screenshots/after-native-practice-audio.png) | 이전 API 부재로 인한 UI 재생 실패는 미재현. **실제 청취는 미확인** |
| Q-02 확대 호버 대비 | 같은 마우스 입력 경로에서 밝은 배경과 밝은 기호가 겹침. [수정 전](screenshots/before-web-hover.png) | 확대 화면의 호버 배경을 `#40513e`로 변경. 같은 마우스 클릭 후 배경색·기호·스크린샷 확인. [수정 후](screenshots/after-web-hover.png) | 미재현. 원래부터 일반 터치에서는 발생하지 않았던 조건부 문제 |
| Q-03 남은 시간 안내 | `5:01 of active study to your daily leaf.` 재현. [수정 전](screenshots/before-web-copy.png) | `Study actively for 5 min 1 sec more to earn today’s leaf.`처럼 기간·행동·보상을 표시. 하루 학습/시간 경계 회귀 통과. [수정 후](screenshots/after-web-copy.png) | 이전 문구 미재현. 5분 초과·하루 1개 보상 규칙 유지 |
| Q-04 영어 단복수 | 대상 1개인데 `Bring these signs…` 재현 | 홈·복습에서 1개는 `this sign`, 2개 이상은 `these signs`. 두 상태를 별도 검사. [실기기 홈](screenshots/final-installed-home.png) | 1개 상태의 복수형 미재현 |
| Q-05 메뉴 용어 현지화 | `Grapefruit ade` 대표 의미 확인 | `Grapefruit drink`로 바꾸고 설명에 한국 카페의 `ade` 표기를 덧붙임. 탄산 여부는 단정하지 않음. [실기기 의미](screenshots/after-native-grapefruit.png) | 개선 반영. 원본 사진은 변경하지 않음 |

[수정 전 관찰값](reproduced-before.json) · [문구·호버 재시험 관찰값](copy-after.json)

## Android 음성 구현과 검증

- 로컬 Capacitor `KoreanAudioPlugin`을 추가하고 MainActivity에서 등록했다. 브라우저의 기존 Web Speech 경로와 Android의 네이티브 경로를 구분했다.
- 한국어 Locale, 속도 0.8, 미디어/음성 AudioAttributes를 사용한다. 기존 기기에 설치된 엔진을 사용하며 추가 외부 라이브러리는 없다.
- 요청 ID로 시작·완료·오류·취소를 구분한다. 늦게 도착한 이전 카드 콜백이나 이전 요청의 중지는 새 발음에 영향을 주지 않도록 처리한다.
- 준비 중 취소·명시적 중지·화면 이동·Activity pause에서 중지하고 destroy에서 엔진을 해제한다. 초기화/재생이 응답하지 않으면 20초 후 정리한다.
- 한국어 데이터 미지원 오류는 같은 의미 영역에 안내하고 `Set up Korean audio`로 시스템 음성 설정을 연다. 실제 누락 데이터 상태는 모의 브리지로, 설정 이동과 복귀는 실제 기기로 확인했다. 기기의 한국어 데이터를 삭제하는 시험은 하지 않았다.
- 실기기 브리지는 리스너 등록에서 동기 핸들을 반환했다. Promise 기반 핸들도 처리하도록 정규화하고 두 형태를 회귀 테스트에 포함했다.

실기기 기록:

- [연습 시작·완료](native-practice-trace.json)
- [학습 시작·완료](study-playback.json) · [재생 화면](screenshots/after-native-study-playing.png)
- [명시적 중지](explicit-stop.json)
- [화면 이동 취소](navigation-stop.json) · [화면](screenshots/after-native-navigation-stop.png)
- [백그라운드 취소](background-stop.json) · [화면](screenshots/after-native-background-stop.png)
- [회상 재생](recall-playback.json) · [화면](screenshots/after-native-recall-audio.png)
- [자동 재생](auto-playback.json) · [화면](screenshots/after-native-auto-audio.png)
- [시스템 음성 설정 진입·복귀](native-settings-route.json)

음성 재생 자체가 학습 평가·세션·이벤트·성장 기록을 바꾸지 않는 것을 확인했다. 실제 활동 시간은 기존 규칙에 따라 정상 누적되므로 저장 문자열 전체가 불변이어야 한다고 판정하지 않았다. 원래 앱 업데이트 전후의 원문 보존은 별도 비교했다.

구현 참고: [Android TextToSpeech](https://developer.android.com/reference/android/speech/tts/TextToSpeech), [UtteranceProgressListener](https://developer.android.com/reference/android/speech/tts/UtteranceProgressListener).

## 완료한 회귀 검사

| 검사 | 결과 |
|---|---|
| `native-audio-qa.cjs` | 통과: 동기/비동기 리스너, 준비 취소, 시작·완료·중지, 오래된 콜백, 설정 필요/일반 오류, 화면 이동 취소 |
| `audio-ux-qa.cjs` | 통과: 기존 웹 엔진의 지연·취소·오류·스크롤/포커스 보존 |
| `daily-practice-qa.cjs` | 통과: 남은 시간, 목표, 추천, 보상·날짜 경계 |
| `android-back-qa.cjs` | 통과: 홈 종료·내부 뒤로가기·세션/의미 복귀 |
| `first-flow-qa.cjs` | 통과: 첫 학습·무료 제한·패스·결과 흐름 |
| `content-metadata-qa.cjs` | 통과: 앱/콘텐츠 버전, 기존 세션 유지 |
| `content-variants-qa.cjs` | 통과: 대체 사진·설명·기존 큐 유지 |
| Python 콘텐츠/사진 검사 | 8개 통과 |
| 호버/문구 수정 전후 검사 | 통과: 동일 마우스 경로, 시간·단복수·자몽 설명 |
| Android APK | 격리 QA 패키지와 실제 앱 패키지 빌드 성공, 실기기 설치 성공 |

## 범위와 남은 확인

Galaxy S22(Android 16 / WebView 155.0.8059.43)와 별도 Chrome 테스트 환경에서 확인했다. 실제 발음 소리·음질·볼륨, 다른 Android 기종과 음성 엔진, 네이티브 엔진의 오프라인 발음은 추가 확인 대상이다. 사용자가 지금 청취하기 어렵다고 답했으므로 이를 완료로 표시하지 않았다.

기존 앱의 기록은 삭제하거나 QA fixture로 덮어쓰지 않았다. 상태 주입은 별도 `com.turtlesign.qa`에만 수행했다. 버그 수정 전 QA 보고서와 292장 증거는 당시 커밋의 기록으로 그대로 보존한다. 이번 결과는 별도 폴더에 저장했다.

커밋·푸시는 이번 요청에 포함되지 않아 수행하지 않았다.
