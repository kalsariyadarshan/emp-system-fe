import { api } from '../config/axios.config';
import type {
  ConfirmEmailRequest,
  ForgotPasswordRequest,
  LoginResponse,
  LoginWithEmail,
  RegisterWithEmail,
  ResetPasswordRequest,
} from '../types/auth';
import type { User } from '../types/user';

export class AuthAPI {
  // Email-based authentication
  static async loginWithEmail(
    credentials: LoginWithEmail
  ): Promise<{ data: LoginResponse }> {
    return api.post('/auth/email/login', credentials);
  }

  static async register(
    userData: RegisterWithEmail
  ): Promise<{ data: { message: string } }> {
    return api.post('/auth/email/register', userData);
  }

  // User profile
  static async me(): Promise<{ data: User }> {
    return api.get('/auth/me');
  }


  static async logout(): Promise<void> {
    await api.post('/auth/logout');
  }

  // Password management
  static async forgotPassword(
    request: ForgotPasswordRequest
  ): Promise<{ data: { message: string } }> {
    return api.post('/auth/forgot/password', request);
  }

  static async resetPassword(
    request: ResetPasswordRequest
  ): Promise<{ data: { message: string } }> {
    return api.post('/auth/reset/password', request);
  }

  // Email confirmation
  static async confirmEmail(
    request: ConfirmEmailRequest
  ): Promise<{ data: { message: string } }> {
    return api.post('/auth/email/confirm', request);
  }

  // User profile update
  static async updateProfile(userData: Partial<User>): Promise<{ data: User }> {
    return api.patch('/auth/me', userData);
  }

  // Account deletion
  static async deleteAccount(): Promise<void> {
    await api.del('/auth/me');
  }
}
