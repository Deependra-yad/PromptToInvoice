import Link from "next/link";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-slate-50 py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200/80 shadow-sm p-8 sm:p-12">
        <Link href="/" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
          ← Back to PromptToInvoice
        </Link>
        <h1 className="mt-6 text-3xl font-bold tracking-tight text-slate-900">Terms of Service</h1>
        <p className="mt-2 text-sm text-slate-500">Last updated: December 2026</p>
        <div className="mt-8 space-y-6 text-slate-600 leading-relaxed text-sm sm:text-base">
          <p>
            Welcome to PromptToInvoice. By creating an account or generating invoices through our
            platform, you agree to use the service lawfully and accurately represent your business
            and billing details.
          </p>
          <p>
            AI-generated invoice drafts are provided for speed and convenience. You are responsible
            for reviewing line items, tax rates, totals, and compliance requirements before sending
            invoices to clients.
          </p>
          <p>
            You retain full ownership of all business profiles, client records, and invoice data you
            create on PromptToInvoice.
          </p>
        </div>
      </div>
    </div>
  );
}
