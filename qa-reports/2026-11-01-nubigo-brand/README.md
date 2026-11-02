# nubigo 로고와 이름 적용 · 2026-11-01 · 0.10.9

사용자가 선택한 최종 로고(왼쪽 눈을 올려 두 눈을 같은 높이로 맞춘 버전)를 앱에 적용했다. PNG 원본은 다시 생성하지 않고 프로젝트에 그대로 복사했다. 이번에는 사용자 요청에 따라 파일과 APK까지만 준비했으며 휴대폰에 설치하지 않았다.

## 적용 범위

- Welcome/Home의 로고와 nubigo 이름, 독립 HTML 제목·미리보기 브랜드·파비콘, 다른 탭 제어 안내의 제품명을 갱신했다.
- Android 앱/활동 표시 이름, 5개 밀도 launcher PNG와 legacy fallback, API 26 이상 adaptive icon, API 33 이상 단색 아이콘을 갱신했다.
- 시작 테마에 AndroidX SplashScreen과 새 아이콘을 연결했다. 이전 기본 splash PNG는 공용 nubigo 로고를 쓰는 리소스로 대체했다.
- 인앱 로고는 40px이며 옆에 읽을 수 있는 nubigo 이름을 둔다. 거북패스 명칭/정책과 성장 캐릭터 PNG는 유지했다.

## 원본과 파생 자산

승인 원본: [nubigo-logo-source.png](../../prototype/assets/nubigo-logo-source.png). 웹 로고: [nubigo-logo.png](../../prototype/assets/nubigo-logo.png).

원본 SHA-256: `0acc9f3ae22584ee4b279c7ef211a0d4a67c9745dd6ada78e923ada29638ec5a`. 승인 이미지와 바이트 단위로 일치한다. `scripts/build_brand_assets.py`는 연결된 흰 외곽 투명화·리사이즈·Android 마스크 여백 및 단색 레이어만 처리한다. 그림을 다시 그리거나 눈/입/글자 배치를 바꾸지 않았다.

Android 자산은 [공식 adaptive icon 지침](https://developer.android.com/develop/ui/compose/system/icon_design_adaptive)을 참고해 108dp 레이어 중앙에 64dp 아트를 배치했다. [시작 화면 지침](https://developer.android.com/develop/ui/views/launch/splash-screen)에 따라 시작 테마와 아이콘을 연결했다. 원형·둥근 사각형·단색 표현은 아래 자산 미리보기이며 실제 기기의 OS 캡처가 아니다.

![Android 마스크 자산 미리보기](screenshots/icon-masks.png)

## 앱 화면

| 320×568 Home | 390×844 Home |
| --- | --- |
| ![320px](screenshots/home-320.png) | ![390px](screenshots/home-390.png) |

온보딩: [320px](screenshots/welcome-320.png), [390px](screenshots/welcome-390.png).

## 검증

- `brand-qa.cjs`: 정확한 로고 PNG·파비콘·nubigo 제목/이름, 320/390px 표시, 오프라인/오류 없음, 기존 schema 1 기록의 학습·먹이·성장이 탐색으로 바뀌지 않음을 확인했다. [결과](browser-results.json).
- 앱 ID `com.turtlesign.app`, 저장 키 `sign-korean-design-v02`, schema 1과 기존 Web Locks·네이티브/JS 통신 이름을 유지했다. 브랜드 변경에 따른 삭제/마이그레이션을 수행하지 않는다.
- `android-back-qa.cjs` 통과. `ui-simplification-qa.cjs`로 상태별 버튼·성장 상세·키보드/Back·급여·저장 실패 재시도·결과/Undo 회귀를 통과했다. 고정 시간 대기로 불안정했던 키보드 End 검사는 실제 스크롤 완료 조건을 기다리도록 정리했다. [결과](ui-regression/flow-results.json).
- 원본 해시·Android label/legacy/adaptive/monochrome 리소스 연결·밀도별 크기 확인 통과. [자산 검사](asset-results.json).
- Java 21 `:app:assembleDebug --offline` 성공. [APK 메타데이터](apk-badging.txt): 이름 nubigo·버전 0.10.9·기존 앱 ID·새 아이콘 참조를 확인했다.
- 휴대폰 연결/설치 및 실제 OS 시작 화면은 이번 요청의 검증 범위에 포함하지 않았다. 실행 가능한 에뮬레이터도 구성되어 있지 않아 브라우저/정적 리소스 검사와 APK 빌드를 실기기 검증으로 표현하지 않는다.

## 재생성

원본을 변경할 때 Pillow가 설치된 Python 3에서 `npm run brand:build`, 이후 `npm run android:sync`와 Android 빌드를 실행한다. 브랜드 PNG는 프로젝트 자산에서 읽고 외부 생성 이미지 경로에 의존하지 않는다. 이전 turtle-logo.svg는 이력용으로 남기며 런타임에서는 참조하지 않는다.
