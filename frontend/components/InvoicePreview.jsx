"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { invoicePreviewStyles } from "@/assets/dummyStyles";
import { getNavState, setNavState } from "@/lib/navState";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ??
  (process.env.NODE_ENV === "development" ? "http://localhost:4000" : "");
const PROFILE_ENDPOINT = `${API_BASE}/api/businessProfile/me`;
const INVOICE_ENDPOINT = (id) => `${API_BASE}/api/invoices/${id}`;

function resolveImageUrl(url) {
  if (!url) return null;
  const s = String(url).trim();
  if (!s || s === "null" || s === "undefined") return null;
  // data URI -> return directly
  if (s.startsWith("data:")) {
    return s;
  }

  if (/localhost|127\.0\.0\.1/.test(s)) {
    try {
      const parsed = new URL(s);
      const path =
        parsed.pathname + (parsed.search || "") + (parsed.hash || "");
      const resolved = `${API_BASE.replace(/\/+$/, "")}${path}`;
      return resolved;
    } catch (e) {
      // fallback: strip host prefix
      const path = s.replace(/^https?:\/\/[^/]+/, "");
      const resolved = `${API_BASE.replace(/\/+$/, "")}${path}`;
      return resolved;
    }
  }

  // absolute http(s) -> return as-is
  if (/^https?:\/\//i.test(s)) {
    return s;
  }

  // relative path like "/uploads/..." or "uploads/..."
  const resolved = `${API_BASE.replace(/\/+$/, "")}/${s.replace(/^\/+/, "")}`;
  return resolved;
}

function readJSON(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}
function writeJSON(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}
function getStoredInvoices() {
  return readJSON("invoices_v1", []) || [];
}

const defaultProfile = {
  businessName: "",
  email: "",
  address: "",
  phone: "",
  gst: "",
  stampDataUrl: null,
  signatureDataUrl: null,
  logoDataUrl: null,
  defaultTaxPercent: 0,
  signatureName: "",
  signatureTitle: "",
};

function currencyFmt(amount = 0, currency = "USD") {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${Number(amount || 0).toFixed(2)}`;
  }
}

function formatDate(dateInput) {
  if (!dateInput) return "—";
  const d = dateInput instanceof Date ? dateInput : new Date(String(dateInput));
  if (Number.isNaN(d.getTime())) return "—";
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${mm}/${dd}/${yyyy}`;
}

function normalizeClient(raw) {
  if (!raw) return { name: "", email: "", address: "", phone: "" };
  if (typeof raw === "string")
    return { name: raw, email: "", address: "", phone: "" };
  if (typeof raw === "object") {
    return {
      name: raw.name ?? raw.company ?? raw.client ?? "",
      email: raw.email ?? raw.emailAddress ?? "",
      address: raw.address ?? raw.addr ?? raw.clientAddress ?? "",
      phone: raw.phone ?? raw.contact ?? raw.mobile ?? "",
    };
  }
  return { name: "", email: "", address: "", phone: "" };
}

/* ----------------- icons ----------------- */
const PrintIcon = ({ className = "w-4 h-4" }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
    <path d="M6 14h12v8H6z" />
  </svg>
);
const EditIcon = ({ className = "w-4 h-4" }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);
const ArrowLeftIcon = ({ className = "w-4 h-4" }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
  >
    <path d="M19 12H5M12 19l-7-7 7-7" />
  </svg>
);

