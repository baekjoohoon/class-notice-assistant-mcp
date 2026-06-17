# 알림장 비서 MCP

AGENTIC PLAYER 10 두 번째 출품 후보입니다. 학교, 학원, 유치원, 동아리 운영자가 보호자에게 보낼 공지와 답장을 빠르게 정리할 수 있는 Remote MCP 서버입니다.

## 핵심 가치

많은 교육 현장에서는 카카오톡이나 채널 메시지로 보호자와 소통합니다. 하지만 일정, 준비물, 결석, 과제, 행사, 민원성 문의에 답할 때 매번 문구를 다듬어야 합니다.

알림장 비서는 민감한 개인정보를 저장하지 않고, 입력된 상황만 바탕으로 바로 보낼 수 있는 공지와 답장, 체크리스트를 생성합니다.

## Tools

- `create_class_notice`: 일정, 준비물, 과제, 행사, 납부, 안전 공지 생성
- `draft_guardian_reply`: 결석, 하원, 과제, 불만, 납부, 일정 문의 답장 생성
- `make_event_checklist`: 행사 전/당일/후 체크리스트와 보호자 공지 생성
- `create_weekly_class_brief`: 주간 학습 브리핑 생성
- `convert_notice_tone`: 거친 공지를 보호자용 톤으로 변환

## Run

```bash
npm install
npm run dev
```

MCP endpoint:

```text
http://localhost:3000/mcp
```

## Docker

```bash
docker build -t class-notice-assistant .
docker run -p 8080:8080 class-notice-assistant
```

## PlayMCP 등록값

MCP 이름:

```text
알림장 비서
```

MCP 식별자:

```text
classNotice
```

설명:

```text
알림장 비서는 학교, 학원, 유치원, 동아리 운영자가 보호자에게 보낼 공지와 답장을 빠르게 정리하도록 돕는 MCP 서비스입니다. 일정, 준비물, 과제, 행사, 결석, 납부, 민원성 문의를 상황에 맞는 짧은 메시지와 체크리스트로 바꿔줍니다.
```

대화 예시:

```text
체험학습 준비물 공지 만들어줘
```

```text
학부모 불만 답장 정중하게 써줘
```

```text
이번 주 학습 안내문 만들어줘
```
