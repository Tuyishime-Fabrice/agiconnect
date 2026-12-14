import { Mark } from './icons';

export function AuthCard({ title, intro, children, footer }: { title: string; intro?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md">
      <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <div className="mb-4 flex justify-center">
          <Mark size={48} />
        </div>
        <h1 className="text-center text-2xl font-bold">{title}</h1>
        {intro && <p className="mb-6 mt-1 text-center text-slate-600">{intro}</p>}
        {!intro && <div className="mb-6" />}
        {children}
      </div>
      {footer && <p className="mt-4 text-center text-sm">{footer}</p>}
    </div>
  );
}
