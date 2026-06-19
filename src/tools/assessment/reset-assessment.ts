import type { AssessmentService } from '../../services/assessment/assessment-service.js';
import { errorResponse, formatAssessmentSession, formatQuestionResponse, successResponse } from './tool-helpers.js';

export function createResetAssessmentTool(service: AssessmentService) {
  return {
    name: 'reset_assessment',
    description:
      'Reset an assisted living assessment session back to its starting state while optionally preserving answer history for audit purposes.',
    handler: async (args: { assessment_id: string; preserve_audit_history?: boolean }) => {
      try {
        const session = await service.resetAssessment({
          assessmentId: args.assessment_id,
          preserveAuditHistory: args.preserve_audit_history,
        });

        return successResponse({
          message: 'Assessment has been reset.',
          assessment: formatAssessmentSession(session),
          next_question: formatQuestionResponse(await service.getNextQuestion(session.assessmentId)),
        });
      } catch (error) {
        return errorResponse(error);
      }
    },
  };
}
