export type InstitutionProfile = {
  name: string;
  type: "school" | "academy" | "kindergarten" | "club" | "study_group";
  learners: string;
  guardianAudience?: string;
  tone?: "warm" | "formal" | "brief" | "friendly";
};

export type NoticePurpose =
  | "schedule"
  | "materials"
  | "homework"
  | "event"
  | "payment"
  | "absence"
  | "safety"
  | "general";

export type GuardianScenario =
  | "absence"
  | "late_pickup"
  | "homework_question"
  | "complaint"
  | "payment_question"
  | "schedule_question"
  | "general";

const typeLabels: Record<InstitutionProfile["type"], string> = {
  school: "학교",
  academy: "학원",
  kindergarten: "유치원/어린이집",
  club: "동아리/모임",
  study_group: "스터디"
};

const toneLabels = {
  warm: "따뜻하고 안심되는",
  formal: "정중하고 공식적인",
  brief: "짧고 명확한",
  friendly: "친근하고 부드러운"
} as const;

const purposeLabels: Record<NoticePurpose, string> = {
  schedule: "일정 안내",
  materials: "준비물 안내",
  homework: "과제 안내",
  event: "행사 안내",
  payment: "납부 안내",
  absence: "결석/출결 안내",
  safety: "안전 안내",
  general: "일반 공지"
};

export function normalizeProfile(profile: InstitutionProfile): Required<InstitutionProfile> {
  return {
    ...profile,
    guardianAudience: profile.guardianAudience || "보호자",
    tone: profile.tone ?? "warm"
  };
}

function withHonorific(audience: string) {
  return audience.endsWith("님") ? audience : `${audience}님`;
}

export function createNotice(profile: InstitutionProfile, purpose: NoticePurpose, topic: string, dateOrPeriod?: string, requiredAction?: string, deadline?: string) {
  const org = normalizeProfile(profile);
  const audienceLabel = withHonorific(org.guardianAudience);
  const action = requiredAction || "내용 확인 후 필요한 경우 답장 부탁드립니다";
  const periodLine = dateOrPeriod ? `일정: ${dateOrPeriod}` : undefined;
  const deadlineLine = deadline ? `기한: ${deadline}` : undefined;
  const title = `[${org.name}] ${purposeLabels[purpose]}`;

  const shortMessage = [
    title,
    `${audienceLabel}께 안내드립니다.`,
    `내용: ${topic}`,
    periodLine,
    `요청: ${action}`,
    deadlineLine,
    "확인이 필요하시면 이 메시지에 답장해주세요."
  ].filter(Boolean).join("\n");

  return {
    title,
    audience: org.guardianAudience,
    institutionType: typeLabels[org.type],
    tone: toneLabels[org.tone],
    shortMessage,
    detailedMessage: [
      title,
      "",
      `${org.learners} ${audienceLabel}께 안내드립니다.`,
      `${topic}와 관련하여 아래 내용을 확인해주세요.`,
      periodLine,
      `보호자 확인/준비 사항: ${action}`,
      deadlineLine,
      "문의가 있으시면 이 메시지에 답장 남겨주세요."
    ].filter(Boolean).join("\n"),
    checklist: [
      "날짜, 시간, 장소가 빠지지 않았는지 확인",
      "보호자가 해야 할 행동을 한 문장으로 명확히 표시",
      "개인정보나 민감한 학생 정보가 포함되지 않았는지 확인"
    ],
    variants: [
      `${title}\n${topic}\n${action}`,
      `${audienceLabel}, ${topic} 안내드립니다. ${deadline ? `${deadline}까지 ` : ""}${action}.`,
      `${org.name} 안내입니다. ${topic} 관련 내용을 확인해주시고 궁금한 점은 답장 부탁드립니다.`
    ]
  };
}

