import { useState } from 'react';
import { ModalShell } from './ModalShell';

interface AuthModalProps {
  onClose: () => void;
  onSignInPassword: (email: string, password: string) => Promise<void>;
  onSignUpPassword: (email: string, password: string) => Promise<void>;
  onMagicLink: (email: string) => Promise<void>;
}

export function AuthModal({
  onClose,
  onSignInPassword,
  onSignUpPassword,
  onMagicLink,
}: AuthModalProps) {
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'magic'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      if (authMode === 'magic') {
        await onMagicLink(email);
        setInfo('Magic sign-in link sent! Check your inbox.');
      } else if (authMode === 'signup') {
        await onSignUpPassword(email, password);
        setInfo('Account created! Check email confirmation if enabled, or sign in.');
      } else {
        await onSignInPassword(email, password);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      title="Organizer Sign-In (Supabase)"
      subtitle="Sign in to create or edit annual picnic sheets."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        <div className="flex gap-1.5">
          {(['signin', 'signup', 'magic'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setAuthMode(m);
                setError(null);
                setInfo(null);
              }}
              className={`flex-1 py-1.5 rounded border cursor-pointer ${
                authMode === m
                  ? 'bg-blue-50 text-[#0052CC] border-blue-200 font-semibold'
                  : 'bg-[#FAFBFC] border-[#DFE1E6] text-[#5E6C84]'
              }`}
            >
              {m === 'signin' ? 'Sign In' : m === 'signup' ? 'Sign Up' : 'Magic Link'}
            </button>
          ))}
        </div>

        <div>
          <label className="block text-[#5E6C84] mb-1">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="organizer@example.com"
            className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5"
          />
        </div>

        {authMode !== 'magic' && (
          <div>
            <label className="block text-[#5E6C84] mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full bg-[#FAFBFC] border border-[#DFE1E6] rounded px-2.5 py-2 sm:py-1.5"
            />
          </div>
        )}

        {error && (
          <div className="p-2 rounded border border-rose-200 bg-rose-50 text-rose-700">
            {error}
          </div>
        )}
        {info && (
          <div className="p-2 rounded border border-emerald-200 bg-emerald-50 text-emerald-700">
            {info}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-[#DFE1E6]">
          <button
            type="button"
            onClick={onClose}
            className="text-xs px-3 py-2 sm:py-1.5 rounded border border-[#DFE1E6] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="text-xs font-semibold px-4 py-2 sm:py-1.5 rounded bg-[#0052CC] text-white hover:bg-[#0747A6] disabled:opacity-50 cursor-pointer"
          >
            {submitting
              ? 'Please wait...'
              : authMode === 'magic'
                ? 'Send Link'
                : authMode === 'signup'
                  ? 'Create Account'
                  : 'Sign In'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
