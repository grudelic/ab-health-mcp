import type { AssessmentService } from '../../services/assessment/assessment-service.js';
import { errorResponse, formatAssessmentSession, successResponse } from './tool-helpers.js';

export function createGetCurrentStateTool(service: AssessmentService) {
  return {
    name: 'get_current_state',
    description:
      'Return the current assisted living assessment state, including answered questions, progress, and whether recommendations are ready.',
    handler: async (args: { assessment_id: string; include_trace?: boolean }) => {
      try {
        const session = await service.getCurrentState(args.assessment_id);

        return successResponse({
          assessment: formatAssessmentSession(session, {
            includeTrace: args.include_trace === true,
            includeRecommendations: true,
            includeRationale: true,
          }),
        });
      } catch (error) {
        return errorResponse(error);
      }
    },
  };
}
