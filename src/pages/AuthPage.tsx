import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, ShieldCheck, KeyRound } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { ClayButton, ClayCard, ClayInput, ClaySelect, ThemeToggle } from '../components/ui/ClayPrimitives';
import type { UserRole } from '../types/gym';
import { ROLE_LABELS } from '../utils/rbac';

type AuthMode = 'login' | 'register' | 'forgot';

export function AuthPage() {
  const { signInWithGoogle, signInWithEmail, registerWithEmail, sendResetEmail, enterDemoMode } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [demoRole, setDemoRole] = useState<UserRole>('owner');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!email.trim() || !email.includes('@')) {
      setFormError('Please enter a valid email address.');
      return;
    }

    if (authMode === 'forgot') {
      setSubmitting(true);
      try {
        await sendResetEmail(email);
        setResetSent(true);
        showToast('Password reset email sent', 'success', 'Check your inbox for the reset link.');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to send reset email.';
        setFormError(msg);
        showToast('Reset failed', 'error', msg);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (password.length < 6) {
      setFormError('Password must be at least 6 characters.');
      return;
    }

    if (authMode === 'register') {
      if (name.trim().length < 2) {
        setFormError('Please enter your full name.');
        return;
      }
      if (password !== confirmPassword) {
        setFormError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (authMode === 'login') {
        await signInWithEmail(email, password);
        showToast('Signed in successfully', 'success');
      } else {
        await registerWithEmail(name, email, password);
        showToast('Account created', 'success', 'Welcome to GYMFLOW.');
      }
      navigate('/dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      setFormError(msg);
      showToast('Sign in failed', 'error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setFormError('');
    setSubmitting(true);
    try {
      await signInWithGoogle();
      showToast('Signed in with Google', 'success');
      navigate('/dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setFormError(msg);
      showToast('Google Sign-In failed', 'error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEnterDemo = () => {
    enterDemoMode(demoRole);
    showToast(`Demo workspace ready (${ROLE_LABELS[demoRole]})`, 'success');
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[var(--gf-bg)] text-[var(--gf-text)] flex flex-col">
      <header className="w-full max-w-[1280px] mx-auto px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[var(--gf-primary)] text-white flex items-center justify-center font-display font-bold shadow-[var(--gf-shadow-primary)]">
            GF
          </div>
          <span className="font-display font-bold text-xl tracking-tight whitespace-nowrap">GYMFLOW</span>
        </div>
        <ThemeToggle />
      </header>

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 py-4 sm:py-8 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Left Editorial Studio Visual */}
          <div className="hidden lg:flex lg:col-span-6 relative rounded-[28px] overflow-hidden clay-surface min-h-[580px]">
            {!coverFailed ? (
              <img
                src="/src/assets/images/gymflow_studio_cover_1796222196431.jpg"
                alt="GYMFLOW modern athletic training studio"
                referrerPolicy="no-referrer"
                onError={() => setCoverFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-[var(--gf-surface-elevated)]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#12131F]/88 via-[#12131F]/35 to-transparent flex flex-col justify-end p-8 text-white">
              <p className="text-xs font-medium text-white/80">GYMFLOW Platform</p>
              <h2 className="text-3xl font-display font-bold mt-2 leading-tight text-balance">
                Train Smarter. Manage Better.
              </h2>
              <p className="text-sm text-white/85 mt-3 max-w-md leading-relaxed">
                Unified member operations, QR attendance, automated billing, trainer scheduling, and equipment maintenance built for high-performing fitness clubs.
              </p>
              <div className="mt-6 pt-5 border-t border-white/15 flex items-center gap-6 text-xs text-white/85">
                <span>Role-Based Access</span>
                <span aria-hidden="true">·</span>
                <span>QR Check-In</span>
                <span aria-hidden="true">·</span>
                <span>Cloud Firestore Sync</span>
              </div>
            </div>
          </div>

          {/* Right Auth Form */}
          <div className="lg:col-span-6 flex items-center">
            <ClayCard variant="elevated" padding="lg" className="w-full">
              <div className="mb-6">
                <h1 className="text-2xl font-display font-bold text-[var(--gf-text)]">
                  {authMode === 'login'
                    ? 'Sign in to GYMFLOW'
                    : authMode === 'register'
                      ? 'Create your account'
                      : 'Reset your password'}
                </h1>
                <p className="text-sm text-[var(--gf-text-muted)] mt-1">
                  {authMode === 'login'
                    ? 'Access your club dashboard, schedules, and member tools.'
                    : authMode === 'register'
                      ? 'Register a new account with Firebase Authentication.'
                      : 'Enter your account email and we will send a password reset link.'}
                </p>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="mb-5 p-3.5 rounded-2xl bg-[var(--gf-error)]/12 border border-[var(--gf-error)]/25 text-xs font-medium text-[var(--gf-error)]"
                >
                  {formError}
                </div>
              )}

              {resetSent && authMode === 'forgot' && (
                <div className="mb-5 p-3.5 rounded-2xl bg-[var(--gf-success)]/12 border border-[var(--gf-success)]/25 text-xs font-medium text-[var(--gf-success)]">
                  Reset instructions sent to {email}. Follow the link in your email to choose a new password.
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {authMode === 'register' && (
                  <ClayInput
                    label="Full Name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Kavindu Perera"
                    required
                  />
                )}

                <ClayInput
                  label="Email Address"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  required
                />

                {authMode !== 'forgot' && (
                  <ClayInput
                    label="Password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    required
                    rightElement={
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="p-1.5 text-[var(--gf-text-muted)] hover:text-[var(--gf-text)] cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    }
                  />
                )}

                {authMode === 'register' && (
                  <ClayInput
                    label="Confirm Password"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    required
                  />
                )}

                {authMode === 'login' && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setFormError('');
                        setResetSent(false);
                        setAuthMode('forgot');
                      }}
                      className="text-xs font-semibold text-[var(--gf-primary)] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}

                <ClayButton type="submit" loading={submitting} className="w-full" size="lg">
                  {authMode === 'login'
                    ? 'Sign In'
                    : authMode === 'register'
                      ? 'Create Account'
                      : 'Send Reset Link'}
                </ClayButton>
              </form>

              {authMode !== 'forgot' && (
                <>
                  <div className="my-5 flex items-center gap-3">
                    <div className="h-px flex-1 bg-[var(--gf-border)]" />
                    <span className="text-xs text-[var(--gf-text-muted)]">or</span>
                    <div className="h-px flex-1 bg-[var(--gf-border)]" />
                  </div>

                  <ClayButton
                    variant="secondary"
                    onClick={handleGoogleSignIn}
                    disabled={submitting}
                    className="w-full"
                    size="lg"
                    icon={<ShieldCheck className="w-4 h-4 text-[var(--gf-primary)]" />}
                  >
                    Continue with Google
                  </ClayButton>
                </>
              )}

              <div className="mt-5 flex items-center justify-center gap-2 text-xs text-[var(--gf-text-muted)]">
                {authMode === 'login' ? (
                  <>
                    <span>New to GYMFLOW?</span>
                    <button
                      type="button"
                      onClick={() => {
                        setFormError('');
                        setAuthMode('register');
                      }}
                      className="font-semibold text-[var(--gf-primary)] hover:underline cursor-pointer"
                    >
                      Create an account
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setFormError('');
                      setAuthMode('login');
                    }}
                    className="inline-flex items-center gap-1.5 font-semibold text-[var(--gf-primary)] hover:underline cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    Back to Sign In
                  </button>
                )}
              </div>

              {/* Clearly separated Local Demo Workspace */}
              <div className="mt-6 pt-5 border-t border-[var(--gf-border)]">
                <p className="text-xs font-semibold text-[var(--gf-text)]">
                  Explore Local Demo Workspace
                </p>
                <p className="text-xs text-[var(--gf-text-muted)] mt-0.5 mb-3">
                  Try all workflows with 20 sample Sri Lankan members and persistent browser storage.
                </p>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <ClaySelect
                    aria-label="Select demo role"
                    value={demoRole}
                    onChange={(e) => setDemoRole(e.target.value as UserRole)}
                    options={[
                      { value: 'owner', label: 'Demo as Owner' },
                      { value: 'admin', label: 'Demo as Administrator' },
                      { value: 'trainer', label: 'Demo as Trainer' },
                      { value: 'receptionist', label: 'Demo as Receptionist' },
                      { value: 'member', label: 'Demo as Member' },
                    ]}
                  />
                  <ClayButton
                    variant="secondary"
                    onClick={handleEnterDemo}
                    className="sm:w-auto w-full"
                    icon={<ArrowRight className="w-4 h-4" />}
                  >
                    Launch Demo
                  </ClayButton>
                </div>
              </div>
            </ClayCard>
          </div>
        </div>
      </main>
    </div>
  );
}
