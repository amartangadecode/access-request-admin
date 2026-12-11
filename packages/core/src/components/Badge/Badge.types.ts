import type { ComponentPropsWithoutRef } from 'react';

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export interface BadgeProps extends ComponentPropsWithoutRef<'span'> {
  /** Color only reinforces the text; the text must carry the meaning. */
  tone?: BadgeTone;
}
