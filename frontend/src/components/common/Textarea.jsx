export default function Textarea({
  label,
  error,
  hint,
  counter,
  id,
  rows = 3,
  className = '',
  ...props
}) {
  return (
    <div className="w-full">
      {(label || counter) && (
        <div className="mb-1.5 flex items-center justify-between gap-2">
          {label && (
            <label htmlFor={id} className="block text-sm font-medium text-slate-700">
              {label}
              {props.required && <span className="ml-0.5 text-rose-500">*</span>}
            </label>
          )}
          {counter && <span className="text-xs text-slate-400">{counter}</span>}
        </div>
      )}

      <textarea
        id={id}
        rows={rows}
        className={`block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
          error
            ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-200'
            : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-100'
        } ${className}`}
        {...props}
      />

      {error ? (
        <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}
