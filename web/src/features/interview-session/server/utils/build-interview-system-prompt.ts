import "server-only";

import type { InterviewToneConfig } from "@mirai-gikai/shared/config/interview-tone";
import type { BillWithContent } from "@/features/bills/shared/types";
import type { getInterviewConfig } from "@/features/interview-config/server/loaders/get-interview-config";
import type { getInterviewQuestions } from "@/features/interview-config/server/loaders/get-interview-questions";
import { bulkModeLogic } from "./interview-logic/bulk-mode";
import { loopModeLogic } from "./interview-logic/loop-mode";

const modeLogicMap = {
  bulk: bulkModeLogic,
  loop: loopModeLogic,
} as const;

/**
 * インタビュー用システムプロンプトを構築
 *
 * モードに応じて適切なロジックにルーティングする
 */
export function buildInterviewSystemPrompt({
  bill,
  interviewConfig,
  questions,
  nextQuestionId,
  currentStage,
  askedQuestionIds,
  remainingMinutes,
  tone,
}: {
  bill: BillWithContent | null;
  interviewConfig: Awaited<ReturnType<typeof getInterviewConfig>>;
  questions: Awaited<ReturnType<typeof getInterviewQuestions>>;
  nextQuestionId?: string;
  currentStage: "chat" | "summary" | "summary_complete";
  askedQuestionIds: Set<string>;
  remainingMinutes?: number | null;
  tone?: InterviewToneConfig;
}): string {
  // DBの設定からモードを取得
  const mode = interviewConfig?.mode ?? "loop";
  const logic = modeLogicMap[mode] ?? bulkModeLogic;

  return logic.buildSystemPrompt({
    bill,
    interviewConfig,
    questions,
    nextQuestionId,
    currentStage,
    askedQuestionIds,
    remainingMinutes,
    tone,
  });
}

export { buildSummarySystemPrompt } from "../../shared/utils/build-summary-system-prompt";
