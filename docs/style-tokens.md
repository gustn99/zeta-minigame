# 제타 스타일 토큰

2026-12-04 크롬에서 [제타 홈](https://zeta-ai.io/ko), 채팅 프레임(`frame.pingpong.ai`), 채팅 메뉴를 탐색했다. 렌더링된 요소의 computed style과 접근 가능한 CSS 규칙을 확인했다. 아래 값은 확인한 다크 화면의 스냅샷이며 제타의 공식 디자인 시스템 전체를 의미하지 않는다. 라이트 테마는 아직 정의하지 않았다. 게임용 종이 표현은 2026-12-05 기존 중성색을 조합해 확장 규칙으로 추가했다.

토큰 원본은 `src/styles/tokens.css`다. [Tailwind CSS의 @theme](https://tailwindcss.com/docs/theme)로 색상·글꼴·간격·모서리·타이포그래피를 정의하고, `src/styles/extension.css`에서 불러온다. 요소의 목적에 따른 사용 규칙은 [디자인시스템 가이드](design-system.md)를 따른다.

## 색상

제타 CSS의 기존 이름과 값을 유지했다. Tailwind 기본 색상 팔레트는 비워서 제타의 `gray-700`이 Tailwind 기본 `gray-700`과 혼동되지 않게 했다.

| 토큰 | 값 | 확인 근거 |
| --- | --- | --- |
| `primary-200` | `#A799FF` | 채팅 프레임 `.text-primary-200`, `.bg-primary-200` |
| `primary-300` | `#7C67FF` | caret, border 및 text 클래스 |
| `primary-400` | `#6728FF` | 전송 버튼 배경 |
| `primary-500` | `#5220CC` | 전송 버튼 hover/active CSS 규칙 |
| `gray-main` | `#151516` | 홈·채팅 body 배경 |
| `gray-sub1` | `#212122` | 채팅 입력창 배경 |
| `gray-sub2` | `#333333` | 채팅 프레임 배경·hover 클래스 |
| `gray-sub3` | `#525457` | 채팅 프레임 배경 클래스 |
| `gray-50` | `#F9FAFB` | 채팅 프레임 text 클래스 |
| `gray-100` | `#F3F4F6` | 채팅 프레임 text 클래스 |
| `gray-200` | `#E5E7EB` | 채팅 메뉴 버튼 글자 |
| `gray-300` | `#D1D5DB` | 채팅 프레임 text 클래스 |
| `gray-400` | `#9CA3AF` | 채팅 프레임 text 클래스 |
| `gray-500` | `#858D9B` | 채팅 프레임 text 클래스 |
| `gray-600` | `#737883` | 채팅 프레임 text 클래스 |
| `gray-700` | `#595B63` | 채팅 프레임 text·border 클래스 |
| `gray-800` | `#3E3E41` | 채팅 프레임 text·background 클래스 |
| `gray-900` | `#2D2D2D` | 채팅 프레임 text·background 클래스 |
| `white` / `black` | `#FFFFFF` / `#000000` | 기본 글자 및 투명도 배경 클래스 |

컴포넌트에는 용도별 별칭을 사용한다. 이 연결은 확장에서 정한 규칙이다.

| 별칭 | 원본 | 사용 예 |
| --- | --- | --- |
| `surface-page` | `gray-main` | 전체 화면 |
| `surface-raised` | `gray-sub1` | 명령어 패널 |
| `surface-hover` | `gray-sub2` | 후속 선택 항목 배경 |
| `content-primary` | `white` | 기본 글자 |
| `content-secondary` | `gray-200` | 읽어야 하는 부가 정보 |
| `content-muted` | `gray-400` | 짧은 도움말·보조 아이콘 |
| `border-default` | `gray-800` | 구분이 필요한 경계 |
| `accent` / `accent-hover` | `primary-400` / `primary-500` | 브랜드 배경과 상호작용 |
| `accent-text` | `primary-200` | 선택·링크 등 의미가 있는 강조 텍스트 |
| `focus` | `primary-300` | 후속 포커스 테두리 |
| `paper-surface` | `gray-100` | 내용과 무관하게 동일한 종이 면 |
| `paper-fold` | `gray-300` | 종이 접힘 선과 접힌 모서리 |
| `paper-back` | `gray-200` | 접힌 종이의 뒷면과 면 사이 명암 |

종이 별칭은 제타의 종이 UI를 측정한 값이 아니라 사용자 프로토타입을 참고해 확장에서 정한 표현이다. 접힌 크기는 64×84px, perspective는 520px, 면 높이 차이는 1px·3px다. 정면은 `paper-surface`에서 `paper-back`, 뒷면은 `paper-back`에서 `paper-fold`로 명암을 연결한다. `shadow-paper-layer`는 면 경계(`inset 0 0 0 1px #0000001f`), `shadow-paper-lift`는 떠 있는 종이 그림자(`0 12px 18px #00000066`)다. 당첨·벌칙·제비 내용에 따라 표현을 바꾸지 않는다.

접기 로딩은 2.4초 반복으로 가로 접힘 후 세로 접힘을 진행한다. 접는 동안 종이 묶음의 중심을 보정한다. 이 시간과 변형은 확장용 값이며 생성 완료를 기다리게 하는 인위적 지연이 아니다. 실제 준비가 끝나면 애니메이션과 무관하게 종이를 표시한다.

`bg-surface-raised`, `text-content-secondary`, `text-content-muted`처럼 사용한다. 명령어 안내에는 보라색을 쓰지 않는다. 초기 목록에 있던 보라색 아이콘 배경과 기능명 강조는 제거했다.

## 글꼴과 타이포그래피

홈과 채팅의 기본 글꼴은 `Pretendard Variable`, `Pretendard JP Variable`이며 이후 시스템 글꼴로 대체된다. `font-sans`에 확인한 스택을 넣었다. 확장은 폰트 파일을 내려받거나 포함하지 않는다. 제타 문서에서 해당 폰트를 사용할 수 없으면 시스템 글꼴로 표시된다.

아래 값은 `--zeta-font-scale: 1`일 때의 px 기준이다. 제타에서 확인한 rem 값을 루트 16px 기준으로 환산했다. 크기·줄 높이·자간은 상위 문서의 `--zeta-font-scale`을 따라 배율 조정한다.

| 확장 클래스 | 제타 원본 | 크기 / 줄 높이 | 자간 | 굵기 |
| --- | --- | --- | --- | --- |
| `text-title` | `.title1` | 28 / 38 | -0.56 | 600 |
| `text-heading` | `.heading1` | 20 / 28 | -0.2 | 600 |
| `text-body` | `.body14` | 14 / 16.8 | -0.21 | 400 |
| `text-chat` | `.chat` | 15.008 / 19.2 | -0.30016 | 400 |
| `text-caption` | `.caption1` | 12 / 16 | 0 | 400 |
| `text-micro` | `.caption2` | 10 / 14 | 0 | 500 |

제목·본문·캡션은 목적에 맞게 고르고, 굵기만 다르면 `font-medium` 또는 `font-semibold`를 덧붙인다. 명령어는 `text-body font-medium`, 설명은 `text-caption text-content-muted`를 적용했다.

## 간격, 모서리와 그림자

제타 루트의 `--spacing: .25rem`과 입력창의 padding 8px, gap 4px/8px, 메뉴의 가로 padding 16px 및 행 높이 40px를 확인했다. 확장의 간격 단위는 4px로 고정했다. `p-2`는 8px, `gap-3`은 12px, `px-4`는 16px, `size-9`는 36px다. 명령어 패널의 구체적인 간격 조합은 확장의 선택이다.

제타 CSS에서 2·4·6·8·10·12·16px 모서리 규칙을 확인했다. `rounded-2`부터 `rounded-16`까지 같은 px 이름을 제공한다. 실제 입력창은 24px(`rounded-composer`), 전송 버튼은 9999px(`rounded-pill`)이다. 명령어 패널에는 16px를 적용했다. 아이콘은 배경 면 없이 표시한다.

`--shadow-composer: 0 0 6px #151516`는 실제 입력창 그림자다. `--shadow-command-menu: 0 2px 8px #00000033`는 명령어 목록이 겹친 대화와 구분되도록 확장에서 정한 약한 그림자다. 제타에서 측정한 값이 아니다. `elevation-command-menu`로 사용한다.

## 빌드와 격리

Tailwind CSS와 PostCSS를 로컬 빌드에 사용한다. CDN이나 런타임 컴파일은 사용하지 않는다. esbuild 플러그인이 CSS를 컴파일한 뒤 문자열로 `content.js` 안에 넣고, 확장이 만든 ShadowRoot에만 삽입한다. Preflight와 토큰이 제타 입력창이나 다른 페이지 요소의 스타일을 변경하지 않는다.

`@theme static`으로 기본 토큰을 `:host`에도 출력해 페이지 CSS 변수에 의존하지 않게 했다. 의미 기반 별칭은 `@theme inline`으로 원본 변수를 직접 참조한다. 그림자는 Shadow DOM의 `@property` 등록 여부에 의존하지 않는 유틸리티로 제공한다. 위치 계산에 필요한 top·left·width는 기존대로 런타임에서 지정한다.

`npm run dev`는 CSS 파일, 토큰, TSX 클래스 변경을 감지한다. 빌드가 끝난 뒤 확장과 제타 탭을 새로고침해야 반영된다. 제타의 스타일이 바뀌면 이 문서의 조사 날짜와 토큰 원본을 함께 갱신한다.
