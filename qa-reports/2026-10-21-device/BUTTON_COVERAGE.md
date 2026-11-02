# 버튼 검증 커버리지

실제 WebView 클릭과 Android 터치의 실행 로그를 집계했다. 일반 클릭과 터치 실행 281회, 동작 식별자 56종. 별도 외부 링크 50회는 이 집계에 포함하지 않는다. 원본 앱의 타일 탐색 일부는 Playwright 직접 선택으로 실행되어 클릭 로그 집계에서 빠져 있으나 캡처 증거에 포함된다.

관찰한 활성 동작 중 실행 기록이 없는 식별자: **없음**. 모든 가능한 데이터 상태의 버튼을 방문했다는 뜻은 아니다. 오디오 재생 중 중지와 동시 쓰기 충돌은 별도 미검증이다.

| 동작 | 실행 횟수 | 입력 방식 | 판정 |
|---|---:|---|---|
| `activate-pass` | 3 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `audio` | 3 | Android 터치, 실기기 WebView 클릭 | 실패 Q-01: 재생 불가 |
| `begin-recall` | 2 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `cancel` | 16 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `choose-packs` | 2 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `close-session` | 6 | Android 터치, 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `compare-growth` | 1 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `confirm-reset` | 2 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `copy` | 1 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `credits` | 2 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `daily-practice` | 3 | Android 터치, 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `difficult` | 1 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `due` | 1 | Android 터치 | 검사한 흐름에서 진행 가능 |
| `end-pass` | 1 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `exit-recall` | 1 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `feed` | 6 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `feed-all` | 1 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `home` | 3 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `issue` | 1 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `issue-back` | 1 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `know` | 69 | Android 터치, 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `learn` | 3 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `modal-new` | 1 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `modal-resume` | 1 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `next-recall` | 2 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `open-bundle` | 24 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `packs` | 8 | Android 터치, 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `pass` | 4 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `photo-view` | 2 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `practice` | 3 | Android 터치, 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `practice-bundle` | 1 | Android 터치 | 검사한 흐름에서 진행 가능 |
| `practice-origin` | 1 | Android 터치 | 검사한 흐름에서 진행 가능 |
| `practice-return` | 1 | Android 터치 | 검사한 흐름에서 진행 가능 |
| `read-settings` | 1 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `reset` | 3 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `result-home` | 4 | Android 터치, 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `resume` | 14 | Android 터치, 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `retry-photo` | 2 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `retry-read` | 1 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `retry-unavailable` | 1 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `retry-write` | 1 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `review` | 5 | Android 터치, 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `reward-turtle` | 3 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `select-issue` | 5 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `settings` | 8 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `skip` | 1 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `start` | 1 | Android 터치 | 검사한 흐름에서 진행 가능 |
| `start-bundle` | 5 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `toggle-audio` | 5 | 실기기 WebView 클릭 | 설정 저장은 정상; 실제 자동 재생은 Q-01 |
| `turtle` | 16 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `turtle-zoom` | 8 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `undo` | 3 | 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `welcome` | 1 | Android 터치 | 검사한 흐름에서 진행 가능 |
| `zoom` | 2 | Android 터치, 실기기 WebView 클릭 | 검사한 흐름에서 진행 가능 |
| `zoom-in` | 7 | Android 터치, 실기기 WebView 클릭 | 터치 정상; 마우스 호버는 Q-02 |
| `zoom-out` | 7 | Android 터치, 실기기 WebView 클릭 | 터치 정상; 마우스 호버는 Q-02 |

추가 확인: 12개 학습 묶음 각각 열기, 신고 유형 5개 각각 선택, 사진 출처/라이선스 링크 50개 각각 Android 터치로 열기 및 뒤로가기 복귀.

비활성 버튼(연습 전 선택, 의미 확인 전 회상 Next, Undo 불가, 먹이 0개의 Feed, 확대 최솟값/최댓값, 신고 유형 선택 전 Copy)은 활성 버튼 집계에서 제외하고 상태를 확인했다. 마우스 자동화의 비활성 버튼 대기 오류는 앱 결함으로 세지 않았다.
