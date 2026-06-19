export type AssessmentErrorCode =
  | 'bad_request'
  | 'validation_error'
  | 'assessment_not_found'
  | 'assessment_complete'
  | 'question_not_answerable'
  | 'invalid_answer'
  | 'recommendation_not_ready'
  | 'internal_error';

export class AssessmentError extends Error {
  public readonly code: AssessmentErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;

  public constructor(
    code: AssessmentErrorCode,
    message: string,
    statusCode = 500,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'AssessmentError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export function isAssessmentError(error: unknown): error is AssessmentError {
  return error instanceof AssessmentError;
}
