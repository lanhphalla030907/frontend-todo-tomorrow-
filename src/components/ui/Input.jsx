import { forwardRef } from 'react';

export const Input = forwardRef(function Input(
  { label, error, hint, id, className = '', ...props },
  ref,
) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-[#0F172A]"
        >
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={id}
        className={`w-full min-w-0 h-10 px-3.5 rounded-xl bg-white border text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 transition-all duration-150 focus:outline-none focus:ring-4 focus:ring-[#6366F1]/15 focus:border-[#6366F1] ${
          error ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100' : 'border-slate-200 hover:border-slate-300'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-rose-600">{error}</p>}
      {!error && hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
});

export const Textarea = forwardRef(function Textarea(
  { label, error, id, className = '', rows = 4, ...props },
  ref,
) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-[#0F172A]"
        >
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={id}
        rows={rows}
        className={`w-full min-w-0 px-3.5 py-2.5 rounded-xl bg-white border text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 transition-all duration-150 focus:outline-none focus:ring-4 focus:ring-[#6366F1]/15 focus:border-[#6366F1] resize-y ${
          error ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100' : 'border-slate-200 hover:border-slate-300'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-rose-600">{error}</p>}
    </div>
  );
});
