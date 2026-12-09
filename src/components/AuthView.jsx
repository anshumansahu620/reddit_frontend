import { useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Flame, KeyRound, Mail, Moon, RefreshCw, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthView({ theme, onToggleTheme }) {
  const { login, register, verifyOtp, resendOtp } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'verify'
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [avatar, setAvatar] = useState('');
  const [otp, setOtp] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const switchMode = (next) => {
    setMode(next);
    setError('');
    setNotice('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await login(username.trim(), password);
    } catch (err) {
      setError(err.message || 'Invalid credentials or unverified account.');
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await register({
        username: username.trim(),
        email: email.trim(),
        password,
        avatar,
      });
      setNotice(`Account created! We sent a 6-digit verification code to ${email.trim()}.`);
      setMode('verify');
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await verifyOtp({ email: email.trim(), otp: otp.trim() });
      setNotice('Email verified! You can now sign in with your username and password.');
      setOtp('');
      setMode('login');
    } catch (err) {
      setError(err.message || 'OTP verification failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleResendOtp = async () => {
    if (!email.trim()) {
      setError('Enter your email address first.');
      return;
    }
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await resendOtp(email.trim());
      setNotice(`A fresh OTP has been sent to ${email.trim()}.`);
    } catch (err) {
      setError(err.message || 'Could not resend OTP.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-shell">
      <button
        type="button"
        className="icon-btn auth-theme-toggle"
        onClick={onToggleTheme}
        aria-label="Toggle theme"
      >
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <div className="auth-layout">
        <div className="auth-hero">
          <div className="auth-brand">
            <span className="brand-icon lg">
              <Flame size={28} strokeWidth={2.4} />
            </span>
            <div>
              <h1>
                thread<span className="brand-accent">it</span>
              </h1>
              <p className="muted">Community Discussions • Powered by Django REST & Redis</p>
            </div>
          </div>

          <div className="auth-highlights">
            <div className="highlight-item">
              <CheckCircle2 size={18} className="accent-icon" />
              <div>
                <strong>Real-time Feeds</strong>
                <p>Browse latest posts and Redis-cached last-hour discussions.</p>
              </div>
            </div>
            <div className="highlight-item">
              <CheckCircle2 size={18} className="accent-icon" />
              <div>
                <strong>Nested Comment Threads</strong>
                <p>Reply directly to posts or branch off into multi-level comment replies.</p>
              </div>
            </div>
            <div className="highlight-item">
              <CheckCircle2 size={18} className="accent-icon" />
              <div>
                <strong>Email OTP & JWT Security</strong>
                <p>Verified accounts, automatic JWT token refresh, and image uploads.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="auth-card card">
          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => switchMode('login')}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => switchMode('register')}
            >
              Register
            </button>
            <button
              type="button"
              className={`auth-tab ${mode === 'verify' ? 'active' : ''}`}
              onClick={() => switchMode('verify')}
            >
              Verify OTP
            </button>
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {notice && <div className="alert alert-success">{notice}</div>}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="form-stack">
              <div className="field">
                <label htmlFor="login-username">Username</label>
                <input
                  id="login-username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. john_doe"
                  autoComplete="username"
                />
              </div>

              <div className="field">
                <label htmlFor="login-password">Password</label>
                <div className="input-with-icon">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="input-action"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
                <span>{busy ? 'Signing in...' : 'Sign In'}</span>
                <ArrowRight size={16} />
              </button>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} className="form-stack">
              <div className="field">
                <label htmlFor="reg-username">Username</label>
                <input
                  id="reg-username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Choose a unique username"
                  autoComplete="username"
                />
              </div>

              <div className="field">
                <label htmlFor="reg-email">Email</label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </div>

              <div className="field">
                <label htmlFor="reg-password">Password</label>
                <div className="input-with-icon">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="input-action"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="field">
                <label htmlFor="reg-avatar">
                  Avatar URL <span className="muted">(optional)</span>
                </label>
                <input
                  id="reg-avatar"
                  type="url"
                  value={avatar}
                  onChange={(e) => setAvatar(e.target.value)}
                  placeholder="https://example.com/avatar.png"
                />
              </div>

              <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
                <span>{busy ? 'Creating account...' : 'Create Account'}</span>
                <ArrowRight size={16} />
              </button>
            </form>
          )}

          {mode === 'verify' && (
            <form onSubmit={handleVerifyOtp} className="form-stack">
              <div className="field">
                <label htmlFor="otp-email">
                  <Mail size={14} /> Account Email
                </label>
                <input
                  id="otp-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>

              <div className="field">
                <label htmlFor="otp-code">
                  <KeyRound size={14} /> 6-Digit OTP Code
                </label>
                <input
                  id="otp-code"
                  type="text"
                  inputMode="numeric"
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="e.g. 123456"
                  maxLength={6}
                />
              </div>

              <button type="submit" className="btn btn-primary btn-full" disabled={busy}>
                <span>{busy ? 'Verifying...' : 'Verify Account'}</span>
                <CheckCircle2 size={16} />
              </button>

              <button
                type="button"
                className="btn btn-ghost btn-full"
                onClick={handleResendOtp}
                disabled={busy}
              >
                <RefreshCw size={15} />
                <span>Resend OTP</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
