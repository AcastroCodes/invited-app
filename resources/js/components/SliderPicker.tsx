import React from 'react';

interface SliderPickerProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  valuePrefix?: React.ReactNode;
  onChange: (value: number) => void;
}

export function SliderPicker({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '%',
  valuePrefix,
  onChange,
}: SliderPickerProps) {
  const clamp = (v: number) => Math.max(min, Math.min(max, v));

  return (
    <div className="block space-y-1">
      <div className="flex items-center justify-between gap-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>
        <span className="truncate">{label}</span>
        <div className="flex items-center gap-1.5 shrink-0">
          {valuePrefix}
          <div
            className="flex items-center gap-0.5 rounded border px-1.5 py-0.5 shrink-0"
            style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-card)' }}
          >
            <input
              type="number"
              min={min}
              max={max}
              step={step}
              value={value}
              onChange={(e) => {
                const parsed = Number(e.target.value);
                if (!Number.isNaN(parsed)) {
                  onChange(clamp(parsed));
                }
              }}
              className="w-12 bg-transparent text-right font-mono text-[11px] outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              style={{ color: 'var(--text-main)' }}
            />
            {unit && <span className="font-mono text-[10px] opacity-70">{unit}</span>}
          </div>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(clamp(Number(e.target.value)))}
        className="w-full accent-[var(--primary-accent)] cursor-pointer"
      />
    </div>
  );
}
