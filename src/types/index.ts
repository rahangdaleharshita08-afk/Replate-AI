export * from './auth';
export * from './donation';
export * from './ngo';
export * from './volunteer';
export * from './safetyAndMl';
export * from './platform';

export interface ApiErrorPayload {
  message: string;
  code?: string;
  details?: Record<string, string[]>;
}
