import { createElement, type ReactNode } from 'react';
import '../vendor/liquid-glass.js';

export function GlassSurface({ className, children }: { className: string; children: ReactNode }) {
  return createElement('liquid-glass', {
    className, strength: '35', depth: '5', blur: '12', chromatic: '2',
  }, children);
}
