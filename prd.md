PRD: Dynamic UI 채팅 웹앱
개요
Thesys C1 API를 활용하여 사용자 프롬프트에 따라 동적으로 UI를 생성하고 렌더링하는 React 웹 애플리케이션
핵심 기능

1. 채팅 인터페이스

사용자 메시지 입력 및 전송
AI 응답 스트리밍 표시
대화 히스토리 관리

2. Dynamic UI 렌더링

C1 API 응답을 React 컴포넌트로 변환
@thesysai/genui-sdk의 <C1Chat> 컴포넌트 활용
지원 UI: 차트, 폼, 테이블, 카드, 버튼 등
실시간 스트리밍 렌더링

3. 백엔드 API

Next.js API Route로 C1 API 프록시
OpenAI SDK 호환 클라이언트 사용
스트리밍 응답 처리

기술 스택

프레임워크: Next.js 14+ (App Router)
UI: React, Tailwind CSS
SDK: @thesysai/genui-sdk, @crayonai/react-ui
AI API: Thesys C1 (api.thesys.dev/v1/embed)
모델: c1-nightly

프로젝트 구조
app/
├── api/chat/route.ts # C1 API 프록시
├── layout.tsx # 글로벌 레이아웃 + 스타일
└── page.tsx # C1Chat 메인 페이지
API 명세
POST /api/chat
Body: { messages: [{ role: string, content: string }] }
Response: ReadableStream (text/plain)
환경 변수
THESYS_API_KEY=xxx
