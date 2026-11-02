# 거북이 성장 애니메이션 QA · 2026-10-31

대상: TurtleSign 0.10.6 / Chrome / Android용 번들 `www/index.html` 및 독립 `design.html`. 현재 휴대폰은 연결되지 않아 실기기 설치·렌더링은 확인하지 않았다. 모든 테스트는 격리된 브라우저의 예시 기록을 사용하며 사용자의 휴대폰 기록은 변경하지 않았다.

## 발견과 수정

| 중요도 | 근거 | 재현 결과 / 대상 / 수정 |
|---|---|---|
| P2 | [수정 전 홈에 뒤늦게 뜬 보상창](screenshots/before-navigation.png) | 29개에서 급여 후 약180ms에 Home 이동, 600ms 대기 시 Home 위로 보상창이 뜸. `feed`의 지연 팝업을 제거하고 즉시 확대 성장 창을 표시. 닫기·Back·화면 이동은 타이머/프레임을 종료하고 저장 결과는 유지. 재검사에서 지연 팝업 없음. |
| P2 | [급여 시작](screenshots/feeding-start.png) · [중간](screenshots/feeding-mid.png) · [완료](screenshots/feeding-complete.png) | 초기 0~1개 거북이는 메인 성장 영역에서 너무 작아 짧은 변화를 보기 어려움. 급여 즉시 큰 모습으로 보여주며 90ms 준비, 520ms 보간, 110ms 마무리. 본문 위치를 보존하고 모션 감소는 최종 모습으로 즉시 표시. |
| P3 | [수정 전 단계](screenshots/before-stages.png) · [수정 후 단계](screenshots/after-stages.png) | 목 끝선이 원본 몸 위에 그려지는 구조를 확인. `growthTurtle`을 목→원본 몸→원본 머리 순서로 바꾸고 크림색을 원본 접합부에 맞춰 끝선 중첩을 줄임. 원본 PNG는 변경하지 않음. |

얼굴·몸의 세로 늘어짐 자체는 수정 전에도 재현되지 않았다. 수정 후 모든 검사 프레임에서 머리/몸의 원본 이미지 크기와 가로·세로 배율이 같고 팔·등딱지는 몸에 붙어 있음을 확인했다. 목을 길게 보여주는 제품 컨셉과 물리적인 해부학적 사실성은 구분한다.

## 검증

- 0·1·5·10·29·30·31·60·90·365개 성장 형태와 확대/비교 화면을 점검했다.
- 320×568, 390×844에서 0→1 / 1→2 / 29→30 / 0→30 / 60→61 / 365→395, 총12개 급여 조합의 시작·중간·완료 프레임을 고정 시계로 확인했다. [프레임 수치](motion-results.json)
- 목 길이의 역행/NaN 없음, 원본 머리/몸 비율 유지, 화면 영역 안 전체 표시, 고유 SVG 정의를 확인했다.
- 급여당 저장1회, 추가 입력 무시, 닫기·Back·Home 이동·재실행 후 먹이/성장 보존, 지연 팝업 없음, 본문 위치 복원을 확인했다.
- 저장 실패/재시도 원자성, 두 탭 충돌 보호, 패스 권한과 하루 먹이 상한, 모션 감소를 회귀 검사했다.
- `turtle-neck-qa.cjs`, `growth-animation-qa.cjs`, `growth-qa.cjs`, `pass-qa.cjs`, `pass-edge-qa.cjs`, `sync-timer-qa.cjs`가 통과했다. `android-back-qa.cjs`·`content-metadata-qa.cjs`와 Android debug APK 빌드도 통과했다.

현재 변경에는 기존 Home 상단의 중복 My turtle 바로가기 제거가 포함되어 있다. 하단 My turtle 탭은 유지한다.
