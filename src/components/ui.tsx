import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import type { PaymentStatus } from '../lib/types';

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className={`relative bg-white rounded-2xl shadow-2xl w-full ${wide ? 'max-w-4xl' : 'max-w-lg'} max-h-[92vh] overflow-y-auto`}>
        <div className="sticky top-0 bg-[#1e3a2f] text-white px-5 py-4 flex items-center justify-between rounded-t-2xl">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/15 transition-colors" aria-label="Close">
            <X size={22} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function PaymentBadge({ status, onClick }: { status: PaymentStatus; onClick?: () => void }) {
  const isPaid = status === 'paid';
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      title={onClick ? 'Tap to switch between Reserved and Paid' : undefined}
      className={`px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wide border-2 transition-transform ${
        isPaid
          ? 'bg-red-100 text-red-800 border-red-600'
          : 'bg-yellow-100 text-yellow-900 border-yellow-500'
      } ${onClick ? 'cursor-pointer hover:scale-105 active:scale-95' : 'cursor-default'}`}
    >
      {isPaid ? 'Red — Paid' : 'Yellow — Reserved'}
    </button>
  );
}

export function MessageBanner({ message, kind, onClose }: { message: string; kind: 'error' | 'success'; onClose: () => void }) {
  if (!message) return null;
  const isError = kind === 'error';
  return (
    <div
      role="alert"
      className={`rounded-xl px-4 py-3 text-sm font-semibold flex items-start gap-3 border-2 ${
        isError ? 'bg-red-50 text-red-800 border-red-300' : 'bg-green-50 text-green-800 border-green-300'
      }`}
    >
      <span className="flex-1">{message}</span>
      <button onClick={onClose} className="font-bold underline text-base shrink-0">
        OK
      </button>
    </div>
  );
}

export const inputClass =
  'w-full border-2 border-gray-300 rounded-xl px-3 py-3 text-base font-medium text-gray-900 bg-white focus:outline-none focus:border-[#1e3a2f] focus:ring-2 focus:ring-[#1e3a2f]/20 transition-colors';

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="block text-sm font-bold text-gray-700 mb-1">{label}</span>
      {children}
      {hint && <span className="block text-xs text-gray-500 mt-1">{hint}</span>}
    </label>
  );
}

export function Button({
  children,
  onClick,
  color = 'green',
  type = 'button',
  className = '',
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  color?: 'green' | 'red' | 'blue' | 'gray' | 'yellow';
  type?: 'button' | 'submit';
  className?: string;
  disabled?: boolean;
}) {
  const colors: Record<string, string> = {
    green: 'bg-green-700 hover:bg-green-800 text-white border-green-800',
    red: 'bg-red-600 hover:bg-red-700 text-white border-red-700',
    blue: 'bg-blue-700 hover:bg-blue-800 text-white border-blue-800',
    gray: 'bg-gray-200 hover:bg-gray-300 text-gray-900 border-gray-400',
    yellow: 'bg-yellow-400 hover:bg-yellow-500 text-yellow-950 border-yellow-500',
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`px-4 py-3 rounded-xl text-sm font-bold border-2 shadow-sm transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${colors[color]} ${className}`}
    >
      {children}
    </button>
  );
}
