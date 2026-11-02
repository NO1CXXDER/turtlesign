# nubigo 0.10.9 · 탭 구성 변경 전 체크포인트

현재 Home / Review / My turtle 세 탭과 하루 활동 학습 5분 초과 보상 조건을 보존한다. 논의 중인 Turtle / Review 통합과 세션 완료 보상은 아직 구현하지 않았다.

## 이번에 보존하는 변경

- 승인 nubigo 로고, Android launcher/adaptive/monochrome 아이콘과 시작 화면. 기존 앱 ID와 schema 1 기록 유지.
- 거북이 목 성장 연결과 확대/급여 애니메이션 개선, 불필요한 버튼과 고정 이야기 영역 정리.
- 홈 제목 Home, 플랜 배지 위치, 저장 세션 문구 축소, 일일 학습 카드 설명 축소.
- 세 탭의 환경설정, 설정 진입 탭으로 복귀 및 스크롤 보존. 학습 묶음은 전체 목록으로 진입.

## 이번 커밋 전 검증

실제 사용 중인 프로젝트(`/Users/hoseo/Documents/ChatGPT/중간 프로젝트`)에서 수행했다.

- `brand-qa.cjs`: 승인 로고, 온보딩/홈, 파비콘, 기존 기록 유지, 오프라인 320/390px 통과.
- `home-suggestions-qa.cjs`: 12개 학습 묶음 진입, 검색, 상세/목록 복귀, 무료/패스 및 기록 유지 통과.
- `settings-tabs-qa.cjs`: 세 탭, 무료/패스, 320/390px, 설정 버튼 크기/겹침, UI 및 Android Back 계약, 원래 탭 복귀 통과.
- `android-back-qa.cjs`: 홈 종료 계약, 모달/의미/세션/설정/크레딧/오류 상태 Back 통과.
- `growth-animation-qa.cjs`: 12개 급여 시나리오, 목 길이의 연속 증가, 얼굴/몸 비율, 연결부 레이어, 잘림/중복 저장 방지 통과.
- `ui-simplification-qa.cjs`: 조건별 버튼, 보상·급여·상세/비교·포커스·재시도·결과/Undo/회상 통과.
- 웹 재생성, Capacitor sync, Java 21 `:app:assembleDebug --offline --console=plain` 성공. 휴대폰에는 설치하지 않았다.

브라우저 결과: [브랜딩](brand/browser-results.json), [UI 회귀](ui/flow-results.json).
