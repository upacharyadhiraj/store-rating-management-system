import { useState } from 'react';
import { Star } from 'lucide-react';

const SIZE_CLASSES = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-6 w-6',
};

/**
 * Supports both read-only average display and interactive 1–5 star selection.
 */
export default function StarRating({
  value = 0,
  interactive = false,
  onChange,
  size = 'md',
  showValue = false,
  disabled = false,
}) {
  const [hovered, setHovered] = useState(0);
  const displayValue = interactive && hovered > 0 ? hovered : Number(value) || 0;
  const iconClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <div className="inline-flex items-center gap-1.5">
      <div
        className="inline-flex items-center gap-0.5"
        onMouseLeave={() => interactive && setHovered(0)}
        role={interactive ? 'radiogroup' : 'img'}
        aria-label={interactive ? 'Select star rating' : `Rated ${Number(value || 0).toFixed(2)} out of 5 stars`}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = displayValue >= star - 0.25;
          const partial = !interactive && !filled && displayValue >= star - 0.75;

          if (interactive) {
            return (
              <button
                key={star}
                type="button"
                disabled={disabled}
                onMouseEnter={() => setHovered(star)}
                onClick={() => onChange && onChange(star)}
                className={`rounded p-0.5 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  disabled ? 'cursor-not-allowed opacity-50' : 'hover:scale-110'
                }`}
                aria-label={`Rate ${star} out of 5`}
                aria-checked={Number(value) === star}
                role="radio"
              >
                <Star
                  className={`${iconClass} transition-colors ${
                    filled
                      ? 'fill-amber-400 text-amber-400'
                      : 'fill-transparent text-slate-300 hover:text-amber-300'
                  }`}
                />
              </button>
            );
          }

          return (
            <span key={star} className="relative inline-flex">
              <Star className={`${iconClass} fill-slate-100 text-slate-300`} />
              {(filled || partial) && (
                <span
                  className="absolute inset-0 overflow-hidden"
                  style={{ width: filled ? '100%' : '50%' }}
                >
                  <Star className={`${iconClass} fill-amber-400 text-amber-400`} />
                </span>
              )}
            </span>
          );
        })}
      </div>

      {showValue && (
        <span className="text-sm font-semibold text-slate-700">
          {Number(value || 0) > 0 ? Number(value).toFixed(2) : 'No ratings'}
        </span>
      )}
    </div>
  );
}
