"use client";

import React, { useCallback, useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { dashboardStyles } from '@/assets/dummyStyles';
import { useAuth } from "@/context/AuthContext";
import KpiCard from '@/components/KpiCard';
import { EyeIcon, FileTextIcon, Sparkles, Download, TrendingUp, AlertCircle } from "lucide-react";
import StatusBadge from '@/components/StatusBadge';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  (process.env.NODE_ENV === "development" ? "http://localhost:4000" : "");

/* normalize client object */
function normalizeClient(raw) {
  if (!raw) return { name: "", email: "", address: "", phone: "" };
  if (typeof raw === "string")
    return { name: raw, email: "", address: "", phone: "" };
  if (typeof raw === "object") {
    return {
      name: raw.name ?? raw.company ?? raw.client ?? "",
      email: raw.email ?? raw.emailAddress ?? "",
      address: raw.address ?? "",
      phone: raw.phone ?? raw.contact ?? "",
    };
  }
  return { name: "", email: "", address: "", phone: "" };
}

function currencyFmt(amount = 0, currency = "USD") {
  try {
    const n = Number(amount || 0);
    return new Intl.NumberFormat(
      "en-US",
      { style: "currency", currency }
    ).format(n);
  } catch {
    return `${currency} ${amount}`;
  }
}

function capitalize(s) {
  if (!s) return s;
  return String(s).charAt(0).toUpperCase() + String(s).slice(1);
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

const Dashboard = () => {
  const router = useRouter();
  const { getToken, isSignedIn } = useAuth();

  const obtainToken = useCallback(async () => {
    if (typeof getToken !== "function") return null;
    try {
      let token = await getToken({ template: "default" }).catch(() => null);
      if (!token) {
        token = await getToken({ forceRefresh: true }).catch(() => null);
      }
      return token;
    } catch {
      return null;
    }
  }, [getToken]);

  const [storedInvoices, setStoredInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [businessProfile, setBusinessProfile] = useState(null);

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const token = await obtainToken();
      const headers = { Accept: "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch(`${API_BASE_URL}/api/invoices`, { method: "GET", headers });

      const json = await res.json().catch(() => null);

      if (res.status === 401) {
        setError("Unauthorized. Please sign in.");
        setStoredInvoices([]);
        return;
      }

      if (!res.ok) {
        throw new Error(json?.message || `Failed (${res.status})`);
      }

      const raw = json?.data || [];

      const mapped = (Array.isArray(raw) ? raw : []).map((inv) => {
        const amountVal = Number(inv?.total ?? inv?.amount ?? 0);
        const currency = (inv?.currency || "USD").toUpperCase();

        return {
          ...inv,
          id: inv?.invoiceNumber || inv?._id || String(inv?._id || ""),
          client: normalizeClient(inv?.client),
          amount: amountVal,
          currency,
          status:
            typeof inv?.status === "string"
              ? capitalize(inv.status)
              : inv?.status || "Draft",
        };
      });

      setStoredInvoices(mapped);
    } catch (err) {
      console.error("Failed to fetch invoices:", err);
      setError(err?.message || "Failed to load invoices");
      setStoredInvoices([]);
    } finally {
      setLoading(false);
    }
  }, [obtainToken]);

  const fetchBusinessProfile = useCallback(async () => {
    try {
      const token = await obtainToken();
      if (!token) return;

      const res = await fetch(`${API_BASE_URL}/api/businessProfile/me`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      });

      if (!res.ok) return;

      const json = await res.json().catch(() => null);
      if (json?.data) setBusinessProfile(json.data);
    } catch (err) {
      console.warn("Failed to fetch business profile:", err);
    }
  }, [obtainToken]);

  useEffect(() => {
    fetchInvoices();
    fetchBusinessProfile();

    function onStorage(e) {
      if (e.key === "invoices_v1") fetchInvoices();
    }

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [fetchInvoices, fetchBusinessProfile, isSignedIn]);

  const kpis = useMemo(() => {
    const totalInvoices = storedInvoices.length;
    const paidInvoices = storedInvoices.filter(inv => inv.status === "Paid");
    const unpaidInvoices = storedInvoices.filter(inv => inv.status === "Unpaid");
    const overdueInvoices = storedInvoices.filter(inv => inv.status === "Overdue");
    const draftInvoices = storedInvoices.filter(inv => inv.status === "Draft");
    const totalPaid = paidInvoices.reduce((sum, inv) => sum + (inv.amount || 0), 0);
    const totalUnpaid = storedInvoices
      .filter(inv => inv.status !== "Paid")
      .reduce((sum, inv) => sum + (inv.amount || 0), 0);
    const paidCount = paidInvoices.length;
    const paidPercentage = totalInvoices > 0 ? (paidCount / totalInvoices) * 100 : 0;

    return {
      totalInvoices,
      totalPaid,
      totalUnpaid,
      paidCount,
      unpaidCount: unpaidInvoices.length,
      overdueCount: overdueInvoices.length,
      draftCount: draftInvoices.length,
      paidPercentage,
    };
  }, [storedInvoices]);

  const chartBars = useMemo(() => {
    const slice = [...storedInvoices].slice(0, 6).reverse();
    const maxVal = Math.max(...slice.map((i) => Number(i.amount || 0)), 1);
    return slice.map((inv) => ({
      id: inv.id,
      label: (inv?.client?.name || inv.id || "Inv").slice(0, 12),
      amount: Number(inv.amount || 0),
      currency: inv.currency || "USD",
      status: inv.status || "Draft",
      pct: Math.max(8, Math.round((Number(inv.amount || 0) / maxVal) * 100)),
    }));
  }, [storedInvoices]);

  function exportCsv() {
    if (!storedInvoices.length) return;
    const headers = ["Invoice Number", "Client", "Email", "Issue Date", "Due Date", "Status", "Currency", "Total"];
    const rows = storedInvoices.map((inv) => [
      inv.id,
      inv?.client?.name || "",
      inv?.client?.email || "",
      inv.issueDate || "",
      inv.dueDate || "",
      inv.status || "",
      inv.currency || "USD",
      Number(inv.amount || 0).toFixed(2),
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `prompttoinvoice-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const recent = useMemo(() => [...storedInvoices].slice(0, 5), [storedInvoices]);

  function getClientName(inv) {
    return inv?.client?.name || "Unknown";
  }

  function getClientInitial(inv) {
    const name = getClientName(inv);
    return name ? name.charAt(0).toUpperCase() : "?";
  }

  function openInvoice(inv) {
    if (!inv?.id) return;
    router.push(`/app/invoices/${inv.id}`);
  }

  return (
    <div className={dashboardStyles.pageContainer}>
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className={dashboardStyles.headerContainer}>
          <h1 className={dashboardStyles.headerTitle}>Dashboard Overview</h1>
          <p className={dashboardStyles.headerSubtitle}>
            Track your invoicing performance, cash flow, and AI-powered billing
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={exportCsv}
            disabled={!storedInvoices.length}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 hover:border-slate-300 disabled:opacity-40 transition-all shadow-xs"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => router.push("/app/invoices?ai=1")}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold hover:from-indigo-700 hover:to-violet-700 shadow-md shadow-indigo-500/20 transition-all"
          >
            <Sparkles className="w-4 h-4" />
            Create with AI
          </button>
        </div>
      </div>

      {/* Premium AI Quick Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 sm:p-6 shadow-lg border border-indigo-500/20">
        <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-medium">
              <Sparkles className="w-3 h-3" />
              Gemini AI Engine Active
            </div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight">
              Turn any project note or email into a client-ready invoice in seconds
            </h2>
            <p className="text-sm text-slate-300 max-w-2xl">
              Describe hours, rates, tax, discounts, and payment terms in plain English — PromptToInvoice extracts every detail and calculates totals automatically.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => router.push("/app/invoices?ai=1")}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-900 font-semibold text-sm hover:bg-indigo-50 transition-all shadow-sm"
            >
              <Sparkles className="w-4 h-4 text-indigo-600" />
              Launch AI Generator
            </button>
            <button
              type="button"
              onClick={() => router.push("/app/create-invoice")}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-medium text-sm transition-all"
            >
              Manual Form
            </button>
          </div>
        </div>
      </div>

      {kpis.overdueCount > 0 && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>
              You have <strong>{kpis.overdueCount}</strong> overdue invoice{kpis.overdueCount > 1 ? "s" : ""}. Open an invoice preview to send a 1-click AI payment reminder.
            </span>
          </div>
          <button
            type="button"
            onClick={() => router.push("/app/invoices")}
            className="text-xs font-semibold text-rose-700 hover:text-rose-900 underline shrink-0"
          >
            Review now
          </button>
        </div>
      )}

      {loading ? (
        <div className="p-6">Loading...</div>
      ) : error ? (
        <div className="p-6">
          <div className="text-red-600 mb-3">Error: {error}</div>
          <div className="flex gap-2">
            <button onClick={fetchInvoices} className="px-3 py-1 bg-blue-600 text-white rounded">Retry</button>
            {String(error).toLowerCase().includes("unauthorized") && (
              <button onClick={() => router.push("/login")} className="px-3 py-1 bg-gray-700 text-white rounded">Sign in</button>
            )}
          </div>
        </div>
      ) : null}

      <div className={dashboardStyles.kpiGrid}>
        <KpiCard title="Total Invoices" value={kpis.totalInvoices} hint={`${kpis.paidCount} paid · ${kpis.unpaidCount + kpis.overdueCount} open`} iconType="document" trend={8.5} />
        <KpiCard title="Total Paid" value={currencyFmt(kpis.totalPaid, "USD")} hint="Received Amount" iconType="revenue" trend={12.2} />
        <KpiCard title="Total Unpaid" value={currencyFmt(kpis.totalUnpaid, "USD")} hint="Outstanding Balance" iconType="clock" trend={-3.1} />
      </div>

      {/* Revenue Chart & Status Distribution */}
      {storedInvoices.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-indigo-600" />
                  Recent Invoice Volume
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Latest 6 invoices by total amount</p>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />Paid</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" />Unpaid</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />Draft</span>
              </div>
            </div>
            <div className="grid grid-cols-6 gap-3 items-end h-44 pt-4">
              {chartBars.map((bar) => {
                const colorClass =
                  bar.status === "Paid"
                    ? "from-emerald-500 to-teal-400"
                    : bar.status === "Overdue"
                      ? "from-rose-500 to-red-400"
                      : bar.status === "Unpaid"
                        ? "from-amber-500 to-orange-400"
                        : "from-indigo-500 to-violet-400";
                return (
                  <button
                    key={bar.id}
                    type="button"
                    onClick={() => router.push(`/app/invoices/${bar.id}/preview`)}
                    className="group flex flex-col items-center justify-end h-full gap-2 focus:outline-none"
                    title={`${bar.label} (${bar.status}): ${currencyFmt(bar.amount, bar.currency)}`}
                  >
                    <span className="text-[11px] font-semibold text-slate-600 tabular-nums opacity-80 group-hover:opacity-100">
                      {currencyFmt(bar.amount, bar.currency)}
                    </span>
                    <div className="w-full max-w-[44px] flex-1 flex items-end">
                      <div
                        style={{ height: `${bar.pct}%` }}
                        className={`w-full rounded-t-lg bg-gradient-to-t ${colorClass} opacity-90 group-hover:opacity-100 group-hover:scale-y-105 origin-bottom transition-all duration-300 shadow-xs`}
                      />
                    </div>
                    <span className="text-[11px] text-slate-500 truncate max-w-full">
                      {bar.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 flex flex-col justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Status Breakdown</h3>
              <p className="text-xs text-slate-500 mt-0.5">Distribution across all {kpis.totalInvoices} invoices</p>

              {/* Stacked bar */}
              <div className="mt-5 h-3 w-full rounded-full bg-slate-100 overflow-hidden flex">
                {kpis.paidCount > 0 && (
                  <div
                    style={{ width: `${(kpis.paidCount / kpis.totalInvoices) * 100}%` }}
                    className="bg-emerald-500 h-full"
                  />
                )}
                {kpis.unpaidCount > 0 && (
                  <div
                    style={{ width: `${(kpis.unpaidCount / kpis.totalInvoices) * 100}%` }}
                    className="bg-amber-500 h-full"
                  />
                )}
                {kpis.overdueCount > 0 && (
                  <div
                    style={{ width: `${(kpis.overdueCount / kpis.totalInvoices) * 100}%` }}
                    className="bg-rose-500 h-full"
                  />
                )}
                {kpis.draftCount > 0 && (
                  <div
                    style={{ width: `${(kpis.draftCount / kpis.totalInvoices) * 100}%` }}
                    className="bg-indigo-400 h-full"
                  />
                )}
              </div>

              <div className="mt-5 space-y-2.5 text-sm">
                {[
                  { label: "Paid", count: kpis.paidCount, dot: "bg-emerald-500" },
                  { label: "Unpaid", count: kpis.unpaidCount, dot: "bg-amber-500" },
                  { label: "Overdue", count: kpis.overdueCount, dot: "bg-rose-500" },
                  { label: "Draft", count: kpis.draftCount, dot: "bg-indigo-400" },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-slate-600">
                      <span className={`w-2.5 h-2.5 rounded-full ${row.dot}`} />
                      {row.label}
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {row.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Collection Rate</span>
              <span className="font-bold text-indigo-600 text-sm tabular-nums">
                {kpis.paidPercentage.toFixed(1)}%
              </span>
            </div>
          </div>
        </div>
      )}

      <div className={dashboardStyles.mainGrid}>
        <div className={dashboardStyles.sidebarColumn}>
          <div className={dashboardStyles.quickStatsCard}>
            <h3 className={dashboardStyles.quickStatsTitle}>Quick Stats</h3>
            <div className='space-y-3'>
              <div className={dashboardStyles.quickStatsRow}>
                <span className={dashboardStyles.quickStatsLabel}>Paid Rate</span>
                <span className={dashboardStyles.quickStatsValue}>
                  {kpis.totalInvoices > 0 ? ((kpis.paidCount / kpis.totalInvoices) * 100).toFixed(1) : 0} %
                </span>
              </div>
              <div className={dashboardStyles.quickStatsRow}>
                <span className={dashboardStyles.quickStatsLabel}>Avg. Invoice</span>
                <span className={dashboardStyles.quickStatsValue}>
                  {currencyFmt(kpis.totalInvoices > 0 ? (kpis.totalPaid + kpis.totalUnpaid) / kpis.totalInvoices : 0, "USD")}
                </span>
              </div>
              <div className={dashboardStyles.quickStatsRow}>
                <span className={dashboardStyles.quickStatsLabel}>Collection Eff.</span>
                <span className={dashboardStyles.quickStatsValue}>{kpis.paidPercentage.toFixed(1)}%</span>
              </div>
            </div>
          </div>

          {/* quick actions */}
          <div className={dashboardStyles.cardContainer}>
            <div className="p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Quick Actions</h3>
              <div className={dashboardStyles.quickActionsContainer}>
                <button onClick={() => router.push("/app/create-invoice")} className={`${dashboardStyles.quickActionButton} ${dashboardStyles.quickActionBlue}`}>
                  <div className={`${dashboardStyles.quickActionIconContainer} ${dashboardStyles.quickActionIconBlue}`}>
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 5v14m-7-7h14" />
                    </svg>
                  </div>
                  <span className={dashboardStyles.quickActionText}>Create Invoice</span>
                </button>

                <button onClick={() => router.push("/app/invoices")} className={`${dashboardStyles.quickActionButton} ${dashboardStyles.quickActionGray}`}>
                  <div className={`${dashboardStyles.quickActionIconContainer} ${dashboardStyles.quickActionIconGray}`}>
                    <FileTextIcon className="w-4 h-4" />
                  </div>
                  <span className={dashboardStyles.quickActionText}>View All Invoices</span>
                </button>

                <button onClick={() => router.push("/app/business")} className={`${dashboardStyles.quickActionButton} ${dashboardStyles.quickActionGray}`}>
                  <div className={`${dashboardStyles.quickActionIconContainer} ${dashboardStyles.quickActionIconGray}`}>
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                  </div>
                  <span className={dashboardStyles.quickActionText}>Business Profile</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className={dashboardStyles.contentColumn}>
          <div className={dashboardStyles.cardContainerOverflow}>
            <div className={dashboardStyles.tableHeader}>
              <div className={dashboardStyles.tableHeaderContent}>
                <div>
                  <h3 className={dashboardStyles.tableTitle}>Recent Invoices</h3>
                  <p className={dashboardStyles.tableSubtitle}>Latest 5 invoices from your account</p>
                </div>
                <button onClick={() => router.push("/app/invoices")} className={dashboardStyles.tableActionButton}>
                  View all
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M5 12h14m-7-7l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>

            <div className={dashboardStyles.tableContainer}>
              <table className={dashboardStyles.table}>
                <thead>
                  <tr className={dashboardStyles.tableHead}>
                    <th className={dashboardStyles.tableHeaderCell}>Client & ID</th>
                    <th className={dashboardStyles.tableHeaderCell}>Amount</th>
                    <th className={dashboardStyles.tableHeaderCell}>Status</th>
                    <th className={dashboardStyles.tableHeaderCell}>Due Date</th>
                    <th className={dashboardStyles.tableHeaderCell}>Actions</th>
                  </tr>
                </thead>
                <tbody className={dashboardStyles.tableBody}>
                  {recent.map((inv) => {
                    const clientName = getClientName(inv);
                    const clientInitial = getClientInitial(inv);

                    return (
                      <tr key={inv.id} className={dashboardStyles.tableRow} onClick={() => openInvoice(inv)}>
                        <td className={dashboardStyles.tableCell}>
                          <div className='flex items-center gap-3'>
                            <div className={dashboardStyles.clientAvatar}>{clientInitial}</div>
                            <div>
                              <div className={dashboardStyles.clientInfo}>{clientName}</div>
                              <div className={dashboardStyles.clientSubInfo}>{inv.id}</div>
                            </div>
                          </div>
                        </td>
                        <td className={dashboardStyles.tableCell}>
                          <div className={dashboardStyles.amountCell}>{currencyFmt(inv.amount, inv.currency)}</div>
                        </td>
                        <td className={dashboardStyles.tableCell}>
                          <StatusBadge status={inv.status} size="default" showIcon={true} />
                        </td>
                        <td className={dashboardStyles.tableCell}>
                          <div className={dashboardStyles.dateCell}>{inv.dueDate ? formatDate(inv.dueDate) : "-"}</div>
                        </td>
                        <td className={dashboardStyles.tableCell}>
                          <div className='text-right'>
                            <button onClick={(e) => { e.stopPropagation(); openInvoice(inv); }} className={dashboardStyles.actionButton}>
                              <EyeIcon className='w-4 h-4 group-hover/btn:scale-110 transition-transform' />
                               View
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {/* if no invoices */}
                  {recent.length === 0 && !loading &&(
                    <tr>
                      <td colSpan={5} className={dashboardStyles.emptyState}>
                          <div className={dashboardStyles.emptyStateText}>
                         <FileTextIcon
                         className={dashboardStyles.emptyStateIcon}
                         />
                         <div className={dashboardStyles.emptyStateMessage}>
                          No invoice yet
                         </div>
                         <button onClick={()=> router.push("/app/create-invoice")}
                          className={dashboardStyles.emptyStateAction}>
                            Create your first Invoice
                         </button>
                          </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
