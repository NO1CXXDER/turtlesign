# TurtleSign 실기기 QA 보고서

검사일: 2026-10-21 · 대상 커밋: `303dd78` · 브랜치: `codex/next-improvements`

**핵심 판정: Android 발음 재생 실패 1건을 우선 수정해야 한다.** 나머지 방문한 주요 흐름은 진행 가능했다. 조건부 UI 문제 1건과 영어 문구 개선 3건을 함께 기록했다. 앱 코드와 제품 문서는 수정하지 않았고, 커밋·푸시도 하지 않았다.

## 환경과 기록 보존

| 항목 | 확인 결과 |
|---|---|
| 실제 기기 | Samsung Galaxy S22 / SM-S901N |
| Android / WebView | Android 16 / Google Android WebView 155.0.8059.43 |
| 해상도 / WebView 뷰포트 | 1080×2340 px / 360×780 CSS px |
| 시스템 언어 / 글자 배율 | ko-KR / 1.0 |
| 앱 / 콘텐츠 | 0.10.0 / 1.3, 학습 표현 63개, 학습 묶음 12개 |
| 원래 앱 | `com.turtlesign.app`에 최신 APK를 기존 데이터 유지 설치 |
| 격리 QA 앱 | 같은 소스를 임시 빌드 설정으로 `com.turtlesign.qa`에 설치. 완료 후 이 패키지만 삭제 |
| 데이터 보호 | 원래 앱 비공개 데이터 백업 후 진행. 원래 학습 저장 문자열이 검사 전과 **바이트 단위로 일치**함을 최종 비교 |
| 최종 상태 | 원래 앱 실행. 학습 기록 18개, 패스 체험 상태, 먹이·성장 기록 유지 |

두 APK의 `assets/public/index.html` SHA-256은 모두 `4c56046bc9fa139ace9ec6047f22b3dc7b7e9122b7da36484bb2e587dcc10fbf`로 같으며, 현재 `www/index.html`과도 일치한다. QA용 패키지 ID와 빌드 출력 위치만 임시 Gradle 초기화 스크립트로 분리했다. 앱 소스는 변경하지 않았다.

[원래 기록 보존 결과](original-data-preservation.json) · [검사 후 원래 앱](screenshots/final-original-app.png)

## 실행 범위와 방법

- **15개 화면 유형**, 12개 학습 묶음, 무료·패스 상태, 오류·성장 모달을 점검했다.
- **스크린샷 292장**을 Android `screencap`으로 수집했다. 데스크톱 미리보기 캡처를 실기기 증거로 섞지 않았다.
- 관찰한 활성 버튼의 **동작 식별자 56종**을 모두 실행했다. 클릭·터치 실행 기록은 281회다. 같은 기능을 쓰는 반복 버튼을 포함한다. 56은 화면의 물리적인 버튼 총개수나 모든 가능한 상태 수를 뜻하지 않는다.
- 사진 출처 25개와 라이선스 25개, **외부 링크 50개를 각각 Android 터치로 실행**했다. 50개 모두 Chrome으로 전환되고 뒤로가기로 앱에 복귀했다. 외부 사이트 본문의 로딩 완료·HTTP 상태·내용 정확성까지 검증한 결과는 아니다.
- 초기 탐색에는 실제 WebView의 CDP 포인터 클릭을 사용했다. 좌우·상하 스와이프, 시스템 뒤로가기, 확대 범위, 주요 추천·복습·발음 버튼과 외부 링크는 Android 입력으로도 확인했다. 마우스와 터치의 결과가 달랐던 항목은 별도 구분했다.
- 63개 표현의 사진 앞면과 의미 화면, 대체 사진 3개를 캡처하고 한국어·영어·사진 대응을 검토했다.
- 원래 앱에서는 비파괴 탐색을 수행했다. 첫 실행·무료 제한·학습 기록 생성·성장 단계·초기화·손상 데이터는 **격리 QA 앱에서만** 시험했다.
- 콘텐츠 전수 확인에는 최대 10개로 구성한 유효 세션을 주입했다. 성장 0/1/5/10/29/30/60, 복습일, 학습시간 경계에도 테스트 기록을 주입했다. 사진 오류와 저장 실패는 격리 앱의 런타임에 고장을 주입해 재현했다. 이는 실제로 30일간 사용하거나 모든 먹이를 직접 획득했다는 의미가 아니다.

