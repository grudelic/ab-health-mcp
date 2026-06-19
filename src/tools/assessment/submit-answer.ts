import type { AssessmentService } from '../../services/assessment/assessment-service.js';
import { errorResponse, formatAssessmentSession, formatQuestionResponse, successResponse } from './tool-helpers.js';

export function createSubmitAnswerTool(service: AssessmentService) {
  return {
    name: 'submit_answer',
    description:
      'Submit an answer for the current assisted living assessment question, update state, and return the next most important question if more information is needed.',
    handler: async (args: {
      assessment_id: string;
      question_id: string;
      answer: string | boolean | number | string[];
      source?: 'user' | 'inferred' | 'imported';
    }) => {
      try {
        const session = await service.submitAnswer({
          assessmentId: args.assessment_id,
          questionId: args.question_id,
          answer: args.answer,
          source: args.source,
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
