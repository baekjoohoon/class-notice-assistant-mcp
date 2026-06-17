import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import * as z from "zod/v4";
import {
  convertMessageTone,
  createNotice,
  createWeeklyClassBrief,
  draftGuardianReply,
  makeEventChecklist
} from "./domain.js";

const SERVICE_NAME = "Class Notice Assistant(알림장 비서)";
const readOnlyAnnotations = {
  readOnlyHint: true,
  destructiveHint: false,
  openWorldHint: false,
  idempotentHint: true
};

const InstitutionProfileSchema = {
  name: z.string().min(1).describe("기관/반/학원 이름"),
  type: z.enum(["school", "academy", "kindergarten", "club", "study_group"]).describe("기관 유형"),
  learners: z.string().min(1).describe("대상 학습자. 예: 초등 3학년, 중등 수학반"),
  guardianAudience: z.string().optional().describe("수신자. 예: 학부모님, 보호자님"),
  tone: z.enum(["warm", "formal", "brief", "friendly"]).optional().describe("공지 톤")
};

function createServer() {
  const server = new McpServer(
    { name: "class-notice-assistant", version: "1.0.0" },
    { capabilities: { logging: {} } }
  );

  server.registerTool(
    "create_class_notice",
    {
      title: "알림장 공지 생성",
      description: `${SERVICE_NAME} creates concise guardian-facing notices for class, academy, event, homework, materials, schedule, safety, and payment updates.`,
      annotations: { title: "Create class notice", ...readOnlyAnnotations },
      inputSchema: {
        profile: z.object(InstitutionProfileSchema),
        purpose: z.enum(["schedule", "materials", "homework", "event", "payment", "absence", "safety", "general"]),
        topic: z.string().min(1).describe("공지 핵심 내용"),
        dateOrPeriod: z.string().optional().describe("날짜/기간"),
        requiredAction: z.string().optional().describe("보호자가 해야 할 행동"),
        deadline: z.string().optional().describe("기한")
      }
    },
    async args => asResult(createNotice(args.profile, args.purpose, args.topic, args.dateOrPeriod, args.requiredAction, args.deadline))
  );

  server.registerTool(
    "draft_guardian_reply",
    {
      title: "학부모 답장 초안",
      description: `${SERVICE_NAME} drafts careful guardian replies for absence, late pickup, homework questions, complaints, payment questions, schedule questions, and general messages.`,
      annotations: { title: "Draft guardian reply", ...readOnlyAnnotations },
      inputSchema: {
        scenario: z.enum(["absence", "late_pickup", "homework_question", "complaint", "payment_question", "schedule_question", "general"]),
        guardianMessage: z.string().describe("보호자 메시지"),
        tone: z.enum(["warm", "formal", "brief", "friendly"]).optional(),
        policy: z.string().optional().describe("기관 운영 기준")
      }
    },
    async args => asResult(draftGuardianReply(args.scenario, args.guardianMessage, args.tone, args.policy))
  );

  server.registerTool(
    "make_event_checklist",
    {
      title: "행사 준비 체크리스트",
      description: `${SERVICE_NAME} creates guardian notices and before/day-of/after checklists for school, academy, class, or club events.`,
      annotations: { title: "Make event checklist", ...readOnlyAnnotations },
      inputSchema: {
        profile: z.object(InstitutionProfileSchema),
        eventName: z.string().min(1),
        eventDate: z.string().min(1),
        location: z.string().optional(),
        supplies: z.array(z.string()).optional()
      }
    },
    async args => asResult(makeEventChecklist(args.profile, args.eventName, args.eventDate, args.location, args.supplies))
  );

  server.registerTool(
    "create_weekly_class_brief",
    {
      title: "주간 학습 브리핑",
      description: `${SERVICE_NAME} turns weekly topics, assignments, and notices into a short guardian-facing learning brief and teacher checklist.`,
      annotations: { title: "Create weekly class brief", ...readOnlyAnnotations },
      inputSchema: {
        profile: z.object(InstitutionProfileSchema),
        weeklyTopic: z.string().min(1),
        assignments: z.array(z.string()).optional(),
        notices: z.array(z.string()).optional()
      }
    },
    async args => asResult(createWeeklyClassBrief(args.profile, args.weeklyTopic, args.assignments, args.notices))
  );

  server.registerTool(
    "convert_notice_tone",
    {
      title: "공지 톤 변환",
      description: `${SERVICE_NAME} rewrites rough notice text into warm, formal, brief, or friendly guardian-facing alternatives while keeping the message concise.`,
      annotations: { title: "Convert notice tone", ...readOnlyAnnotations },
      inputSchema: {
        message: z.string().min(1),
        targetTone: z.enum(["warm", "formal", "brief", "friendly"]),
        maxLength: z.number().int().min(80).max(700).optional()
      }
    },
    async args => asResult(convertMessageTone(args.message, args.targetTone, args.maxLength))
  );

  return server;
}

function asResult(structuredContent: Record<string, unknown>) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(structuredContent, null, 2) }],
    structuredContent
  };
}

const app = createMcpExpressApp({ host: "0.0.0.0" });
const port = Number(process.env.PORT ?? 3000);

app.get("/", (_req, res) => {
  res.json({ name: "class-notice-assistant", status: "ok", mcpEndpoint: "/mcp" });
});

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/mcp", async (req, res) => {
  const server = createServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
    res.on("close", () => {
      void transport.close();
      void server.close();
    });
  } catch (error) {
    console.error("MCP request failed", error);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: "2.0",
        error: { code: -32603, message: "Internal server error" },
        id: null
      });
    }
  }
});

app.get("/mcp", (_req, res) => {
  res.status(405).json({
    jsonrpc: "2.0",
    error: { code: -32000, message: "Method not allowed. Use POST for Streamable HTTP MCP requests." },
    id: null
  });
});

app.delete("/mcp", (_req, res) => {
  res.status(405).json({
    jsonrpc: "2.0",
    error: { code: -32000, message: "Method not allowed for stateless MCP server." },
    id: null
  });
});

app.listen(port, error => {
  if (error) {
    console.error("Failed to start server", error);
    process.exit(1);
  }
  console.log(`Class Notice Assistant MCP listening on ${port}`);
});
