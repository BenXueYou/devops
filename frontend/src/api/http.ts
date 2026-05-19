import axios, { type AxiosError } from "axios";
import { ElMessage } from "element-plus";

interface ApiErrorPayload {
  message?: string;
}

interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

const http = axios.create({
  baseURL: "/api",
  timeout: 15000,
});

http.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorPayload>) => {
    const status = error.response?.status;
    const message = error.response?.data?.message || error.message || "请求失败";

    if (status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("userInfo");
      ElMessage.error("登录已失效，请重新登录");

      if (window.location.pathname !== "/login") {
        const redirect = encodeURIComponent(window.location.pathname + window.location.search);
        window.location.replace(`/login?redirect=${redirect}`);
      }

      return Promise.reject(error);
    }

    ElMessage.error(message);
    return Promise.reject(error);
  },
);

export function unwrapApiData<T>(payload: T | ApiEnvelope<T>): T {
  if (
    payload &&
    typeof payload === "object" &&
    "code" in payload &&
    "message" in payload &&
    "data" in payload
  ) {
    return (payload as ApiEnvelope<T>).data;
  }

  return payload as T;
}

export default http;
