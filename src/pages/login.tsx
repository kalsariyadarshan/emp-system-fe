import Link from 'next/link';
import { useRouter } from 'next/router';
import React, { useEffect, useState } from 'react';

import { GuestGuard } from '../components/AuthGuard';
import { useAuth } from '../context/auth-context';
import type { LoginWithEmail } from '../types/auth';

const LoginPage: React.FC = () => {
  const router = useRouter();
  const { login, isLoading } = useAuth();

  const [formData, setFormData] = useState<LoginWithEmail>({
    email: '',
    phone: '',
    password: '',
  });
  const [loginType, setLoginType] = useState<'email' | 'phone'>('email');
  const [error, setError] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string>('');

  useEffect(() => {
    // Check for success messages from query params
    if (router.query.message === 'registration-success') {
      setSuccessMessage(
        'Registration successful! You can now log in with your credentials.'
      );
    } else if (router.query.message === 'email-confirmed') {
      setSuccessMessage('Email confirmed successfully! You can now log in.');
    } else if (router.query.message === 'password-reset') {
      setSuccessMessage(
        'Password reset successful! You can now log in with your new password.'
      );
    }
  }, [router.query.message]);

  // Helper function to detect if input is email or phone
  const detectInputType = (value: string): 'email' | 'phone' => {
    const trimmed = value.trim();
    
    // If it contains @, it's definitely an email
    if (trimmed.includes('@')) {
      return 'email';
    }
    
    // If it contains only digits, +, spaces, dashes, or parentheses, treat as phone
    if (/^[\d\s\+\-\(\)]+$/.test(trimmed)) {
      return 'phone';
    }
    
    // Default to current type if ambiguous
    return loginType;
  };

  const handleIdentifierChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const detectedType = detectInputType(value);
    setLoginType(detectedType);
    
    // Clear the other field and set the current one
    if (detectedType === 'email') {
      setFormData(prev => ({ ...prev, email: value, phone: '' }));
    } else {
      setFormData(prev => ({ ...prev, phone: value, email: '' }));
    }
    // Clear error when user starts typing
    if (error) setError('');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (name === 'identifier') {
      handleIdentifierChange(e);
      return;
    }
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear error when user starts typing
    if (error) setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Trim inputs for validation
    const trimmedEmail = formData.email?.trim() || '';
    const trimmedPhone = formData.phone?.trim() || '';

    // Basic validation - at least one identifier and password required
    if ((!trimmedEmail && !trimmedPhone) || !formData.password) {
      setError('Please fill in all required fields');
      return;
    }

    // Validate email if provided
    if (trimmedEmail && !/\S+@\S+\.\S+/.test(trimmedEmail)) {
      setError('Please enter a valid email address');
      return;
    }

    // Validate phone if provided
    if (trimmedPhone && trimmedPhone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid phone number');
      return;
    }

    try {
      // Only send the field that's actually provided (not empty)
      const loginPayload: LoginWithEmail = {
        password: formData.password,
      };
      if (trimmedEmail) {
        loginPayload.email = trimmedEmail;
      } else if (trimmedPhone) {
        loginPayload.phone = trimmedPhone;
      }
      await login(loginPayload);
    } catch (err: any) {
      // Check for user approval error
      const errorData = err.response?.data;
      if (errorData?.errors?.email === 'userNotApproved') {
        setError('Your account is pending admin approval. Please wait for an administrator to approve your account before logging in.');
      } else {
        setError(err.message || 'Login failed');
      }
    }
  };

  return (
    <GuestGuard>
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
        <div className="w-full max-w-md space-y-8">
          <div>
            <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
              Sign in to your account
            </h2>
            <p className="mt-2 text-center text-sm text-gray-600">
              Enter your email or phone and password to continue
            </p>
            <p className="mt-1 text-center text-sm text-gray-600">
              Or{' '}
              <Link
                href="/register"
                className="font-medium text-indigo-600 hover:text-indigo-500"
              >
                create a new account
              </Link>
            </p>
          </div>

          {successMessage && (
            <div className="rounded-md bg-green-50 p-4">
              <div className="text-sm text-green-700">{successMessage}</div>
            </div>
          )}

          {error && (
            <div className="rounded-md bg-red-50 p-4">
              <div className="text-sm text-red-700">{error}</div>
            </div>
          )}

          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            <div className="-space-y-px rounded-md shadow-sm">
              <div>
                <label htmlFor="identifier" className="sr-only">
                  {loginType === 'email' ? 'Email address' : 'Phone number'}
                </label>
                <input
                  id="identifier"
                  name="identifier"
                  type={loginType === 'email' ? 'email' : 'tel'}
                  autoComplete={loginType === 'email' ? 'email' : 'tel'}
                  required
                  className="relative block w-full appearance-none rounded-none rounded-t-md border border-gray-300 px-3 py-2 text-gray-900 placeholder:text-gray-500 focus:z-10 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
                  placeholder={'Enter your email or phone number'}
                  value={formData.email || formData.phone}
                  onChange={handleIdentifierChange}
                />
              </div>
              <div className="relative">
                <label htmlFor="password" className="sr-only">
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  className="relative block w-full appearance-none rounded-none rounded-b-md border border-gray-300 px-3 py-2 pr-10 text-gray-900 placeholder:text-gray-500 focus:z-10 focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
                  placeholder="Password"
                  value={formData.password}
                  onChange={handleInputChange}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 flex items-center pr-3"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <svg
                      className="h-5 w-5 text-gray-400"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21"
                      />
                    </svg>
                  ) : (
                    <svg
                      className="h-5 w-5 text-gray-400"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                      />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={isLoading}
                className="group relative flex w-full justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <svg
                      className="-ml-1 mr-3 h-5 w-5 animate-spin text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    Signing in...
                  </>
                ) : (
                  'Sign in'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </GuestGuard>
  );
};

export default LoginPage;
