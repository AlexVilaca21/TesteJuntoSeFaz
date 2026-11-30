'use client';

import { motion } from 'motion/react';
import { Logo } from '@/components/brand/logo';

type AuthShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
};

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
}: AuthShellProps) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-canvas text-ink">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 auth-atmosphere"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 auth-grid opacity-[0.35]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 top-16 h-72 w-72 rounded-full bg-ember/20 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 bottom-10 h-80 w-80 rounded-full bg-teal/15 blur-3xl"
      />

      <div className="relative mx-auto flex min-h-screen w-full max-w-xl flex-col items-center justify-center px-5 py-12 text-center sm:max-w-2xl sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="-mt-10 mb-8 flex w-full flex-col items-center sm:-mt-14 sm:mb-10"
        >
          <Logo size="hero" />
          <p className="mt-5 max-w-xl text-xl font-medium leading-relaxed text-ink/80 sm:text-2xl">
            O lugar certo, na hora certa — eventos, assentos e ingresso com QR.
          </p>
        </motion.div>

        <motion.section
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.6,
            delay: 0.12,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="w-full max-w-xl rounded-xl border border-line/80 bg-canvas/75 p-8 text-left shadow-[0_20px_60px_-40px_rgba(15,28,36,0.55)] backdrop-blur-md sm:p-10"
        >
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-ember">
            {eyebrow}
          </p>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
            {title}
          </h1>
          <p className="mt-3 text-lg font-medium leading-relaxed text-ink/80">
            {description}
          </p>
          <div className="mt-8">{children}</div>
        </motion.section>
      </div>
    </div>
  );
}
