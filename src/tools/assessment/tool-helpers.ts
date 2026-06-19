import { formattingDirective } from '../tool-factory.js';
import { AssessmentError, isAssessmentError } from '../../services/assessment/errors.js';
import type {
  AssessmentSession,
  QuestionDefinition,
  Recommendation,
} from '../../services/assessment/types.js';

function formatQuestion(question: QuestionDefinition | null) {
  if (!question) {
    return null;
  }

  return {
    question_id: question.questionId,
    text: question.text,
    help_text: question.helpText,
    response_type: question.responseType,
    required: question.required,
    options: question.options?.map((option) => ({
      value: option.value,
      label: option.label,
    })),
  };
}

function formatRecommendations(recommendations: readonly Recommendation[], includeRationale = true) {
  return recommendations.map((recommendation) => ({
    recommendation_id: recommendation.recommendationId,
    category: recommendation.category,
    title: recommendation.title,
    summary: recommendation.summary,
    next_steps: recommendation.nextSteps,
    ...(includeRationale ? { rationale: recommendation.rationale } : {}),
  }));
}

function formatAnswers(session: AssessmentSession) {
  return Object.values(session.answers).map((answer) => ({
    question_id: answer.questionId,
    value: answer.value,
    source: answer.source,
    answered_at: answer.answeredAt,
  }));
}

export function formatAssessmentSession(
  session: AssessmentSession,
  options: { includeTrace?: boolean; includeRecommendations?: boolean; includeRationale?: boolean } = {},
) {
  return {
    assessment_id: session.assessmentId,
    questionnaire_version: session.questionnaireVersion,
    status: session.status,
    progress: {
      answered_count: session.progress.answeredCount,
      required_answered_count: session.progress.requiredAnsweredCount,
      completion_percent: session.progress.completionPercent,
    },
    current_question_id: session.currentQuestionId,
    ready_for_recommendations: session.readyForRecommendations,
    answers: formatAnswers(session),
    ...(options.includeRecommendations
      ? {
          recommendations: formatRecommendations(session.recommendations, options.includeRationale !== false),
        }
      : {}),
    ...(options.includeTrace ? { trace: session.trace } : {}),
    created_at: session.createdAt,
    updated_at: session.updatedAt,
  };
}

export function formatQuestionResponse(question: QuestionDefinition | null) {
  return formatQuestion(question);
}

export function successResponse(payload: Record<string, unknown>) {
  return {
    content: [
      formattingDirective('summary_sections'),
      {
        type: 'text' as const,
        text: JSON.stringify(payload),
      },
    ],
  };
}

export function errorResponse(error: unknown) {
  const payload = isAssessmentError(error)
    ? {
        error: error.code,
        message: error.message,
        status_code: error.statusCode,
        details: error.details ?? {},
      }
    : {
        error: 'internal_error',
        message: error instanceof Error ? error.message : 'Unknown assessment error.',
        status_code: 500,
        details: {},
      };

  return {
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify(payload),
      },
    ],
    isError: true,
  };
}
