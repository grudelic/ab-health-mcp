import type { AssessmentService } from '../../services/assessment/assessment-service.js';
import { errorResponse, formatQuestionResponse, successResponse } from './tool-helpers.js';

export function createGetNextQuestionTool(service: AssessmentService) {
  return {
    name: 'get_next_question',
    description:
      'Return the next required assisted living assessment question based on the current questionnaire state. Use this to avoid duplicate or unnecessary follow-up questions.',
    handler: async (args: { assessment_id: string }) => {
      try {
        const session = await service.getCurrentState(args.assessment_id);
        const nextQuestion = await service.getNextQuestion(args.assessment_id);

        return successResponse({
          assessment_id: args.assessment_id,
          status: session.status,
          ready_for_recommendations: session.readyForRecommendations,
          next_question: formatQuestionResponse(nextQuestion),
        });
      } catch (error) {
        return errorResponse(error);
      }
    },
  };
}
