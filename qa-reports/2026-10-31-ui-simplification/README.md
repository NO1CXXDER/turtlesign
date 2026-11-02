# 버튼 간소화와 성장 상세 통합 · 0.10.8

사용자 승인 후 Home·My turtle·성장 상세/보상·Result를 정리했다. 현재 기능의 접근 경로를 유지하면서 같은 목적의 버튼을 줄이고 상태에 맞는 조작을 표시했다. HTML·Android 웹 자산·PRD/SRS·README를 함께 갱신했다.

## 판단 근거

[NN/g 사용성 원칙](https://www.nngroup.com/articles/ten-usability-heuristics/)의 최소주의·인지 우선·사용자 통제·오류 복구와 [Android 접근성 지침](https://developer.android.com/guide/topics/ui/accessibility/apps)의 조작 설명·터치 영역을 참고했다. 모든 화면에 버튼 하나만 강제하는 규칙으로 해석하지 않았다. Learn again/Know it은 서로 다른 학습 선택이고, 뜻 보기 버튼은 스와이프의 명시적 대체 조작이므로 유지했다.

## 변경

- Home: 복습 대상이 없으면 빈 바로가기를 생략한다. 대상이 있으면 수량을 명확히 표시한다. 먹이가 있으면 주요 방문 CTA를 사용하고 시간 영역의 같은 방문은 제거한다.
- My turtle: 같은 화면으로 가는 Visit your turtle과 별도 Then & now 진입을 제거한다. 급여는 0개/1개/여러 개에 따라 안내만/Feed one/Feed one+Feed all을 표시한다. 급여 영역을 시간 안내 앞으로 이동했다.
- Growth details: 현재 모습 확대와 접힌 첫날 비교를 한 창으로 묶었다. 초기 성장 0에서는 비교를 생략한다. 본문만 스크롤하고 제목/닫기를 유지한다. 키보드로 비교를 펼치고 Back으로 닫을 수 있다.
- 급여 보상: My turtle에서 급여하면 Done만 표시한다. 버튼 소멸 뒤에는 남은 Feed one 또는 먹이 상태 안내로 포커스를 돌린다. 저장은 한 번이며 실패/재시도 동작을 유지한다.
- Result: 하단 다음 행동과 중복되던 보조 홈 링크를 제거했다. 상단 홈 복귀의 접근성 이름은 Back to home으로 명확히 했다. 다른 다음 행동이 없는 무료 완료 화면은 하단 홈 완료 버튼을 유지한다. Undo·선택형 회상·사진 재시도를 유지했다.

## 표시 버튼 수

동일한 390×844 상태에서 측정한 HTML button 수다. 화면에 렌더되는 버튼을 세며 스크롤 밖의 버튼도 포함한다. 숨김 버튼은 제외하고 비활성 버튼은 포함한다. 성장 상세의 네이티브 비교 펼침(summary) 1개는 button 수에 포함하지 않는다. 사용자 행동 횟수나 사용성 개선율을 실험으로 측정한 결과는 아니다.

| 상태 | 변경 전 | 변경 후 |
| --- | ---: | ---: |
| Home · 무료 | 9 | 9 |
| Home · 패스/복습 없음 | 11 | 10 |
| Home · 복습 있음 | 11 | 11 |
| Home · 오늘 먹이 사용 완료 | 12 | 10 |
| My turtle · 먹이 0개 | 10 | 6 |
| Home · 먹이 1개 | 13 | 11 |
| My turtle · 먹이 1개 | 10 | 7 |
| My turtle · 먹이 3개 | 10 | 8 |
| Result · 무료 | 3 | 3 |
| Result · 패스 | 6 | 5 |
| 급여 보상 | 2 | 1 |

원자료: [변경 전](before-buttons.json), [변경 후](after-buttons.json).

## 화면

| 상태 | 변경 전 | 변경 후 |
| --- | --- | --- |
| 먹이 없음 | ![변경 전](screenshots/before-turtle-food-0.png) | ![변경 후](screenshots/after-turtle-food-0.png) |
| 먹이 1개 | ![변경 전](screenshots/before-turtle-food-1.png) | ![변경 후](screenshots/after-turtle-food-1.png) |
| 급여 보상 | ![변경 전](screenshots/before-feed-reward.png) | ![변경 후](screenshots/after-feed-reward.png) |
| 패스 결과 | ![변경 전](screenshots/before-result-pass.png) | ![변경 후](screenshots/after-result-pass.png) |

성장 상세의 [확대](screenshots/after-growth-details.png)·[전후 비교](screenshots/after-growth-comparison.png), [320px 비교/키보드 스크롤](screenshots/320-growth-comparison.png)을 확인했다.

## 검증 결과

- `ui-simplification-qa.cjs`: 320×568·390×844, 무료/패스 잠금과 탐색, 빈/유효 복습, 먹이 0/1/2/3, 0/30cm, 비교 펼침·키보드 스크롤·닫기/Back, 급여 1→0/2→1/전체→0의 포커스, 저장 실패/재시도, 뜻·평가·Undo·회상·결과 복귀 통과. [결과](flow-results.json).
- `growth-animation-qa.cjs`: 두 화면 크기의 12개 단일/전체 급여, 중간 프레임·비율·화면 맞춤·저장 1회·모션 감소·중단/재실행 통과.
- `home-suggestions-qa.cjs`, `journey-qa.cjs`, `usability-qa.cjs`, `pass-edge-qa.cjs`: 홈 상태·묶음/진행 세션·무료 한도·보상·사진 재시도·긴 뜻·학습 시간·저장 오류 회귀 통과.
- `android-back-qa.cjs`, `sync-timer-qa.cjs`, `turtle-neck-qa.cjs`: Home 종료 요청·모달/뜻/세션 복귀·두 탭 저장 보호·시간 집계·0~365개 목 형태 통과.
- Android 디버그 APK 빌드 통과. 글자 확대/모든 보조 기술의 실제 사용자 검증이나 정량 사용성 실험을 수행한 것은 아니다.

## 실기기

잠금 해제 후 Galaxy S22(SM-S901N)의 기존 기록을 무시된 로컬 백업 경로에 백업하고 0.10.8을 업데이트 설치했다. `scripts/ui_simplification_device_qa.cjs`로 현재 먹이 수의 조건부 조작, 성장 상세/전후 비교, 닫기 표시, 실제 Android Back의 모달·My turtle·Review·Settings/출처 이동을 확인했다. 업데이트 전후 localStorage 원문이 완전히 같았으며 먹이 0개·누적 성장 30cm를 보존했다. 기기에서 급여/초기화/체험 전환은 하지 않았다. 다른 먹이 수와 급여 시나리오는 격리된 브라우저에서 검증했다.

[실기기 결과](device-results.json), [홈](screenshots/device-home.png), [거북이](screenshots/device-final-turtle.png), [성장 확대](screenshots/device-growth-details.png), [전후 비교](screenshots/device-growth-comparison.png).

실기기 스크립트는 명시적 CDP URL·기기 번호·ADB 경로·업데이트 전 원문 백업 파일을 요구한다. 사용자 기록 원문은 공개 QA 보고서에 포함하지 않았다.