export function draftGuardianReply(scenario: GuardianScenario, guardianMessage: string, tone: InstitutionProfile["tone"] = "warm", policy?: string) {
  const opener: Record<GuardianScenario, string> = {
    absence: "결석/출결 관련 연락 주셔서 감사합니다.",
    late_pickup: "하원/귀가 시간 관련 연락 확인했습니다.",
    homework_question: "과제 관련 문의 주셔서 감사합니다.",
    complaint: "불편을 느끼신 부분 말씀 주셔서 감사합니다.",
    payment_question: "납부 관련 문의 확인했습니다.",
    schedule_question: "일정 관련 문의 주셔서 감사합니다.",
    general: "문의 주셔서 감사합니다."
  };

  const nextStep: Record<GuardianScenario, string> = {
    absence: "출결 반영 여부와 필요한 보충 안내를 확인해드리겠습니다.",
    late_pickup: "안전하게 기다릴 수 있도록 담당자가 확인하겠습니다.",
    homework_question: "과제 범위와 제출 방법을 다시 정리해드리겠습니다.",
    complaint: "상황을 확인한 뒤 조치 방향과 재발 방지 방안을 안내드리겠습니다.",
    payment_question: "납부 항목, 금액, 기한을 확인해드리겠습니다.",
    schedule_question: "일정과 준비 사항을 다시 정리해드리겠습니다.",
    general: "확인 후 필요한 내용을 정리해 안내드리겠습니다."
  };

  const policyLine = policy ? `\n운영 기준: ${policy}` : "";

  return {
    interpretedMessage: guardianMessage,
    tone: toneLabels[tone ?? "warm"],
    replies: [
      `${opener[scenario]} 말씀 주신 내용 먼저 확인하겠습니다. ${nextStep[scenario]}${policyLine}`,
      `${opener[scenario]} 보호자님께서 불편하지 않도록 지금 확인 가능한 내용부터 안내드리겠습니다. ${nextStep[scenario]}${policyLine}`,
      `${opener[scenario]} 확인 후 다시 안내드릴 수 있도록 학생 이름과 해당 날짜만 알려주시면 감사하겠습니다.${policyLine}`
    ],
    internalChecklist: [
      "학생 개인정보는 필요한 최소 범위만 요청",
      "확정되지 않은 내용은 확정 표현으로 쓰지 않기",
      "답변 지연 시 다시 안내할 예상 시간을 제시"
    ],
    caution: "의료, 법률, 징계 판단처럼 민감한 내용은 담당자 확인 후 공식 절차에 따라 안내하세요."
  };
}

export function makeEventChecklist(profile: InstitutionProfile, eventName: string, eventDate: string, location?: string, supplies: string[] = []) {
  const org = normalizeProfile(profile);
  return {
    eventName,
    noticeTitle: `[${org.name}] ${eventName} 준비 안내`,
    guardianMessage: [
      `[${org.name}] ${eventName} 안내`,
      `일정: ${eventDate}`,
      location ? `장소: ${location}` : undefined,
      supplies.length ? `준비물: ${supplies.join(", ")}` : "준비물: 별도 안내 없음",
      "안전하고 원활한 진행을 위해 사전 확인 부탁드립니다."
    ].filter(Boolean).join("\n"),
    beforeEvent: [
      "일정, 장소, 집합/해산 시간을 한 번 더 확인",
      "준비물과 복장 안내",
      "비상 연락 방법 확인"
    ],
    dayOfEvent: [
      "출석 확인",
      "이동/대기 안전 안내",
      "변경 사항 발생 시 보호자 공지"
    ],
    afterEvent: [
      "귀가 또는 종료 안내",
      "사진/후기 공유 전 동의 여부 확인",
      "분실물과 추가 문의 안내"
    ]
  };
}

export function createWeeklyClassBrief(profile: InstitutionProfile, weeklyTopic: string, assignments: string[] = [], notices: string[] = []) {
  const org = normalizeProfile(profile);
  return {
    weeklyTopic,
    summaryMessage: [
      `[${org.name}] 이번 주 학습 안내`,
      `주제: ${weeklyTopic}`,
      assignments.length ? `과제: ${assignments.join(", ")}` : "과제: 별도 과제 없음",
      notices.length ? `공지: ${notices.join(", ")}` : undefined,
      "가정에서도 짧게 확인해주시면 학습 흐름을 이어가는 데 도움이 됩니다."
    ].filter(Boolean).join("\n"),
    teacherChecklist: [
      "이번 주 배운 내용 3줄 요약",
      "가정에서 확인할 과제 1~3개로 제한",
      "준비물/일정/납부 등 행동이 필요한 공지는 별도 줄로 분리"
    ],
    parentQuestions: [
      "이번 주 아이가 어려워한 부분이 있었나요?",
      "가정에서 확인할 과제나 준비물이 있나요?",
      "다음 수업 전까지 꼭 챙길 일정이 있나요?"
    ]
  };
}

export function convertMessageTone(message: string, targetTone: NonNullable<InstitutionProfile["tone"]>, maxLength = 300) {
  const tone = toneLabels[targetTone];
  const trimmed = message.trim().slice(0, Math.max(80, maxLength));
  return {
    targetTone: tone,
    original: trimmed,
    convertedMessages: [
      `${trimmed}\n확인 후 궁금한 점은 답장 부탁드립니다.`,
      `안녕하세요. ${trimmed}\n필요한 내용 확인 부탁드립니다.`,
      `${trimmed}\n짧게 확인하실 수 있도록 핵심만 안내드립니다.`
    ],
    polishChecklist: [
      "날짜와 행동 요청이 있는지 확인",
      "비난처럼 읽힐 수 있는 표현 제거",
      "보호자에게 필요한 다음 행동을 마지막 줄에 배치"
    ]
  };
}
