import { AppNav, LogoMark } from './AppNav';
import Image from 'next/image';

/**
 * Full-screen auth layout: sticky nav + centered card + hero backdrop. Every
 * auth page mounts through this so they all share the same first impression.
 */
export function AuthShell({
  title,
  subtitle,
  icon,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="studio-body studio-page">
      <AppNav />
      <main className="mx-auto grid max-w-6xl items-center justify-center gap-12 px-4 py-8 sm:px-10 sm:py-12 lg:grid-cols-2">
        <div aria-hidden className="relative hidden lg:block">
          <div className="absolute inset-3 -rotate-12 rounded-[50%] border-2 border-dashed border-violet-300" />
          <Image src="/worlds/fox.webp" width={1536} height={1024} unoptimized alt="" className="relative w-full drop-shadow-xl" />
        </div>
        <div className="studio-auth w-full max-w-[30rem] justify-self-center">
          <div className="studio-panel p-6 sm:p-9">
            <div className="mb-6">
              <div className="mb-3 inline-flex items-center justify-center">{icon ?? <LogoMark />}</div>
              <h1 className="studio-heading !text-3xl sm:!text-4xl">{title}</h1>
              {subtitle && <p className="mt-2 font-semibold text-slate-600">{subtitle}</p>}
            </div>
            {children}
          </div>
          {footer && <div className="mt-6 text-center">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
