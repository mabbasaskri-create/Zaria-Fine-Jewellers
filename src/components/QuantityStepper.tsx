import { Minus, Plus } from 'lucide-react';
import { cx } from '../lib/format';

interface QuantityStepperProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
  size?: 'sm' | 'md';
  label?: string;
}

export function QuantityStepper({
  value,
  min = 1,
  max = 99,
  onChange,
  size = 'md',
  label = 'Quantity',
}: QuantityStepperProps) {
  return (
    <div className={cx('stepper', size === 'sm' && 'stepper--sm')} role="group" aria-label={label}>
      <button
        type="button"
        className="stepper__btn"
        aria-label="Decrease quantity"
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
      >
        <Minus size={size === 'sm' ? 13 : 15} />
      </button>
      <span className="stepper__value" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className="stepper__btn"
        aria-label="Increase quantity"
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
      >
        <Plus size={size === 'sm' ? 13 : 15} />
      </button>
    </div>
  );
}
