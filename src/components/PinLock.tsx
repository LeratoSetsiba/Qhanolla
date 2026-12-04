import { useEffect, useState } from 'react';
import { Lock, Mail } from 'lucide-react';
import { signInStaff, getExistingSession, type StaffSession } from '../lib/auth';

export function PinLock({
  expectedPin,
  lodgeName,
  onUnlock,
  onStaffSignIn,
}: {
  expectedPin: string;
  lodgeName: string;
  onUnlock: () => void;
  onStaffSignIn: (session: StaffSession) => void;
}) {
  const [mode, setMode] = useState<'pin' | 'staff'>('pin');
  const [entry, setEntry] = useState('');
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  // If a staff member is still signed in on this computer, skip straight in.
  useEffect(() => {
    (async () => {
      const session = await getExistingSession();
      if (session) onStaffSignIn(session);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const press = (d: string) => {
    if (entry.length >= 4) return;
    const next = entry + d;
    setEntry(next);
    if (next.length === 4) {
      if (next === expectedPin) {
        onUnlock();
      } else {
        setError('That PIN is not correct. Please try again.');
        setTimeout(() => {
          setEntry('');
          setError('');
        }, 1200);
      }
    }
  };

  const handleStaffSignIn = async () => {
    setSigningIn(true);
    setError('');
    const result = await signInStaff(email, password);
    setSigningIn(false);
    if (result.ok) {
      onStaffSignIn({ email: result.email });
    } else {
      setError(result.message);
    }
  };

  const digitClass = 'w-14 h-16 flex items-center justify-center text-3xl font-bold border-2 rounded-xl';

  return (
    <div className="min-h-screen bg-[#f4f6f8] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl border border-gray-200 p-8 w-full max-w-sm text-center">
        <div className="w-16 h-16 mx-auto rounded-full bg-[#1e3a2f] flex items-center justify-center mb-4">
          <Lock size={30} className="text-white" />
        </div>
        <h1 className="text-2xl font-bold text-[#1e3a2f]">{lodgeName}</h1>

        {mode === 'pin' ? (
          <>
            <p className="text-gray-600 mt-2 mb-6">Enter the 4-digit front-desk PIN to open reception.</p>
            <div className="flex justify-center gap-3 mb-6">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className={`${digitClass} ${
                    error ? 'border-red-500 bg-red-50' : entry[i] ? 'border-[#1e3a2f] bg-green-50' : 'border-gray-300 bg-gray-50'
                  }`}
                >
                  {entry[i] ? '•' : ''}
                </div>
              ))}
            </div>
            {error && <p className="text-red-700 font-semibold mb-4">{error}</p>}
            <div className="grid grid-cols-3 gap-3">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button
                  key={d}
                  onClick={() => press(d)}
                  className="py-4 text-2xl font-bold bg-gray-100 hover:bg-[#1e3a2f] hover:text-white rounded-xl border-2 border-gray-300 transition-colors active:scale-95"
                >
                  {d}
                </button>
              ))}
              <div />
              <button
                onClick={() => press('0')}
                className="py-4 text-2xl font-bold bg-gray-100 hover:bg-[#1e3a2f] hover:text-white rounded-xl border-2 border-gray-300 transition-colors active:scale-95"
              >
                0
              </button>
              <button
                onClick={() => setEntry(entry.slice(0, -1))}
                className="py-4 text-lg font-bold bg-gray-100 hover:bg-gray-200 rounded-xl border-2 border-gray-300 transition-colors active:scale-95"
              >
                ⌫
              </button>
            </div>
            <button
              onClick={() => {
                setMode('staff');
                setError('');
              }}
              className="mt-6 text-sm font-bold text-[#1e3a2f] underline inline-flex items-center gap-1.5"
            >
              <Mail size={15} /> Sign in with staff account instead
            </button>
          </>
        ) : (
          <>
            <p className="text-gray-600 mt-2 mb-6">Sign in with your staff email and password.</p>
            <div className="space-y-3 text-left">
              <label className="block">
                <span className="block text-sm font-bold text-gray-700 mb-1">Staff email</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@qhanolla.co.ls"
                  className="w-full border-2 border-gray-300 rounded-xl px-3 py-3 text-base font-medium focus:outline-none focus:border-[#1e3a2f] focus:ring-2 focus:ring-[#1e3a2f]/20"
                />
              </label>
              <label className="block">
                <span className="block text-sm font-bold text-gray-700 mb-1">Password</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleStaffSignIn();
                  }}
                  className="w-full border-2 border-gray-300 rounded-xl px-3 py-3 text-base font-medium focus:outline-none focus:border-[#1e3a2f] focus:ring-2 focus:ring-[#1e3a2f]/20"
                />
              </label>
            </div>
            {error && <p className="text-red-700 font-semibold mt-4">{error}</p>}
            <button
              onClick={() => void handleStaffSignIn()}
              disabled={signingIn}
              className="mt-5 w-full py-3.5 rounded-xl bg-[#1e3a2f] text-white font-bold text-base hover:bg-[#2a4f40] transition-colors disabled:opacity-60"
            >
              {signingIn ? 'Signing in...' : 'Sign In'}
            </button>
            <button
              onClick={() => {
                setMode('pin');
                setError('');
              }}
              className="mt-4 text-sm font-bold text-[#1e3a2f] underline"
            >
              Use the front-desk PIN instead
            </button>
          </>
        )}
      </div>
    </div>
  );
}
