import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { ErrorBanner, SuccessBanner } from '@/components/ui';

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC]">
      <header className="border-b border-[#E3E8EF] bg-white px-4 py-3.5 sm:px-6">
        <Link to="/" className="inline-flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#203A5F] text-white">
            <GraduationCap className="h-4 w-4" />
          </div>
          <span className="text-sm font-semibold text-[#203A5F]">Student Empowerment Platform</span>
        </Link>
      </header>
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="sep-card w-full max-w-md p-6 sm:p-7">
          <h1 className="text-xl font-semibold text-[#203A5F]">{title}</h1>
          <p className="mt-1 text-sm text-[#687385]">{subtitle}</p>
          <div className="mt-5">{children}</div>
        </div>
      </main>
    </div>
  );
}

export function LoginPage() {
  const { setAuthState, refreshAuth } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const performLogin = async (loginEmail: string, loginPass: string) => {
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPass }),
      });
      setAuthState(res.user, res.context);
      await refreshAuth();
      if (res.user.role === 'student' && !res.context?.profile?.profile_completed) {
        navigate('/onboarding');
      } else {
        navigate('/dashboard');
      }
    } catch (err: any) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLogin(email, password);
  };

  return (
    <AuthShell
      title="Log in to your account"
      subtitle="Access your personalized opportunities, career roadmaps, and application tracker."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorBanner message={error} />
        <div>
          <label className="sep-label">Email Address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="sep-input"
          />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="sep-label mb-0">Password</label>
            <Link to="/forgot-password" className="text-xs font-medium text-[#4F8A87] hover:underline">
              Forgot password?
            </Link>
          </div>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            className="sep-input"
          />
        </div>
        <button type="submit" disabled={loading} className="sep-btn-primary w-full py-2.5 text-sm">
          {loading ? 'Signing in...' : 'Log In'}
        </button>
      </form>

      <div className="mt-5 border-t border-[#E3E8EF] pt-4">
        <div className="text-xs font-medium text-[#687385] mb-2">Demo Evaluation Accounts</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => performLogin('student@demo.edu', 'Student@123')}
            className="sep-btn-outline px-3 py-2 text-xs text-left"
          >
            <div className="font-semibold text-[#203A5F]">Demo Student</div>
            <div className="text-[11px] text-[#687385] truncate">B.Tech CSE · 3rd Yr</div>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => performLogin('admin@platform.edu', 'Admin@123')}
            className="sep-btn-outline px-3 py-2 text-xs text-left"
          >
            <div className="font-semibold text-[#203A5F]">Demo Admin</div>
            <div className="text-[11px] text-[#687385] truncate">Manage & Verify</div>
          </button>
        </div>
      </div>

      <p className="mt-4 text-center text-xs text-[#687385]">
        New student?{' '}
        <Link to="/signup" className="font-semibold text-[#203A5F] hover:underline">
          Create a free account
        </Link>
      </p>
    </AuthShell>
  );
}

export function SignupPage() {
  const { setAuthState, refreshAuth } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, password }),
      });
      setAuthState(res.user, res.context);
      await refreshAuth();
      navigate('/onboarding');
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your student account"
      subtitle="Free access. Sensitive details like income or category are never asked during registration."
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <ErrorBanner message={error} />
        <div>
          <label className="sep-label">Full Name</label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your full name"
            className="sep-input"
          />
        </div>
        <div>
          <label className="sep-label">Email Address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="sep-input"
          />
        </div>
        <div>
          <label className="sep-label">Password (min. 8 characters)</label>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a strong password"
            className="sep-input"
          />
        </div>
        <div>
          <label className="sep-label">Confirm Password</label>
          <input
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter password"
            className="sep-input"
          />
        </div>
        <button type="submit" disabled={loading} className="sep-btn-primary w-full py-2.5 text-sm">
          {loading ? 'Creating account...' : 'Sign Up & Create Profile'}
        </button>
      </form>
      <p className="mt-4 text-center text-xs text-[#687385]">
        Already registered?{' '}
        <Link to="/login" className="font-semibold text-[#203A5F] hover:underline">
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const res = await apiFetch<{ message: string; demoResetToken?: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setMessage(res.message);
      if (res.demoResetToken) {
        setToken(res.demoResetToken);
        setStep('reset');
      }
    } catch (err: any) {
      setError(err.message || 'Could not process request.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, newPassword }),
      });
      setMessage(res.message);
      setStep('request');
      setToken('');
      setNewPassword('');
    } catch (err: any) {
      setError(err.message || 'Could not reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your registered email to generate a secure password reset token."
    >
      <div className="space-y-4">
        <ErrorBanner message={error} />
        <SuccessBanner message={message} />
        {step === 'request' ? (
          <form onSubmit={handleRequest} className="space-y-3.5">
            <div>
              <label className="sep-label">Registered Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="sep-input"
              />
            </div>
            <button type="submit" disabled={loading} className="sep-btn-primary w-full py-2.5 text-sm">
              {loading ? 'Generating token...' : 'Send Reset Instructions'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="space-y-3.5">
            <div className="rounded-lg bg-[#F7F9FC] border border-[#E3E8EF] p-3 text-xs text-[#687385]">
              Demo mode token generated (normally sent via SMTP email service):
              <code className="block mt-1 font-mono text-[11px] text-[#203A5F] break-all">{token}</code>
            </div>
            <div>
              <label className="sep-label">New Password (min. 8 characters)</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="sep-input"
              />
            </div>
            <button type="submit" disabled={loading} className="sep-btn-primary w-full py-2.5 text-sm">
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}
        <p className="text-center text-xs text-[#687385]">
          <Link to="/login" className="font-semibold text-[#203A5F] hover:underline">
            Back to Log In
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
