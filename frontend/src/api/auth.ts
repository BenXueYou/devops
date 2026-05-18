import request from "./request";

export interface LoginResponse {
  code: number;
  message: string;
  data: {
    token: string;
    expiresIn: string;
    userInfo: {
      userId: number;
      username: string;
      role: string;
      authSource: "local" | "gitlab";
    };
  };
}

export function login(payload: { username: string; password: string }) {
  return request.post<LoginResponse>("/auth/login", payload);
}
