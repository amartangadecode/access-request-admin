import type { ReactNode } from 'react';

export interface DecisionAlertProps {
  tone: 'danger' | 'warning';
  title?: string;
  children: ReactNode;
}