/* ----------------- component ----------------- */
export default function InvoicePreview() {
  const { id } = useParams();
  const router = useRouter();

  const { getToken } = useAuth();

  // Next's router has no equivalent of react-router's `navigate(to, { state })`;
  // a freshly-created/edited invoice handed off from another page is bridged via
  // sessionStorage, keyed by the id in the URL (read once, then falls back to a
  // server fetch on subsequent visits).
  const invoiceFromState = id ? getNavState(id) : null;
  const [invoice, setInvoice] = useState(() =>
    invoiceFromState ? invoiceFromState : null
  );
  const [loadingInvoice, setLoadingInvoice] = useState(
    !invoiceFromState && Boolean(id)
  );
  const [invoiceError, setInvoiceError] = useState(null);

  const [profile, setProfile] = useState(
    () => readJSON("business_profile", defaultProfile) || defaultProfile
  );
  const [profileLoading, setProfileLoading] = useState(false);

  // Premium Preview Enhancements: Template Switcher, Status Toggle, AI Email Reminder
  const [template, setTemplate] = useState("classic");
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [reminderTone, setReminderTone] = useState("professional");
  const [reminderLoading, setReminderLoading] = useState(false);
  const [reminderData, setReminderData] = useState(null);
  const [copied, setCopied] = useState(false);

  const prevTitleRef = useRef(
    typeof document !== "undefined" ? document.title : ""
  );

  const obtainToken = useCallback(async () => {
    if (typeof getToken !== "function") return null;
    try {
      let token = await getToken({ template: "default" }).catch(() => null);
      if (!token)
        token = await getToken({ forceRefresh: true }).catch(() => null);
      return token;
    } catch {
      return null;
    }
  }, [getToken]);


  useEffect(() => {
    let mounted = true;
    async function fetchInvoice() {
      if (!id || invoiceFromState) return;
      setLoadingInvoice(true);
      setInvoiceError(null);
      try {
        const token = await obtainToken();
        const headers = { Accept: "application/json" };
        if (token) headers["Authorization"] = `Bearer ${token}`;

        const res = await fetch(INVOICE_ENDPOINT(id), {
          method: "GET",
          headers,
        });
        if (res.ok) {
          const json = await res.json().catch(() => null);
          const data = json?.data ?? json ?? null;
          if (mounted && data) {
            const normalized = {
              ...data,
              id: data._id ?? data.id ?? id,
              items: Array.isArray(data.items)
                ? data.items
                : data.items
                ? [...data.items]
                : [],
              invoiceNumber: data.invoiceNumber ?? data.invoiceNumber ?? "",
              currency: data.currency || "USD",
            };
            setInvoice(normalized);
            return;
          }
        } else {
          console.warn("Failed to fetch invoice from server:", res.status);
        }
      } catch (err) {
        console.warn("Error fetching invoice:", err);
      } finally {
        if (!mounted) return;
        const all = getStoredInvoices();
        const found = all.find(
          (x) => x && (x.id === id || x._id === id || x.invoiceNumber === id)
        );
        if (found) setInvoice(found);
        else setInvoiceError("Invoice not found");
        setLoadingInvoice(false);
      }
    }
    fetchInvoice();
    return () => {
      mounted = false;
    };
  }, [id, invoiceFromState, obtainToken]);


  useEffect(() => {
    let mounted = true;
    async function fetchProfile() {
      setProfileLoading(true);
      try {
        const token = await obtainToken();
        const headers = { Accept: "application/json" };
        if (token) headers["Authorization"] = `Bearer ${token}`;

        const res = await fetch(PROFILE_ENDPOINT, { method: "GET", headers });
        if (!res.ok) {
          console.warn("Profile fetch returned non-ok:", res.status);
          setProfileLoading(false);
          return;
        }
        const json = await res.json().catch(() => null);
        const data = json?.data ?? json ?? null;
        if (mounted && data && typeof data === "object") {
          const normalized = {
            businessName:
              data.businessName ?? data.name ?? defaultProfile.businessName,
            email: data.email ?? defaultProfile.email,
            address: data.address ?? defaultProfile.address,
            phone: data.phone ?? defaultProfile.phone,
            gst: data.gst ?? defaultProfile.gst,
            stampDataUrl:
              data.stampUrl ?? data.stampDataUrl ?? defaultProfile.stampDataUrl,
            signatureDataUrl:
              data.signatureUrl ??
              data.signatureDataUrl ??
              defaultProfile.signatureDataUrl,
            logoDataUrl:
              data.logoUrl ?? data.logoDataUrl ?? defaultProfile.logoDataUrl,
            defaultTaxPercent: Number.isFinite(Number(data.defaultTaxPercent))
              ? Number(data.defaultTaxPercent)
              : defaultProfile.defaultTaxPercent,
            signatureName:
              data.signatureOwnerName ??
              data.signatureName ??
              defaultProfile.signatureName,
            signatureTitle:
              data.signatureOwnerTitle ??
              data.signatureTitle ??
              defaultProfile.signatureTitle,
          };
          setProfile(normalized);
          try {
            writeJSON("business_profile", normalized);
          } catch {}
        }
      } catch (err) {
        console.warn("Error fetching profile:", err);
      } finally {
        if (mounted) setProfileLoading(false);
      }
    }

    const stored = readJSON("business_profile", null);
    if (!stored) fetchProfile();
    return () => {
      mounted = false;
    };
  }, [obtainToken]);


  useEffect(() => {
    if (!invoice) return;
    const invoiceNumber =
      invoice.invoiceNumber || invoice.id || `invoice-${Date.now()}`;
    const safe = `Invoice-${String(invoiceNumber).replace(
      /[^\w\-_.() ]/g,
      "_"
    )}`;
    const prev = prevTitleRef.current ?? document.title;
    if (document.title !== safe) document.title = safe;
    return () => {
      try {
        document.title = prev;
      } catch {}
    };
  }, [invoice]);


  const handlePrint = useCallback(() => {
    const invoiceNumber =
      (invoice && (invoice.invoiceNumber || invoice.id)) ||
      `invoice-${Date.now()}`;
    const safe = `Invoice-${String(invoiceNumber).replace(
      /[^\w\-_.() ]/g,
      "_"
    )}`;

    const prevTitle = document.title;
    document.title = safe;
    window.print();

    // Restore title after a delay
    setTimeout(() => {
      document.title = prevTitle;
    }, 500);
  }, [invoice]);

  if (!invoice && (loadingInvoice || profileLoading)) {
    return <div className="p-6">Loading…</div>;
  }
  if (!invoice) {
    return (
      <div className={invoicePreviewStyles.pageContainer}>
        <div className={invoicePreviewStyles.emptyStateContainer}>
          <div className={invoicePreviewStyles.emptyStateCard}>
            <div className={invoicePreviewStyles.emptyStateIconContainer}>
              <svg
                className={invoicePreviewStyles.emptyStateIcon}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" />
                <line x1="9" y1="9" x2="15" y2="15" />
              </svg>
            </div>
            <h3 className={invoicePreviewStyles.emptyStateTitle}>
              Invoice Not Found
            </h3>
            <p className={invoicePreviewStyles.emptyStateMessage}>
              The invoice you're looking for doesn't exist or may have been
              deleted.
            </p>
            <div className="mt-6">
              <button
                onClick={() => router.back()}
                className={invoicePreviewStyles.emptyStateButton}
              >
                <ArrowLeftIcon className="w-4 h-4" /> Back to Invoices
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const items = (
    invoice.items && Array.isArray(invoice.items) ? invoice.items : []
  ).filter(Boolean);
  const subtotal = items.reduce(
    (s, it) => s + Number(it.qty || 0) * Number(it.unitPrice || 0),
    0
  );
  const discountPercent = Math.min(100, Math.max(0, Number(invoice.discountPercent ?? 0)));
  const discountAmount = (subtotal * discountPercent) / 100;
  const taxableSubtotal = Math.max(0, subtotal - discountAmount);
  const taxPercent = Number(
    invoice.taxPercent ?? profile.defaultTaxPercent ?? 18
  );
  const tax = (taxableSubtotal * taxPercent) / 100;
  const total = taxableSubtotal + tax;

  const logo = resolveImageUrl(
    invoice.logoDataUrl ?? profile.logoDataUrl ?? null
  );
  const stamp = resolveImageUrl(
    invoice.stampDataUrl ?? profile.stampDataUrl ?? null
  );
  const signature = resolveImageUrl(
    invoice.signatureDataUrl ?? profile.signatureDataUrl ?? null
  );

  const signatureName = invoice.signatureName ?? profile.signatureName ?? "";
  const signatureTitle = invoice.signatureTitle ?? profile.signatureTitle ?? "";

  const client = normalizeClient(invoice.client);
  const invoiceCurrency = invoice.currency || "USD";

  function goToEdit() {
    setNavState(invoice.id, invoice);
    router.push(`/app/invoices/${invoice.id}/edit`);
  }

  async function handleQuickStatusChange(nextStatus) {
    setStatusUpdating(true);
    try {
      const token = await obtainToken();
      const res = await fetch(
        `${API_BASE}/api/invoices/${encodeURIComponent(invoice._id || invoice.id)}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ status: nextStatus }),
        }
      );
      if (!res.ok) throw new Error("Status update failed");
      setInvoice((prev) => (prev ? { ...prev, status: nextStatus } : prev));
    } catch (err) {
      alert(err?.message || "Failed to update status");
    } finally {
      setStatusUpdating(false);
    }
  }

  async function generateReminder(toneToUse = reminderTone) {
    setReminderLoading(true);
    setCopied(false);
    try {
      const token = await obtainToken();
      const res = await fetch(`${API_BASE}/api/ai/reminder`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          tone: toneToUse,
          invoice: {
            ...invoice,
            client,
            total,
            currency: invoiceCurrency,
            fromBusinessName: invoice.fromBusinessName || profile.businessName || "Our Team",
          },
        }),
      });
      const json = await res.json().catch(() => null);
      if (json?.data) {
        setReminderData(json.data);
      }
    } catch (err) {
      console.error("Reminder generation failed:", err);
    } finally {
      setReminderLoading(false);
    }
  }

  function openReminderModal() {
    setReminderOpen(true);
    generateReminder(reminderTone);
  }

  const templateWrapperClass =
    template === "executive"
      ? `${invoicePreviewStyles.printArea} border-t-8 border-t-slate-900`
      : template === "minimal"
        ? `${invoicePreviewStyles.printArea} border-t-4 border-t-indigo-600`
        : invoicePreviewStyles.printArea;

  return (
    <div className={invoicePreviewStyles.pageContainer}>
      <div className={invoicePreviewStyles.container}>
        {/* Header Actions */}
        <div
          className={`${invoicePreviewStyles.headerContainer} ${invoicePreviewStyles.noPrint}`}
        >
          <div>
            <h1 className={invoicePreviewStyles.headerTitle}>
              Invoice Preview
            </h1>
            <p className={invoicePreviewStyles.headerSubtitle}>
              Review invoice{" "}
              <span className={invoicePreviewStyles.headerInvoiceNumber}>
                #{invoice.invoiceNumber || invoice.id}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Template switcher */}
            <div className="inline-flex items-center rounded-xl bg-white border border-slate-200 p-1 shadow-xs">
              {[
                { key: "classic", label: "Classic" },
                { key: "executive", label: "Executive" },
                { key: "minimal", label: "Minimal" },
              ].map((tpl) => (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => setTemplate(tpl.key)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                    template === tpl.key
                      ? "bg-slate-900 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {tpl.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={statusUpdating}
              onClick={() =>
                handleQuickStatusChange(
                  String(invoice.status || "").toLowerCase() === "paid" ? "unpaid" : "paid"
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors disabled:opacity-50"
            >
              {String(invoice.status || "").toLowerCase() === "paid"
                ? "Mark Unpaid"
                : "Mark Paid"}
            </button>

            <button
              type="button"
              onClick={openReminderModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-700 hover:to-violet-700 shadow-sm transition-all"
            >
              AI Reminder Email
            </button>

            <button
              onClick={goToEdit}
              className={invoicePreviewStyles.editInvoiceButton}
            >
              <EditIcon className="w-4 h-4" /> Edit Invoice
            </button>

            <button
              onClick={handlePrint}
              className={invoicePreviewStyles.printButton}
            >
              <PrintIcon className="w-4 h-4" /> Print / Save as PDF
            </button>
          </div>
        </div>

        {/* Printable invoice area */}
        <div id="print-area" className={templateWrapperClass}>
          <div className={invoicePreviewStyles.printHeader}>
            <div className={invoicePreviewStyles.companyInfo}>
              {logo && (
                <img
                  src={logo}
                  alt="Company Logo"
                  className={invoicePreviewStyles.logo}
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              )}
              <div>
                <div className={invoicePreviewStyles.invoiceFromLabel}>
                  Invoice From
                </div>
                <div className={invoicePreviewStyles.companyName}>
                  {invoice.fromBusinessName || profile.businessName || "—"}
                </div>
                <div className={invoicePreviewStyles.companyAddress}>
                  {invoice.fromAddress || profile.address || "—"}
                </div>
                <div className={invoicePreviewStyles.companyContact}>
                  {invoice.fromEmail || profile.email ? (
                    <div>
                      <strong>Email:</strong>{" "}
                      {invoice.fromEmail || profile.email}
                    </div>
                  ) : null}
                  {invoice.fromPhone || profile.phone ? (
                    <div>
                      <strong>Phone:</strong>{" "}
                      {invoice.fromPhone || profile.phone}
                    </div>
                  ) : null}
                  {invoice.fromTaxId || invoice.fromGst || profile.taxId || profile.gst ? (
                    <div>
                      <strong>Tax ID:</strong> {invoice.fromTaxId || invoice.fromGst || profile.taxId || profile.gst}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            <div className={invoicePreviewStyles.invoiceInfo}>
              <div className={invoicePreviewStyles.invoiceTitle}>INVOICE</div>
              <div className={invoicePreviewStyles.invoiceNumber}>
                #{invoice.invoiceNumber || invoice.id}
              </div>

              <div className={invoicePreviewStyles.invoiceDetails}>
                <div className={invoicePreviewStyles.invoiceDetailRow}>
                  <span className={invoicePreviewStyles.invoiceDetailLabel}>
                    Invoice Date:
                  </span>
                  <span className={invoicePreviewStyles.invoiceDetailValue}>
                    {invoice.issueDate ? formatDate(invoice.issueDate) : "—"}
                  </span>
                </div>
                <div className={invoicePreviewStyles.invoiceDetailRow}>
                  <span className={invoicePreviewStyles.invoiceDetailLabel}>
                    Due Date:
                  </span>
                  <span className={invoicePreviewStyles.invoiceDetailValue}>
                    {invoice.dueDate ? formatDate(invoice.dueDate) : "—"}
                  </span>
                </div>
                <div className={invoicePreviewStyles.invoiceDetailRow}>
                  <span className={invoicePreviewStyles.invoiceDetailLabel}>
                    Status:
                  </span>
                  <span
                    className={`${invoicePreviewStyles.invoiceDetailValue} ${
                      invoice.status === "paid"
                        ? invoicePreviewStyles.statusPaid
                        : invoice.status === "unpaid"
                        ? invoicePreviewStyles.statusUnpaid
                        : invoice.status === "overdue"
                        ? invoicePreviewStyles.statusOverdue
                        : invoicePreviewStyles.statusDraft
                    }`}
                  >
                    {invoice.status
                      ? invoice.status.charAt(0).toUpperCase() +
                        invoice.status.slice(1)
                      : "Draft"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Client & Payment Details */}
          <div className={invoicePreviewStyles.section}>
            <div className={invoicePreviewStyles.flexContainer}>
              <div className="flex-1">
                <div className={invoicePreviewStyles.billToLabel}>Bill To</div>
                <div className={invoicePreviewStyles.clientDetails}>
                  <div className={invoicePreviewStyles.clientName}>
                    {client.name || "Client Name"}
                  </div>
                  {client.address && (
                    <div className={invoicePreviewStyles.clientText}>
                      {client.address}
                    </div>
                  )}
                  {client.email && (
                    <div className={invoicePreviewStyles.clientText}>
                      {client.email}
                    </div>
                  )}
                  {client.phone && (
                    <div className={invoicePreviewStyles.clientText}>
                      {client.phone}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex-1">
                <div className={invoicePreviewStyles.paymentDetailsLabel}>
                  Payment Details
                </div>
                <div className={invoicePreviewStyles.paymentDetails}>
                  <div className={invoicePreviewStyles.paymentDetailRow}>
                    <span className={invoicePreviewStyles.paymentDetailLabel}>
                      Currency:
                    </span>
                    <span className={invoicePreviewStyles.paymentDetailValue}>
                      {invoiceCurrency}
                    </span>
                  </div>
                  {invoice.paymentTerms && (
                    <div className={invoicePreviewStyles.paymentDetailRow}>
                      <span className={invoicePreviewStyles.paymentDetailLabel}>
                        Terms:
                      </span>
                      <span className={invoicePreviewStyles.paymentDetailValue}>
                        {invoice.paymentTerms}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Items Table */}
          <div className={invoicePreviewStyles.section}>
            <div className="overflow-x-auto">
              <table className={invoicePreviewStyles.table}>
                <thead>
                  <tr>
                    <th style={{ width: "50%", minWidth: "150px" }}>
                      Description
                    </th>
                    <th
                      style={{
                        width: "15%",
                        textAlign: "right",
                        minWidth: "70px",
                      }}
                    >
                      Quantity
                    </th>
                    <th
                      style={{
                        width: "20%",
                        textAlign: "right",
                        minWidth: "90px",
                      }}
                    >
                      Unit Price
                    </th>
                    <th
                      style={{
                        width: "15%",
                        textAlign: "right",
                        minWidth: "80px",
                      }}
                    >
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.length ? (
                    items.map((it, idx) => (
                      <tr key={it.id || idx}>
                        <td className={invoicePreviewStyles.tableCell}>
                          {it.description || "Item Description"}
                        </td>
                        <td style={{ textAlign: "right" }}>{it.qty || 0}</td>
                        <td style={{ textAlign: "right" }}>
                          {currencyFmt(it.unitPrice, invoiceCurrency)}
                        </td>
                        <td style={{ textAlign: "right", fontWeight: "600" }}>
                          {currencyFmt(
                            Number(it.qty || 0) * Number(it.unitPrice || 0),
                            invoiceCurrency
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan="4"
                        style={{
                          textAlign: "center",
                          padding: "20px",
                          color: "#6b7280",
                        }}
                      >
                        No items added to this invoice
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Notes */}
          {invoice.notes && (
            <div className={invoicePreviewStyles.section}>
              <div className={invoicePreviewStyles.notesLabel}>Notes</div>
              <div className={invoicePreviewStyles.notesContent}>
                {invoice.notes}
              </div>
            </div>
          )}

          {/* Totals, Signature, Stamp */}
          <div className={invoicePreviewStyles.section}>
            <div className={invoicePreviewStyles.flexContainer}>
              <div className="flex-1">
                <div className={invoicePreviewStyles.signatureLabel}>
                  Authorized Signature
                </div>
                {signature ? (
                  <div className={invoicePreviewStyles.signatureContainer}>
                    <img
                      src={signature}
                      alt="Authorized Signature"
                      className={invoicePreviewStyles.signatureImage}
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                    {(signatureName || signatureTitle) && (
                      <div className="mt-2 text-sm text-gray-700">
                        <div className={invoicePreviewStyles.signatureName}>
                          {signatureName}
                        </div>
                        {signatureTitle && (
                          <div className={invoicePreviewStyles.signatureTitle}>
                            {signatureTitle}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className={invoicePreviewStyles.placeholderContainer}>
                    No Signature
                  </div>
                )}
              </div>

              <div className="flex-1 text-center">
                <div className={invoicePreviewStyles.stampLabel}>
                  Company Stamp
                </div>
                {stamp ? (
                  <img
                    src={stamp}
                    alt="Company Stamp"
                    className={invoicePreviewStyles.stampImage}
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <div className={invoicePreviewStyles.placeholderContainer}>
                    No Stamp
                  </div>
                )}
              </div>

              <div className="flex-1">
                <div className={invoicePreviewStyles.totalsContainer}>
                  <div className="space-y-2">
                    <div className={invoicePreviewStyles.totalsRow}>
                      <span className={invoicePreviewStyles.totalsLabel}>
                        Subtotal
                      </span>
                      <span className={invoicePreviewStyles.totalsValue}>
                        {currencyFmt(subtotal, invoiceCurrency)}
                      </span>
                    </div>
                    {discountAmount > 0 && (
                      <div className={invoicePreviewStyles.totalsRow}>
                        <span className="text-sm text-emerald-700">
                          Discount ({discountPercent}%)
                        </span>
                        <span className="text-sm font-semibold text-emerald-700">
                          -{currencyFmt(discountAmount, invoiceCurrency)}
                        </span>
                      </div>
                    )}
                    <div className={invoicePreviewStyles.totalsRow}>
                      <span className={invoicePreviewStyles.totalsLabel}>
                        Tax ({taxPercent}%)
                      </span>
                      <span className={invoicePreviewStyles.totalsValue}>
                        {currencyFmt(tax, invoiceCurrency)}
                      </span>
                    </div>
                    <div className={invoicePreviewStyles.totalDivider}>
                      <div className={invoicePreviewStyles.totalsRow}>
                        <span className={invoicePreviewStyles.totalAmountLabel}>
                          Total Amount
                        </span>
                        <span className={invoicePreviewStyles.totalAmountValue}>
                          {currencyFmt(total, invoiceCurrency)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className={invoicePreviewStyles.footer}>
            <div className={invoicePreviewStyles.footerText}>
              {invoice.paymentTerms ||
                invoice.terms ||
                invoice.footnote ||
                "Thank you for your business. We appreciate your trust in our services."}
            </div>
            <div className={invoicePreviewStyles.footerSubText}>
              Invoice generated by PromptToInvoice • {formatDate(new Date())}
            </div>
          </div>
        </div>
      </div>

      {/* Smart AI Payment Reminder Modal */}
      {reminderOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print">
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setReminderOpen(false)}
          />
          <div className="relative z-10 w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Smart AI Payment Reminder
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Context-aware email for {client.name || "Client"} · #{invoice.invoiceNumber || invoice.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReminderOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none px-2 py-1"
              >
                ✕
              </button>
            </div>

            <div className="flex items-center gap-2">
              {["friendly", "professional", "firm"].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setReminderTone(t);
                    generateReminder(t);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                    reminderTone === t
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {reminderLoading ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Drafting tailored reminder email with Gemini AI...
              </div>
            ) : reminderData ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={reminderData.subject || ""}
                    onChange={(e) =>
                      setReminderData((prev) => ({ ...prev, subject: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Email Body
                  </label>
                  <textarea
                    rows={7}
                    value={reminderData.body || ""}
                    onChange={(e) =>
                      setReminderData((prev) => ({ ...prev, body: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const full = `Subject: ${reminderData.subject}\n\n${reminderData.body}`;
                      navigator.clipboard?.writeText(full);
                      setCopied(true);
                    }}
                    className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50"
                  >
                    {copied ? "Copied!" : "Copy Email"}
                  </button>
                  <a
                    href={`mailto:${encodeURIComponent(client.email || "")}?subject=${encodeURIComponent(
                      reminderData.subject || ""
                    )}&body=${encodeURIComponent(reminderData.body || "")}`}
                    className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 shadow-xs"
                  >
                    Open in Mail App
                  </a>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
