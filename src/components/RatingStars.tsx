import { Star } from 'lucide-react';
import { cx } from '../lib/format';

interface RatingStarsProps {
  rating: number;
  count?: number;
  compact?: boolean;
}

export function RatingStars({ rating, count, compact = false }: RatingStarsProps) {
  const rounded = Math.round(rating);
  return (
    <span className={cx('rating', compact && 'rating--compact')} aria-label={`Rated ${rating} out of 5`}>
      <span className="rating__stars" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((index) => (
          <Star
            key={index}
            size={compact ? 12 : 14}
            strokeWidth={1.5}
            className={index <= rounded ? 'rating__star is-on' : 'rating__star'}
            fill={index <= rounded ? 'currentColor' : 'none'}
          />
        ))}
      </span>
      {!compact && <span className="rating__value">{rating.toFixed(1)}</span>}
      {typeof count === 'number' && <span className="rating__count">({count})</span>}
    </span>
  );
}
