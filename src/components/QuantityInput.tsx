"use client";

interface Props {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  compact?: boolean;
  disabled?: boolean;
  label: string;
}

export function QuantityInput({ value, onChange, min = 1, max = 99, compact, disabled, label }: Props) {
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  return (
    <div className={`qty${compact ? " compact" : ""}`} role="group" aria-label={label}>
      <button
        type="button"
        onClick={() => onChange(clamp(value - 1))}
        disabled={disabled || value <= min}
        aria-label="Quitar uno"
      >
        −
      </button>
      <input
        type="number"
        inputMode="numeric"
        value={value}
        min={min}
        max={max}
        disabled={disabled}
        aria-label="Cantidad"
        onChange={(e) => {
          const n = Number.parseInt(e.target.value, 10);
          if (Number.isFinite(n)) onChange(clamp(n));
        }}
      />
      <button
        type="button"
        onClick={() => onChange(clamp(value + 1))}
        disabled={disabled || value >= max}
        aria-label="Agregar uno"
      >
        +
      </button>
    </div>
  );
}
