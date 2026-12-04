# 제타 미니게임

입력창에 `/`를 입력하면 명령어 목록을 표시합니다. 입력창의 ↑·↓로 명령어를 선택하고 Enter로 실행하거나 항목을 직접 클릭합니다. 현재는 `/제비뽑기`의 시작 화면과 닫기까지 연결했습니다.

목록을 처음 열면 자동 선택하지 않으며, 정확한 `/제비뽑기` 입력은 해당 항목을 선택합니다. 선택하지 않은 알 수 없는 입력은 Enter나 전송 버튼으로 일반 메시지를 보낼 수 있습니다. Shift+Enter와 한글 조합 중 Enter는 실행하지 않습니다. Escape는 입력을 유지한 채 목록을 닫고, 입력을 바꾸면 다시 표시합니다.

기존 2번 구현은 롤백했습니다. 채팅방 확인·게임 실행 수명·맥락 추출·추첨·API 호출은 다음 작업입니다. 전송 버튼을 누르는 실행도 2번에서 연결합니다. 목록 표시만으로 게임이나 API가 호출되지 않으며, 선택한 명령어를 실행하면 입력을 비우고 시작 화면을 엽니다.

## 빌드와 실행

Node.js 22 이상에서 실행합니다.

```sh
npm ci
npm run build
```

`dist/manifest.json`과 `dist/content.js`가 생성됩니다. 크롬의 `chrome://extensions`에서 개발자 모드를 켜고 `dist`를 압축해제된 확장으로 불러옵니다. 빌드 후에는 확장과 제타 탭을 모두 새로고침합니다. `npm run dev`는 변경 사항을 감지해 다시 빌드합니다.

## 코드와 규칙

명령어 목록 코드는 `src/features/command-menu`에 모았습니다. `commands.ts`는 목록 데이터, `connectComposer`는 제타 입력과 화면 영역 연결, `getMenuLayout`은 표시 조건과 위치 계산을 맡습니다. `useCommandMenu`가 목록 상태와 키보드 동작을 관리하고 `CommandList`가 선택 상태를 표시합니다. `CommandLauncher`가 실행할 기능을 연결하며, `LotDrawing`은 현재 최소 시작 화면만 표시합니다.

목록과 시작 화면은 같은 Shadow DOM에서 렌더링합니다. 이전에 보고된 프레임 출처 오류를 고친 연결 코드는 `src/integrations/zeta/roomMessaging.ts`에 보존했습니다. iframe의 `src`를 현재 출처로 간주해 미리 전송하지 않습니다.

[기능 명세](제타_제비뽑기_미니게임_기능명세.md), [개발 가이드](docs/development-guide.md), [디자인시스템](docs/design-system.md)을 기준으로 개발합니다. 스타일 값은 [스타일 토큰](docs/style-tokens.md)과 `src/styles/tokens.css`를 따릅니다. 함수형 구현, 역할에 맞는 이름, 맥락별 개행과 UI·로직 분리를 유지합니다.

## 검증

`npm test -- command-menu.spec.mjs`는 설치된 Chrome에서 명령어 목록의 사용자 행동을 검증합니다. 테스트용 상위 페이지와 채팅 프레임으로 실제 서비스 응답을 대체하며 외부 요청은 차단합니다. 목록 표시·숨김, 방향키 선택, Enter·클릭 실행, 일반 전송, 줄바꿈과 Escape, 스크롤 후 사용을 확인합니다.

에이전트는 타입 검사·빌드·문법 검사까지만 수행하며 브라우저 테스트는 실행하지 않습니다. 실제 제타와 OS 한글 조합은 사용자가 확인합니다. `command-execution.spec.mjs`와 `recent-conversation.spec.mjs`는 이후 2·3번의 기준으로 보존했으며 현재 구현의 통과 대상으로 보지 않습니다. UI 표현 자동테스트와 단순 함수의 단위테스트는 작성하지 않습니다.

환경 파일과 비밀 값은 읽거나 출력하지 않습니다. `.codex/config.toml`의 접근 제한 설정도 유지합니다. 실제 파일 차단 여부는 현재 세션의 권한과 구분하며, API 키가 필요한 실제 호출은 사용자가 검증합니다. [제타 연결 조사](docs/integration-check.md)의 과거 기록은 현재 구현 상태와 구분해 참고합니다.
