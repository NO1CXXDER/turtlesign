# TurtleSign

한국을 방문했거나 방문할 외국인을 위한 실제 간판 사진 기반 한국어 학습 앱의 설계 및 인터랙티브 프로토타입입니다.

- [통합 PRD·SRS](PRD_SRS.md)
- [인터랙티브 HTML](design.html): 브라우저에서 직접 열 수 있습니다.
- [프로토타입 개발·검증 안내](prototype/README.md)
- [사진 출처와 라이선스](prototype/assets/sources.json)

## 빌드

Python 3 환경에서 다음을 실행합니다. 이미지와 캐릭터는 HTML에 포함되므로 결과물은 단일 파일로 실행됩니다.

```sh
python3 prototype/build.py
```

수정 원본은 `prototype/template.html`, `prototype/styles.css`, `prototype/app.js`, `prototype/build.py` 및 `prototype/assets/`입니다. 원본 변경 후 `design.html`도 다시 빌드해 함께 커밋합니다. 실제 결제는 없으며 거북패스는 체험 전환으로 시연합니다.

## 검증

Playwright와 Google Chrome을 사용할 수 있는 Node.js 환경에서 실행합니다.

```sh
node prototype/pass-qa.cjs
node prototype/pass-edge-qa.cjs
node prototype/growth-qa.cjs
node prototype/journey-qa.cjs
node prototype/first-flow-qa.cjs
node prototype/readability-growth-qa.cjs
```

테스트는 별도의 브라우저 컨텍스트를 사용합니다. 캡처 결과 `prototype/qa/`는 Git에 포함하지 않습니다. 기존 `prototype/qa.js`는 초기 학습 흐름 검증 스크립트로 현재 권한 정책과 일부 기대값이 다릅니다.

## 브랜치와 커밋

- `main`: 검증된 시연 기준 버전.
- `codex/작업명`: `main`에서 분기하는 작업 브랜치. 예: `codex/learning-packs`.
- 문서와 코드를 같은 변경 단위로 수정·검증·커밋하고 PR로 `main`에 병합합니다.
- 병합 후 작업 브랜치를 삭제합니다. 별도 `develop` 브랜치는 사용하지 않습니다.

## 자산

사진별 저작자·원본 링크·이용 조건은 `prototype/assets/sources.json` 및 앱의 Photo credits 화면에 기록되어 있습니다. 거북이 로고와 캐릭터는 이 프로젝트의 디자인 자산입니다. 사진의 개별 라이선스가 저장소 전체에 적용되는 것은 아닙니다.
