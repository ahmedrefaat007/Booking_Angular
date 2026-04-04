/**
 * RFC 7807 Problem Details — standard error envelope returned by the .NET 9 backend.
 * Every non-2xx response from the API Gateway will include this structure.
 */
export interface ProblemDetails {
  /** A URI reference identifying the problem type. */
  type?: string;
  /** A short, human-readable summary of the problem type. */
  title: string;
  /** HTTP status code. */
  status: number;
  /** Human-readable explanation of the specific occurrence. */
  detail?: string;
  /** URI reference identifying the specific occurrence. */
  instance?: string;
  /**
   * Validation errors keyed by field name.
   * e.g. { "Email": ["Email is required", "Email is invalid"] }
   */
  errors?: Record<string, string[]>;
}
