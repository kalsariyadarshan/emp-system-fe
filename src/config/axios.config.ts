import type {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';
import axios from 'axios';

// Constants for storage keys
const AUTH_TOKEN_KEY = 'auth_token';

// Base URL - update this to match your backend
const BASE_URL = `${process.env.NEXT_PUBLIC_API_URL}/api/v1`;

const axiosInstance: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: {
    'x-custom-lang': 'en',
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

type Config = AxiosRequestConfig;

// Request Interceptor — add token to requests
axiosInstance.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    const language = localStorage.getItem('language');

    const modifiedConfig = { ...config };
    if (token) {
      modifiedConfig.headers.Authorization = `Bearer ${token}`;
    }
    modifiedConfig.headers.Language = language || 'en';

    return modifiedConfig;
  },
  async (err: any) => {
    return Promise.reject(err);
  }
);

// Response Interceptor — handle 401 errors
axiosInstance.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: any) => {
    if (error.response?.status === 401) {
      // Clear token and redirect to login
      localStorage.removeItem(AUTH_TOKEN_KEY);
      window.location.href = '/login';
    }

    return Promise.reject(error);
  }
);

// Axios Helper Methods with Generics
const get = (url: string, config: Config = {}): Promise<AxiosResponse> =>
  axiosInstance.get(url, config);

const post = <T>(
  url: string,
  data?: T,
  config: Config = {}
): Promise<AxiosResponse> => axiosInstance.post(url, data, config);

const put = <T>(
  url: string,
  data: T,
  config: Config = {}
): Promise<AxiosResponse> => axiosInstance.put(url, data, config);

const patch = <T>(
  url: string,
  data: T,
  config: Config = {}
): Promise<AxiosResponse> => axiosInstance.patch(url, data, config);

const del = (url: string, config: Config = {}): Promise<AxiosResponse> =>
  axiosInstance.delete(url, config);

const api = {
  get,
  post,
  put,
  patch,
  del,
};

export { api, AUTH_TOKEN_KEY };
