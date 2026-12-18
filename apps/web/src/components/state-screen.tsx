import type { ReactNode } from 'react';
import { Asterisk, Star } from './brand';
import { Icon } from './icons';

/** Full, friendly screen for not found, error and offline states: a big mark in an arch, a title and the way out. */
export function StateScreen({ code, icon, title, body, actions, links }: { code?: string; icon: string; title: string; body?: ReactNode; actions?: ReactNode; links?: ReactNode }) {
  return (
    <div className="dark-section glow curve relative my-4 grid max-w-5xl items-center gap-10 overflow-hidden px-6 py-14 sm:px-12 md:grid-cols-[1fr_1.2fr]">
      <div className="relative mx-auto h-56 w-44 sm:h-72 sm:w-56" aria-hidden="true">
        <div className="arch absolute inset-0 bg-terracotta-500" />
        <span className="absolute inset-x-0 bottom-8 flex flex-col items-center gap-2 text-forest-900">
          <Icon name={icon} size={44} />
          {code && <span className="display text-4xl sm:text-5xl">{code}</span>}
        </span>
        <Star className="absolute -left-6 top-6 size-6 text-terracotta-300" />
      </div>
      <div className="relative z-[1] text-center md:text-left">
        <h1 className="display text-2xl text-white sm:text-4xl">{title}</h1>
        {body && <p className="mt-3 text-white/80">{body}</p>}
        {actions && <div className="mt-6 flex flex-wrap justify-center gap-3 md:justify-start">{actions}</div>}
        {links && <div className="mt-8 border-t border-white/10 pt-5 text-sm">{links}</div>}
      </div>
      <Asterisk className="absolute right-6 top-6 size-10 text-terracotta-500" />
    </div>
  );
}