[전체 캡처 색인](SCREENSHOTS.md) · [버튼 실행 기록](actions.jsonl) · [버튼별 커버리지](BUTTON_COVERAGE.md) · [외부 링크 50개 결과](external-links-tested.json) · [한국어·영어 콘텐츠 전수 검토](CONTENT_REVIEW.md)

## 언어·현지화 범위

현재 제품은 **영어 UI·영어 의미 설명 + 한국어 학습 콘텐츠**를 지원한다. UI 언어 선택 기능은 없으며, 한국어 시스템에서도 영어 UI가 표시되는 정책이다. 따라서 일본어·중국어·스페인어 등의 UI 번역을 시험했다고 주장할 수 없다. 사진에 우연히 포함된 다국어 표기는 앱이 제공하는 번역 언어로 집계하지 않았다.

영어 화면 문구와 63개 영어 의미·설명, 한국어 학습 표현을 전수 검토했다. 심각한 의미 반전이나 한국어 누락 글리프는 발견하지 못했다. 개선이 필요한 영어 표현은 아래 Q-03~05에 기록했다. 영어권 특정 국가의 원어민 사용자 조사나 전문 번역가 감수까지 수행한 결과는 아니다.

신고 복사 시 보이는 한국어 클립보드 안내는 한국어로 설정된 Android 시스템의 UI다. 앱 영어 번역이 누락된 것으로 분류하지 않았다.

## 발견 사항

중요도는 P1=핵심 기능 사용 불가, P2=주요 사용성 저하, P3=조건부 UI 또는 문구 개선으로 구분한다. 이번 점검에서 P0·P2에 해당하는 확정 결함은 발견하지 못했다.

### Q-01 · P1 · 실기기에서 한국어 발음 재생 불가

- **근거 스크린샷:** [연습 카드 재생 실패](screenshots/qa-04-pronunciation.png), [자동 재생 실패](screenshots/qa-38-auto-audio.png), [Android 실제 터치로 재확인](screenshots/qa-native-audio-error.png)
- **설명:** 의미를 연 뒤 재생 버튼을 누르면 소리가 재생되지 않고 `Korean audio is unavailable. Try again, or keep learning with the written meaning.`이 표시된다. 설정의 자동 재생도 같은 결과다. 연습·학습·회상에서 발음 기능을 사용할 수 없다.
- **재현:** 카드 의미 열기 → 재생 버튼 터치. 또는 설정에서 자동 재생 켜기 → 다른 카드 의미 열기.
- **기대 / 실제:** 한국어 발음 재생 / 즉시 또는 대기 후 오류 안내. `speechSynthesis`와 `SpeechSynthesisUtterance`가 이 WebView에서는 모두 `undefined`다. 단순 음성 목록 로딩 지연으로 확인된 문제가 아니다.
- **수정 대상:** `prototype/app.js`의 `speak()`·`koreanVoice()` 및 Android 음성 연동 계층.
- **수정 방향:** Android에서는 네이티브 TextToSpeech 브리지 또는 적합한 플러그인으로 재생·중지·완료·오류를 처리한다. 한국어 엔진/데이터 지원 여부를 확인하고, 지원되지 않는 경우에는 실제 가능한 해결 방법을 안내한다. 웹 미리보기의 Web Speech 경로와 Android 경로를 구분한다. 이 환경에서 반복 재시도가 무의미한데도 `Try again`만 제안하는 안내도 함께 개선한다.
- **재시험:** 실제 기기의 연습·일반 학습·회상·자동 재생에서 소리 확인, 중지·화면 이탈·백그라운드에서 재생 취소, 한국어 데이터 미설치 상태의 안내 확인이 필요하다.

[실기기 음성 API 관찰값](speech-capabilities.json). 이 기기에는 Google TTS 패키지가 설치되어 있었으나, 한국어 음성 데이터의 설치 여부나 음질은 검증하지 않았다. 현재 확인된 직접 원인은 WebView 음성 API 부재다.

