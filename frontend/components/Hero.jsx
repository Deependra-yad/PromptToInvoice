"use client";

import React, { useState } from 'react'
import { useRouter } from 'next/navigation';
import { heroStyles } from '@/assets/dummyStyles';
import { SignedIn, SignedOut, useAuth } from '@/context/AuthContext';

const DEMO_PRESETS = [
  {
    key: "consulting",
    label: "SaaS Consulting",
    prompt: `"10h consulting & website design for Acme Corp — $3,000"`,
    client: "Acme Corporation LLC",
    taxId: "EIN: 12-3456789",
    number: "#INV-1024",
    status: "Paid",
    items: [
      { description: "Website Design & Development", amount: "$2,500" },
      { description: "Consultation (2 hours)", amount: "$300" },
      { description: "Premium Hosting Setup", amount: "$200" },
    ],
    subtotal: "$3,000.00",
    taxLabel: "Tax (0%)",
    tax: "$0.00",
    total: "$3,000.00",
  },
  {
    key: "software",
    label: "Dev Sprint",
    prompt: `"40h Web Dev @ $75/h + 10h API Integration @ $90/h, 10% tax"`,
    client: "Anderson Digital Inc.",
    taxId: "EIN: 47-9081234",
    number: "#INV-1389",
    status: "Unpaid",
    items: [
      { description: "Website Development (40 hrs)", amount: "$3,000" },
      { description: "UI/UX Design (15 hrs)", amount: "$900" },
      { description: "API Integration (10 hrs)", amount: "$900" },
    ],
    subtotal: "$4,800.00",
    taxLabel: "Tax (10%)",
    tax: "$480.00",
    total: "$5,280.00",
  },
  {
    key: "design",
    label: "Brand Design",
    prompt: `"Brand identity & logo pack for GreenVibe EU — €1,450 + 5% VAT"`,
    client: "GreenVibe Organics GmbH",
    taxId: "VAT: DE298471022",
    number: "#INV-2041",
    status: "Paid",
    items: [
      { description: "Brand Identity & Styleguide", amount: "€950" },
      { description: "Logo Suite (Vector + PNG)", amount: "€350" },
      { description: "Packaging Mockups", amount: "€150" },
    ],
    subtotal: "€1,450.00",
    taxLabel: "VAT (5%)",
    tax: "€72.50",
    total: "€1,522.50",
  },
];

