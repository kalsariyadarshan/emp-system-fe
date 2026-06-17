import type { User } from './user';

// Email/Phone-based authentication
export interface LoginWithEmail {
  email?: string;
  phone?: string;
  password: string;
}

export interface RegisterWithEmail {
  email?: string;
  phone?: string;
  password: string;
  firstName: string;
  lastName: string;
}

// Phone-based authentication (existing)
export interface LoginWithPhone {
  countryCode: string;
  phone: string;
}

export interface LoginWithWhatsApp {
  countryCode: string;
  phone: string;
}

export interface VerifyOtp {
  countryCode: string;
  phone: string;
  verificationId: string;
  code: string;
}

// Auth response types
export interface LoginResponse {
  token: string;
  tokenExpires: number;
  user: User;
}

// Auth state management
export interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

export interface AuthContextType {
  // State
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  // Actions
  login: (credentials: LoginWithEmail) => Promise<void>;
  register: (userData: RegisterWithEmail) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (userData: Partial<User>) => Promise<void>;

  // Phone auth (for mobile compatibility)
  loginWithPhone?: (credentials: LoginWithPhone) => Promise<void>;
  loginWithWhatsApp?: (credentials: LoginWithWhatsApp) => Promise<void>;
  verifyOtp?: (otpData: VerifyOtp) => Promise<void>;
}

// Password reset
export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  hash: string;
  password: string;
}

// Email confirmation
export interface ConfirmEmailRequest {
  hash: string;
}