### Q-02 · P3 · 마우스 호버 상태에서 확대 `+` 기호 대비 저하

- **근거 스크린샷:** [마우스 클릭 뒤 150%](screenshots/qa-15-zoom.png), [실제 Android 터치 뒤 150% 정상 비교](screenshots/qa-zoom-native-plus.png)
- **설명:** CDP 마우스 입력으로 `+`를 누르면 밝은 호버 배경과 밝은 기호가 겹쳐 `+`가 거의 보이지 않는다. **실제 Android 터치에서는 재현되지 않았고 확대 기능은 정상 동작했다.** 터치 차단 결함으로 분류하지 않는다.
- **재현:** 사진 확대 열기 → 마우스 포인터를 `+` 위에 두고 클릭.
- **수정 대상:** `prototype/styles.css`의 공통 `.icon-button:hover`와 `.zoom-overlay .icon-button` 조합.
- **수정 방향:** 확대 화면의 호버 배경도 어둡게 유지하거나, 밝은 배경일 때 기호를 어둡게 표시한다. 일반 터치 결과와 마우스/포인터 결과를 모두 재시험한다.

### Q-03 · P3 · 학습시간 안내 영어가 자연스럽지 않음

- **근거 스크린샷:** [홈의 남은 학습시간](screenshots/qa-home-hero.png), [하루 학습 계획](screenshots/06-daily-practice.png)
- **설명:** `5:01 of active study to your daily leaf.`는 문장 구조가 생략되어 있고 `5:01`이 시각인지 기간인지 처음 보는 사람이 해석해야 한다. 목표 설명은 전달되지만 사용자에게 직접 행동을 안내하는 영어로 다듬는 편이 낫다.
- **수정 대상:** `prototype/app.js`의 `dailyCopy()`와 시간 표시 문자열.
- **수정 방향:** 예를 들어 `Study actively for 5 min 1 sec more to earn today’s leaf.`처럼 남은 기간과 보상을 명확히 표시한다. 완료·일시정지·1초 경계에서도 같은 표현 규칙을 유지한다. 보상 조건인 **5분 초과**를 5분 이상으로 바꾸지는 않는다.

### Q-04 · P3 · 복습 대상 1개일 때 영어 수 일치 개선

- **근거 스크린샷:** [1개 복습 대상이 있는 홈](screenshots/01-initial.png)
- **설명:** 제목은 `1 sign ready to review`인데 설명은 `Bring these signs back to mind.`로 복수형이다. 동작에는 영향이 없지만 상태에 맞춘 영어 현지화가 덜 마무리되어 보인다.
- **수정 대상:** `prototype/app.js`의 홈 복습 카드 렌더링.
- **수정 방향:** 1개일 때 `Bring this sign back to mind.`, 여러 개일 때 기존 복수형을 사용하거나 `A little review helps it stick.`처럼 수와 무관한 문구를 사용한다. 0/1/2개 상태를 재시험한다.

### Q-05 · P3 · 메뉴의 영어식 차용어를 학습자에게 더 친숙하게 설명

- **근거 스크린샷:** [자몽 에이드 의미](screenshots/content-exp_049-meaning.png), [카페 음료 묶음](screenshots/pack-11.png)
- **설명:** `Grapefruit ade`와 묶음의 `grapefruit ade`는 원본 메뉴의 영어 표기를 그대로 따라간 표현이다. 뜻이 틀렸다고 단정할 수는 없지만, 일반 영어 학습자에게 음료 종류가 바로 전달되는 표현은 아니다. **확정 오역보다는 현지화 개선 제안**으로 분류한다.
- **수정 대상:** `prototype/content/catalog.json`의 `exp_049` 영어 의미·설명 및 음료 묶음 설명.
- **수정 방향:** 대표 의미를 `Grapefruit drink`처럼 익숙하게 표시하고, 설명에 한국 카페 메뉴에서 `ade`라는 이름으로 볼 수 있음을 덧붙인다. 탄산 여부를 확인하지 않은 상태에서 모든 제품을 `soda`라고 단정하지 않는다. 원본 사진의 영어 문구 자체는 바꾸지 않는다.