const Hero = () => {
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const [activePreset, setActivePreset] = useState(0);
  const demo = DEMO_PRESETS[activePreset];

  const handleSignedInPrimary = () => {
    router.push("/app/create-invoice");
  };

  const handleSignedOutPrimary = () => {
    router.push("/signup");
  };

  const handleDemoAction = () => {
    router.push(isSignedIn ? "/app/invoices" : "/signup");
  };

  return (
    <section className={heroStyles.section}>

      <div className={heroStyles.bgElement1}></div>
      <div className={heroStyles.bgElement2}></div>
      <div className={heroStyles.bgElement3}></div>

      <div className={heroStyles.gridPattern}></div>

      <div className={heroStyles.container}>
        <div className={heroStyles.grid}>

          {/* LEFT SIDE */}
          <div className={heroStyles.content}>
            <div className={heroStyles.contentInner}>

              <div className={heroStyles.badge}>
                <div className={heroStyles.badgeDot}></div>
                <span className={heroStyles.badgeText}>
                  AI-Powered Invoicing Platform
                </span>
              </div>

              <h1 className={heroStyles.heading}>
                <span className={heroStyles.headingLine1}>Professional</span>
                <br />
                <span className={heroStyles.headingLine2}>Invoices</span>
                <br />
                <span className={heroStyles.headingLine3}>in Seconds</span>
              </h1>

              <p className={heroStyles.description}>
                Transform conversations into professional invoices with AI{" "}
                <span className={heroStyles.descriptionHighlight}>
                  Paste any text
                </span>{" "}
                and watch AI extract items, calculate totals, and generate
                ready-to-send invoices instantly.
              </p>

              {/* CTA */}
              <div className={heroStyles.ctaContainer}>

                <SignedIn>
                  <button
                    type='button'
                    onClick={handleSignedInPrimary}
                    className={heroStyles.primaryButton}
                  >
                    <div className={heroStyles.primaryButtonOverlay}></div>
                    <span className={heroStyles.previewButtonText}>
                      Start Creating Free
                    </span>
                    <svg
                      className={heroStyles.primaryButtonIcon}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M5 12h14m-7-7l7 7-7 7" />
                    </svg>
                  </button>
                </SignedIn>

                <SignedOut>
                  <button
                    type='button'
                    onClick={handleSignedOutPrimary}
                    className={heroStyles.primaryButton}
                  >
                    <div className={heroStyles.primaryButtonOverlay}></div>
                    <span className={heroStyles.previewButtonText}>
                      Start Creating Free
                    </span>
                    <svg
                      className={heroStyles.primaryButtonIcon}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M5 12h14m-7-7l7 7-7 7" />
                    </svg>
                  </button>
                </SignedOut>

                <a href='#features' className={heroStyles.secondaryButton}>
                  <span>Explore Features</span>
                  <svg
                    className={heroStyles.secondaryButtonIcon}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                  </svg>
                </a>
              </div>

              {/* Features */}
              <div className={heroStyles.featuresGrid}>
                {[
                  { icon: "🤖", label: "AI-Powered", desc: "Smart text parsing" },
                  { icon: "⚡", label: "Lightning Fast", desc: "Generate in seconds" },
                  { icon: "🎨", label: "Professional", desc: "Branded templates" },
                ].map((feature, index) => (
                  <div key={index} className={heroStyles.featureItem}>
                    <div className={heroStyles.featureIcon}>{feature.icon}</div>
                    <div className={heroStyles.featureText}>
                      <div className={heroStyles.featureLabel}>
                        {feature.label}
                      </div>
                      <div className={heroStyles.featureDesc}>
                        {feature.desc}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

            </div>
          </div>

          {/* RIGHT SIDE */}
          <div className={heroStyles.demoColumn}>
            <div className={heroStyles.demoFloating1}></div>
            <div className={heroStyles.demoFloating2}></div>

            <div className={heroStyles.demoContainer}>
              <div className="flex flex-wrap items-center justify-center gap-2 mb-3">
                {DEMO_PRESETS.map((p, idx) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setActivePreset(idx)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 ${
                      activePreset === idx
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/25"
                        : "bg-white/80 text-slate-600 border border-slate-200 hover:border-indigo-300 hover:text-indigo-600"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className={heroStyles.demoCard}>
                <div className={heroStyles.cardHeader}>
                  <div className='space-y-1'>
                    <div className={heroStyles.cardLogoContainer}>
                      <div className={heroStyles.cardLogo}>AI</div>
                      <div>
                        <div className={heroStyles.cardClientName}>
                          {demo.client}
                        </div>
                        <div className={heroStyles.cardClientGst}>
                          {demo.taxId}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className={heroStyles.cardInvoiceInfo}>
                    <div className={heroStyles.cardInvoiceLabel}>Invoice</div>
                    <div className={heroStyles.cardInvoiceNumber}>
                      {demo.number}
                    </div>
                     <div className={heroStyles.cardStatus}>{demo.status}</div>
                  </div>
                </div>
                <div className={heroStyles.itemsContainer}>
                  {demo.items.map((item, index) => (
                       <div key={index} className={heroStyles.itemRow}>
                        <div className='flex items-center justify-between w-full gap-3'>
                           <div className='flex items-center gap-3 min-w-0'>
                             <div className={heroStyles.itemDot}></div>
                             <span className={heroStyles.itemDescription}>
                                 {item.description}
                             </span>
                           </div>
                           <span className={`${heroStyles.itemAmount} tabular-nums shrink-0`}>
                            {item.amount}
                           </span>
                        </div>
                     </div>
                  ))}
                </div>

                    <div className={heroStyles.calculationContainer}>
                  <div className={heroStyles.calculationRow}>
                    <span className={heroStyles.calculationLabel}>
                      Subtotal
                    </span>
                    <span className={`${heroStyles.calculationValue} tabular-nums`}>{demo.subtotal}</span>
                  </div>
                  <div className={heroStyles.calculationRow}>
                    <span className={heroStyles.calculationLabel}>
                      {demo.taxLabel}
                    </span>
                    <span className={`${heroStyles.calculationValue} tabular-nums`}>{demo.tax}</span>
                  </div>
                  <div className={heroStyles.totalRow}>
                    <span className={heroStyles.totalLabel}>Total Amount</span>
                    <span className={`${heroStyles.totalValue} tabular-nums`}>{demo.total}</span>
                  </div>
                </div>

                <div className={heroStyles.actionButtons}>
                  <button type="button" onClick={handleDemoAction} className={heroStyles.previewButton}>
                     <span className={heroStyles.previewButtonText}>
                         Try Live Preview
                     </span>
                  </button>
                  <button type="button" onClick={handleDemoAction} className={heroStyles.sendButton}>
                    <span className={heroStyles.sendButtonText}>
                       Generate with AI
                    </span>
                  </button>
                </div>
              </div>

              <div className={heroStyles.aiIndicator}>
                <div className={heroStyles.aiIndicatorContent}>
                    <div className={heroStyles.aiIndicatorDot}></div>
                    <span>AI parsed from:</span>
                    <span className={heroStyles.aiIndicatorText}>
                      {demo.prompt}
                    </span>
                </div>
              </div>
              <div className={heroStyles.cornerAccent1}></div>
              <div className={heroStyles.cornerAccent2}></div>
            </div>
            <div className={heroStyles.cardBackground}></div>
          </div>
          </div>

          <div className={heroStyles.scrollIndicator}>
           <div className={heroStyles.scrollContainer}>
            <span className={heroStyles.scrollText}>Scroll to explore</span>
            <div className={heroStyles.scrollBar}>
              <div className={heroStyles.scrollDot}></div>
            </div>
           </div>
          </div>
      </div>
    </section>
  );
};

export default Hero;
