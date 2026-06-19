import type { AssessmentService } from '../../services/assessment/assessment-service.js';
import { errorResponse, formatAssessmentSession, formatQuestionResponse, successResponse } from './tool-helpers.js';

export function createStartAssessmentTool(service: AssessmentService) {
  return {
    name: 'start_assessment',
    description:
      'Start a structured assisted living and continuing care assessment session. Use when the user wants a guided, questionnaire-backed care-navigation flow instead of one-shot accommodation guidance.',
    handler: async (args: {
      questionnaire_version?: string;
      locale?: string;
      channel?: 'chat' | 'web' | 'agent';
      user_context?: {
        authenticated?: boolean;
        user_id?: string;
        postal_code?: string;
      };
    }) => {
      try {
        const session = await service.startAssessment({
          questionnaireVersion: args.questionnaire_version,
          locale: args.locale,
          channel: args.channel,
          userContext: args.user_context
            ? {
                authenticated: args.user_context.authenticated,
                userId: args.user_context.user_id,
                postalCode: args.user_context.postal_code,
              }
            : undefined,
        });

        return successResponse({
          assessment: formatAssessmentSession(session),
          next_question: formatQuestionResponse(await service.getNextQuestion(session.assessmentId)),
        });
      } catch (error) {
        return errorResponse(error);
      }
    },
  };
}