## 화면과 기능 결과

| 화면 / 영역 | 실제 확인한 주요 동작 | 결과 / 증거 |
|---|---|---|
| 첫 화면 | Continue, 연습 화면의 상단 뒤로가기 | 통과 · [첫 화면](screenshots/qa-01-welcome.png), [뒤로가기](screenshots/qa-welcome-back-button.png) |
| 연습 | 위로 스와이프, Learn again, 완료 후 선택, 데모 건너뛰기 | 통과. 발음은 Q-01 · [의미 열기](screenshots/qa-03-practice-meaning.png) |
| 홈 | 설정, 패스 진입, 거북이, 묶음, 복습, 하단 탭 | 탐색 통과 · [홈](screenshots/01-initial.png) |
| 학습 묶음 목록 | 12개 묶음 각각 열기, 스크롤, 돌아오기, 전체 표현 학습 | 통과 · [목록 하단](screenshots/10-packs-bottom.png), [전체 표현 학습](screenshots/qa-all-signs-session.png) |
| 묶음 상세 | 무료/패스, 새 표현/이미 본 표현, 무료 사용 후 제한, 학습 시작 | 통과 · [무료 제한](screenshots/qa-24-free-limit-pack.png) |
| 학습 | 실제 좌우 스와이프, 의미 열기/접기, 평가 두 종류, Undo, 중단·재개 | 통과. 발음 제외 · [좌 스와이프](screenshots/qa-36-left-swipe.png), [재개](screenshots/qa-35-resumed.png) |
| 확대 | Full photo/Focus on sign, 확대·축소, 팬, 닫기 | 실제 터치 100~400% 통과. 마우스 조건은 Q-02 · [최대](screenshots/qa-zoom-max.png), [최소](screenshots/qa-zoom-min.png) |
| 신고 | 항목 5개 각각 선택, 미선택 복사 비활성, 복사, 의미 화면 복귀 | 통과. 실제 전송 기능은 설계상 없음 · [복사](screenshots/qa-18-copy.png) |
| 학습 결과 | 평가 요약, Undo 후 마지막 카드 복귀, 홈, 다음 학습, 회상 진입 | 통과 · [무료 결과](screenshots/qa-20-result-free.png), [패스 결과](screenshots/qa-29-result-pass.png) |
| 복습 | 무료 잠금, 패스 빈 상태, 복습일 도래, Learn again | 통과 · [도래](screenshots/qa-review-due.png), [빈 상태](screenshots/qa-review-empty.png) |
| 회상 | 앞면·의미, 의미 전 Next 비활성, 다음 카드, 완료 후 결과, 사진 오류 재시도 | 통과. 발음 제외 · [앞면](screenshots/qa-26-recall-front.png), [의미](screenshots/qa-27-recall-back.png) |
| 하루 학습 계획 | 추천 묶음 미리보기·복귀, 원래 화면으로 복귀, 복습·회상 추천 | 통과 · [새 표현 추천](screenshots/qa-plan-unseen.png), [미리보기](screenshots/qa-plan-pack-preview.png) |
| 내 거북이 | 무료 잠금, 확대, 비교, Feed one/all, 1/5/10 이야기·30 진화 | 테스트한 단계 통과 · [레벨 2](screenshots/growth-30.png), [레벨 3](screenshots/growth-60.png), [진화 보상](screenshots/reward-29.png) |
| 거북패스 | 안내 전체 스크롤, 체험 켜기/종료, 재체험 후 성장 보존 | 통과. 실제 과금 아님 · [종료](screenshots/qa-end-pass.png), [성장 유지](screenshots/qa-reactivated-growth.png) |
| 설정 | 자동 재생 스위치 상태 저장, 초기화 취소·확정, 출처 진입 | 통과. 실제 재생 효과는 Q-01 · [설정](screenshots/02-settings.png), [초기화](screenshots/qa-reset-complete.png) |
| 사진 출처 | 25개 출처 + 25개 라이선스 각각 외부 열기·복귀 | 앱 전환 50/50 · [복귀](screenshots/qa-credits-links-return.png) |

## 경계·오류 상태 결과

