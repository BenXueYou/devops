export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data: T;
}

export function ok<T>(data: T, message = "success"): ApiResponse<T> {
  return {
    code: 0,
    message,
    data,
  };
}

export function fail(message: string, code = 500): ApiResponse<null> {
  return {
    code,
    message,
    data: null,
  };
}
