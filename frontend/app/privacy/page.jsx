import Link from "next/link";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-slate-50 py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200/80 shadow-sm p-8 sm:p-12">
        <Link href="/" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
          ← Back to PromptToInvoice
        </Link>
        <h1 className="mt-6 text-3xl font-bold tracking-tight text-slate-900">Privacy Policy</h1>
        <p className="mt-2 text-sm text-slate-500">Last updated: December 2026</p>
        <div className="mt-8 space-y-6 text-slate-600 leading-relaxed text-sm sm:text-base">
          <p>
            PromptToInvoice collects only the account, business profile, and invoice information
            required to provide invoicing, PDF generation, and AI parsing services.
          </p>
          <p>
            Account passwords are salted and hashed with bcrypt, and API requests are authenticated
            using signed JWT session tokens. Prompts submitted to the AI Invoice Generator are used
            solely to structure your draft invoice.
          </p>
          <p>
            You may update or delete your invoices and business profile at any time from your
            workspace.
          </p>
        </div>
      </div>
    </div>
  );
}
