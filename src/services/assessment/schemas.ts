import { z } from 'zod';

export const assessmentQuestionIdSchema = z.string().min(1).describe('Question identifier returned by the assessment flow.');
export const assessmentIdSchema = z.string().uuid().describe('Assessment session ID from start_assessment.');

export const startAssessmentToolSchema = {
  questionnaire_version: z.string().optional().describe('Optional questionnaire version override. Defaults to the active assisted living questionnaire version.'),
  locale: z.string().optional().describe('Optional locale code, e.g. en-CA.'),
  channel: z.enum(['chat', 'web', 'agent']).optional().describe('Where the assessment is being used. Defaults to chat.'),
  user_context: z
    .object({
      authenticated: z.boolean().optional(),
      user_id: z.string().optional(),
      postal_code: z.string().optional(),
    })
    .optional()
    .describe('Optional user context captured at session start.'),
} as const;

export const submitAnswerToolSchema = {
  assessment_id: assessmentIdSchema,
  question_id: assessmentQuestionIdSchema,
  answer: z.union([z.string(), z.boolean(), z.number(), z.array(z.string())]).describe('Answer value for the current question.'),
  source: z.enum(['user', 'inferred', 'imported']).optional().describe('Where this answer came from. Defaults to user.'),
} as const;

export const getNextQuestionToolSchema = {
  assessment_id: assessmentIdSchema,
} as const;

export const getCurrentStateToolSchema = {
  assessment_id: assessmentIdSchema,
  include_trace: z.boolean().optional().describe('Include the questionnaire branch trace in the response. Defaults to false.'),
} as const;

export const getRecommendationsToolSchema = {
  assessment_id: assessmentIdSchema,
  include_rationale: z.boolean().optional().describe('Include recommendation rationale. Defaults to true.'),
} as const;

export const resetAssessmentToolSchema = {
  assessment_id: assessmentIdSchema,
  preserve_audit_history: z.boolean().optional().describe('Keep previously submitted answers in answer_history while resetting active state. Defaults to true.'),
} as const;
