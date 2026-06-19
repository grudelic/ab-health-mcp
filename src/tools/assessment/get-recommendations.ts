import type { AssessmentService } from '../../services/assessment/assessment-service.js';
import { errorResponse, successResponse } from './tool-helpers.js';

export function createGetRecommendationsTool(service: AssessmentService) {
  return {
    name: 'get_recommendations',
    description:
      'Generate assisted living and continuing care recommendations using the structured questionnaire state and the navigator business rules.',
    handler: async (args: { assessment_id: string; include_rationale?: boolean }) => {
      try {
        const recommendations = await service.getRecommendations(args.assessment_id);
        const session = await service.getCurrentState(args.assessment_id);

        return successResponse({
          assessment_id: args.assessment_id,
          status: session.status,
          recommendations: recommendations.map((recommendation) => ({
            recommendation_id: recommendation.recommendationId,
            category: recommendation.category,
            title: recommendation.title,
            summary: recommendation.summary,
            next_steps: recommendation.nextSteps,
            ...(args.include_rationale === false ? {} : { rationale: recommendation.rationale }),
          })),
        });
      } catch (error) {
        return errorResponse(error);
      }
    },
  };
}
