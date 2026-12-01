import { BrandMark } from "@/components/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-brand-hero p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <BrandMark inverted size="lg" />
        <div className="relative z-10 max-w-md">
          <h2 className="text-3xl font-semibold leading-tight">ICT e-Catalogue &amp; Procurement Portal</h2>
          <p className="mt-4 text-white/80">
            A dedicated procurement channel for the Solomon Islands Government ICT Services Department. Browse ICT
            products available through Harvey Norman, build quotations for internal approval and track every order
            through to delivery.
          </p>
          <ul className="mt-8 space-y-2 text-sm text-white/85">
            <li>• Authorised ICT officers only</li>
            <li>• Quotations with automatic cost and GST calculation</li>
            <li>• Approval workflow with full audit trail</li>
          </ul>
        </div>
        <p className="relative z-10 text-xs text-white/60">© {new Date().getFullYear()} Exceed Enterprise Limited · Honiara, Solomon Islands</p>
        <div aria-hidden className="absolute -bottom-24 -right-24 h-96 w-96 rotate-45 bg-brand-green/40" />
        <div aria-hidden className="absolute -bottom-10 right-40 h-2 w-[40rem] rotate-[-45deg] bg-brand-gold/80" />
      </aside>
      <main className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <BrandMark className="mb-8 lg:hidden" />
          {children}
        </div>
      </main>
    </div>
  );
}
