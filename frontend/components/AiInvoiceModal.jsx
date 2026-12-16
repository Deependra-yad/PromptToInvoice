"use client";

import React, { useEffect, useState } from 'react'
import { aiInvoiceModalStyles } from '@/assets/dummyStyles';
import GeminiIcon from './GeminiIcon';
import AnimatedButton from '@/assets/GenerateBtn/Gbtn';

const EXAMPLE_PROMPTS = [
  {
    label: "Software Sprint",
    text: `Invoice for Anderson Digital Inc. (michael@andersondigital.com, 500 Broadway, New York, NY 10012). 40 hours Website Development at $75/hr, 15 hours UI/UX Design at $60/hr, 10 hours API Integration at $90/hr, 10% tax, due in 30 days. Payment due within 30 days.`,
  },
  {
    label: "Logo & Brand Pack",
    text: `A person wants a logo design for her organic brand "GreenVibe" (hello@greenvibe.co). Quoted for $450 for 3 logo concepts, brand color palette, and final delivery in PNG and vector format. Due in 14 days, 5% tax.`,
  },
  {
    label: "Strategy Consulting",
    text: `Invoice for Horizon Labs (finance@horizonlabs.eu), 8 hours Product Strategy Consulting at €150/hour and 1 Architecture Audit at €900, EUR currency, 5% discount, 8% tax, due in 15 days.`,
  },
];

const AiInvoiceModal = ({ open, onClose, onGenerate, initialText = "" }) => {
  const [text, setText] = useState(initialText || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setText(initialText || "");
    setError("");
    setLoading(false);
  }, [open, initialText]);

  if (!open) return null;

  async function handleGenerateClick() {
    setError("");
    const row = (text || "").trim();

    if (!row) {
      setError("Please paste invoice text to generate from AI");
      return;
    }

    try {
      setLoading(true);

      const maybePromise = onGenerate && onGenerate(row);

      if (maybePromise && typeof maybePromise.then === "function") {
        await maybePromise;
      }
    } catch (err) {
      console.error("onGenerate handler failed:", err);
      const msg =
        err &&
        (err.message ||
          (typeof err === "string" ? err : JSON.stringify(err)));

      setError(msg || "Failed to generate. Try again");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={aiInvoiceModalStyles.overlay}>
      <div
        className={aiInvoiceModalStyles.backdrop}
        onClick={() => onClose && onClose()}
      ></div>

      <div className={aiInvoiceModalStyles.modal}>
        <div className="flex items-start justify-between">
          <div>
            <h3 className={aiInvoiceModalStyles.title}>
              <GeminiIcon className="w-6 h-6 group-hover:scale-110 transition-transform flex-none" />
              Create Invoice with AI
            </h3>
            <p className={aiInvoiceModalStyles.description}>
              Paste any text that contains invoice details (client, items, qty,
              prices) and we will attempt to extract an invoice
            </p>
          </div>

          <button
            onClick={() => onClose && onClose()}
            className={aiInvoiceModalStyles.closeButton}
          >
            ✕
          </button>
        </div>

        <div className="mt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <label className={aiInvoiceModalStyles.label}>
              Paste invoice text
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-400">Try example:</span>
              {EXAMPLE_PROMPTS.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => {
                    setText(ex.text);
                    setError("");
                  }}
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200/70 transition-colors"
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !loading) {
                e.preventDefault();
                handleGenerateClick();
              }
            }}
            placeholder={`eg. A person wants a logo design for her organic brand "GreenVibe."
Quoted for $120 for 2 logo options and final delivery in PNG and vector format`}
            rows={8}
            className={aiInvoiceModalStyles.textarea}
          ></textarea>
          <p className="mt-1.5 text-[11px] text-slate-400">
            Tip: Include client, line items, rates, currency (USD/EUR/GBP), discount, tax %, due date, and payment terms. Press Ctrl+Enter to generate.
          </p>
        </div>

        {error && (
          <div className={aiInvoiceModalStyles.error} role="alert">
            {String(error)
              .split("\n")
              .map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            {(/quota|exhausted|resource_exhausted/i.test(String(error)) && (
              <div style={{ marginTop: 8, fontSize: 13, color: "#374151" }}>
                Tip: AI is temporarily unavailable (quota). Try again in a few
                minutes, or create the invoice manually.
              </div>
            )) || null}
          </div>
        )}

        <div className={aiInvoiceModalStyles.actions}>
          <AnimatedButton
            onClick={handleGenerateClick}
            isLoading={loading}
            disabled={loading}
            label="Generate"
          />
        </div>
      </div>
    </div>
  );
};

export default AiInvoiceModal;