| 항목 | 결과와 증거 | 검증 방법 |
|---|---|---|
| 앱 내 뒤로가기 | 모달/의미를 우선 닫고 상위 화면으로 복귀 | 실제 Android Back 입력 · [의미 접힘](screenshots/qa-native-back-folds-meaning.png) |
| 홈에서 뒤로가기 | 앱이 백그라운드로 이동하고 런처 표시. 재실행 가능 | 실제 입력 · [관찰 로그](native-back-zoom.json) |
| 세션 교체 | 계속하기·새로 시작·취소 모두 실행 | [교체창](screenshots/qa-32-replace-session.png) |
| 무료 하루 제한 | 첫 세션 완료 후 다른 묶음의 신규 학습이 패스 안내로 연결 | 실제 QA 세션 완료 · [제한](screenshots/qa-24-free-limit-pack.png) |
| 먹이 시간 경계 | 300000ms 주입 후 실제 활동으로 초과 시 먹이 1개 지급 | 시간 상태 주입 + 실기기 경과 · [화면](screenshots/qa-timer-earned.png), [상태](daily-threshold-state.json) |
| 성장 단계 | 0/1/5/10/29/30/60의 일반·확대·이야기 화면에서 캐릭터 잘림 미발견 | 단계별 기록 주입. 모든 애니메이션 프레임을 검증한 결과는 아님 |
| 사진 오류 | Retry로 복구, Skip 후 결과에서 같은 세션으로 재시도 | 잘못된 이미지 런타임 주입 · [오류](screenshots/qa-photo-error.png), [복구](screenshots/qa-photo-recovered.png) |
| 저장 실패 | 오류창 표시, Cancel, 쓰기 복구 후 Retry 가능 | QA 앱의 Storage.setItem에 임시 오류 주입 · [오류](screenshots/qa-write-error.png), [복구](screenshots/qa-write-recovered.png) |
| 저장 데이터 손상 | 자동 초기화 없이 경고. 재읽기·설정·명시적 초기화 가능 | QA 앱에 잘못된 JSON 주입 · [경고](screenshots/qa-read-error.png), [확인창](screenshots/qa-read-error-reset-confirm.png) |
| 오프라인 | 이미 로드된 앱에서 WebView 네트워크를 차단한 상태로 사진 표시·평가·다음 카드 진행 | CDP 네트워크 차단. 기기 전체 비행기 모드나 오프라인 콜드 스타트 시험은 아님 · [다음 카드](screenshots/qa-offline-next.png) |

## 미검증·범위 밖

- 다른 Android 기종/버전, iOS, 태블릿, 가로 화면, 시스템 글자 확대, TalkBack 전체 탐색은 미검증이다.
- 실제 결제·구독·환불·로그인·서버 동기화는 현재 앱의 실제 구현 범위가 아니므로 성공 판정하지 않았다.
- 다른 탭과의 동시 쓰기 충돌 UI는 단일 Android WebView 환경에서 재현하지 않았다. 관련 버튼을 실행했다고 집계하지 않았다.
- 발음 재생이 시작되지 않아 실제 음질·정확한 발음·재생 중 Stop 상태는 검증할 수 없었다. Q-01 수정 후 재시험해야 한다.
- 날짜를 넘기는 30일 장기 사용, OS 시간대 전환, 실제 저장 공간 고갈, 프로세스 강제 종료 중 쓰기, 앱 삭제 후 복원은 수행하지 않았다. 저장 실패·성장·시간 경계는 위에 명시한 격리 fixture 방식으로 점검했다.
- 두 손가락 핀치 제스처는 전수 검증하지 않았다. 확대 버튼과 단일 손가락 팬, 실제 상하·좌우 스와이프는 확인했다.
- 외부 사이트 50개의 페이지 본문·실시간 가용성은 추가 링크 검증이 필요하다. 이번 결과는 각 링크의 외부 앱 열기와 앱 복귀 동작이다.

우선순위는 **Q-01 Android 발음 연동 수정 → 해당 실기기 발음 재시험 → 조건부 호버·영어 문구 정리**다. 본 보고서는 관찰한 범위의 결과이며, 미검증 항목까지 포함한 무결함 판정은 아니다.
