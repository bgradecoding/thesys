# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Dynamic UI 채팅 웹앱 - Thesys C1 API를 활용하여 사용자 프롬프트에 따라 동적으로 UI를 생성하고 렌더링하는 React 웹 애플리케이션

## Commands

```bash
npm run dev      # 개발 서버 실행 (http://localhost:3000)
npm run build    # 프로덕션 빌드
npm run start    # 프로덕션 서버 실행
npm run lint     # ESLint 실행
```

## Architecture

### Frontend (src/app/page.tsx)
- `@thesysai/genui-sdk`의 `<C1Chat>` 컴포넌트 사용
- SSR 비활성화 필수 (`next/dynamic`으로 `ssr: false` 적용)
- `apiUrl` prop으로 백엔드 API 엔드포인트 지정

### Backend API (src/app/api/chat/route.ts)
- C1Chat SDK 요청 형식: `{ prompt: DBMessage, threadId: string, responseId: string }`
- OpenAI SDK로 Thesys C1 API 호출 (baseURL: `https://api.thesys.dev/v1/embed/`)
- 스레드별 메시지 히스토리 관리 (현재 in-memory, 프로덕션에서는 DB 필요)
- 스트리밍 응답 (`text/event-stream`)

### 모델
- 사용 가능한 모델: `c1/anthropic/claude-sonnet-4/v-20251130` 등
- `c1-nightly`는 더 이상 유효하지 않음

## Environment Variables

```
THESYS_API_KEY=xxx
```

## Key Dependencies

- `@thesysai/genui-sdk`: C1Chat 컴포넌트 및 Dynamic UI 렌더링
- `@crayonai/react-ui`: UI 스타일 (layout.tsx에서 styles 임포트 필요)
- `openai`: Thesys C1 API 호출용 클라이언트
