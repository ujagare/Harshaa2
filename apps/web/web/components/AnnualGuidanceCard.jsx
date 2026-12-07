import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";

import posterCover from "../../src/assets/image/AnnualGuidance/poster-cover.webp";
import phoenixEmblem from "../../src/assets/image/AnnualGuidance/phoenix-emblem.webp";
import iconTarot from "../../src/assets/image/AnnualGuidance/icon-tarot.webp";
import iconHoroscope from "../../src/assets/image/AnnualGuidance/icon-horoscope.webp";
import iconCall from "../../src/assets/image/AnnualGuidance/icon-call.webp";
import iconHealing from "../../src/assets/image/AnnualGuidance/icon-healing.webp";

const LUXURY_EASE = [0.32, 0.72, 0, 1];
const BROCHURE_PDF_PATH = "/annual-guidance-package.pdf";
const BROCHURE_FILENAME = "Annual-Guidance-Package-Brochure.pdf";

const INCLUSIONS = [
  {
    id: "tarot",
    title: "Annual Tarot Reading",
    desc: "A detailed annual Tarot reading with month-wise insights and predictions. A comprehensive PDF will be provided.",
    icon: iconTarot,
    tag: "12-Month Forecast",
  },
  {
    id: "horoscope",
    title: "Horoscope Analysis",
    desc: "A detailed analysis of your horoscope using Vedic and Nakshatra Astrology.",
    icon: iconHoroscope,
    tag: "Vedic & Nakshatra",
  },
  {
    id: "call",
    title: "Monthly Guidance Call",
    desc: "A 30 min call every month to discuss your Tarot PDF and gain further insights.",
    icon: iconCall,
    tag: "12 Private Calls",
  },
  {
    id: "healing",
    title: "Complimentary Healing Session",
    desc: "One complimentary 60 minute sound healing session, to be scheduled as per our mutual discussion.",
    icon: iconHealing,
    tag: "60-Min Sound Healing",
  },
];

function triggerPdfDownload(url = BROCHURE_PDF_PATH) {
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", BROCHURE_FILENAME);
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export const BrochureGateModal = ({ isOpen, onClose }) => {
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [status, setStatus] = useState("idle"); // idle | submitting | success
  const [errorMsg, setErrorMsg] = useState("");
  const [emailDelivered, setEmailDelivered] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (window.lenis) window.lenis.stop();

    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      if (window.lenis) window.lenis.start();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  const handleChange = (e) => {
    setErrorMsg("");
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanName = form.name.trim();
    const cleanEmail = form.email.trim();
    const cleanPhone = form.phone.trim();
    const digits = cleanPhone.replace(/\D/g, "");

    if (cleanName.length < 2) {
      setErrorMsg("Please enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }
    if (digits.length < 7 || digits.length > 15) {
      setErrorMsg("Please enter a valid phone / WhatsApp number.");
      return;
    }

    setStatus("submitting");

    let downloadUrl = BROCHURE_PDF_PATH;
    let delivered = false;

    try {
      const response = await fetch("/api/send-brochure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok && response.status >= 400 && response.status < 500) {
        throw new Error(data.error || "Please check your details and try again.");
      }
      if (data.downloadUrl) downloadUrl = data.downloadUrl;
      delivered = Boolean(data.emailDelivered);
    } catch (err) {
      if (
        err.message &&
        (err.message.includes("valid") ||
          err.message.includes("Name") ||
          err.message.includes("Too many"))
      ) {
        setStatus("idle");
        setErrorMsg(err.message);
        return;
      }
    }

    triggerPdfDownload(downloadUrl);
    setEmailDelivered(delivered);
    setStatus("success");
  };

  const handleResetAndClose = () => {
    onClose();
    window.setTimeout(() => {
      setStatus("idle");
      setErrorMsg("");
    }, 300);
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: LUXURY_EASE }}
          onClick={handleResetAndClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1F1A]/75 backdrop-blur-xl px-4 py-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="brochure-modal-title"
        >
          {/* Double-Bezel Modal Shell */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.45, ease: LUXURY_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg rounded-[1.5rem] sm:rounded-[2rem] bg-gradient-to-br from-[#DFC590]/45 via-[#C8A96A]/20 to-[#DFC590]/40 p-1 sm:p-1.5 ring-1 ring-[#DFC590]/45 shadow-[0_40px_100px_-15px_rgba(8,20,16,0.75)]"
          >
            <div className="relative overflow-hidden rounded-[calc(1.5rem-0.25rem)] sm:rounded-[calc(2rem-0.375rem)] bg-[#FAF6EE] px-5 py-5 sm:px-9 sm:py-9 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C8A96A] to-transparent" />

              {/* Close button */}
              <button
                type="button"
                onClick={handleResetAndClose}
                aria-label="Close brochure dialog"
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#294C40]/6 ring-1 ring-[#294C40]/15 text-[#294C40] transition-all duration-500 [transition-timing-function:cubic-bezier(0.32,0.72,0,1)] hover:bg-[#294C40] hover:text-[#FAF6EE] active:scale-95"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                >
                  <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>

              {status === "success" ? (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: LUXURY_EASE }}
                  className="text-center py-2"
                >
                  <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#294C40] ring-4 ring-[#C8A96A]/30 shadow-[0_14px_34px_-8px_rgba(41,76,64,0.45)]">
                    <svg
                      className="h-7 w-7 text-[#E5C98B]"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </div>

                  <span className="inline-block rounded-full bg-[#C8A96A]/15 ring-1 ring-[#C8A96A]/40 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7D6027] mb-3">
                    Brochure Unlocked
                  </span>

                  <h3
                    id="brochure-modal-title"
                    className="text-2xl sm:text-3xl font-bold text-[#1E3930] mb-2"
                    style={{ fontFamily: "Cinzel, serif" }}
                  >
                    Your PDF Is Downloading
                  </h3>

                  <p className="mx-auto max-w-md text-base sm:text-lg text-[#4D4032] mb-6 leading-relaxed">
                    {emailDelivered
                      ? `We have started your download and also sent a copy to ${form.email.trim()}.`
                      : "Your Annual Guidance Package brochure download has started automatically."}
                  </p>

                  <div className="flex flex-col gap-3">
                    <a
                      href={BROCHURE_PDF_PATH}
                      download={BROCHURE_FILENAME}
                      className="group flex items-center justify-between rounded-full bg-[#294C40] pl-6 pr-2 py-2 text-sm font-bold uppercase tracking-[0.14em] text-[#FAF6EE] shadow-[0_16px_36px_-10px_rgba(41,76,64,0.5)] transition-all duration-500 [transition-timing-function:cubic-bezier(0.32,0.72,0,1)] hover:bg-[#1F3B31] active:scale-[0.98]"
                      style={{ fontFamily: "Cinzel, serif" }}
                    >
                      <span>Download PDF Again</span>
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#C8A96A] text-[#1E3930] transition-transform duration-500 [transition-timing-function:cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:scale-105">
                        <svg
                          className="h-4 w-4"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14"
                          />
                        </svg>
                      </span>
                    </a>

                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <a
                        href={BROCHURE_PDF_PATH}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center rounded-full ring-1 ring-[#294C40]/25 bg-white/70 px-4 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-[#1E3930] transition-all duration-500 [transition-timing-function:cubic-bezier(0.32,0.72,0,1)] hover:bg-[#294C40]/5"
                        style={{ fontFamily: "Cinzel, serif" }}
                      >
                        Open PDF
                      </a>
                      <a
                        href="https://wa.me/918698304955?text=Hi%20Harshaa%2C%20I%20just%20downloaded%20the%20Annual%20Guidance%20Package%20brochure%20and%20would%20love%20to%20know%20more."
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center rounded-full bg-[#C8A96A]/25 ring-1 ring-[#C8A96A]/55 px-4 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-[#1E3930] transition-all duration-500 [transition-timing-function:cubic-bezier(0.32,0.72,0,1)] hover:bg-[#C8A96A]/40"
                        style={{ fontFamily: "Cinzel, serif" }}
                      >
                        WhatsApp Us
                      </a>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <div>
                  <div className="mb-4 sm:mb-6 pr-8">
                    <span className="inline-flex items-center gap-2 rounded-full bg-[#C8A96A]/15 ring-1 ring-[#C8A96A]/40 px-2.5 py-0.5 sm:px-3 sm:py-1 text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.18em] sm:tracking-[0.22em] text-[#7D6027] mb-2 sm:mb-3">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#B38E46]" />
                      Official 2-Page Brochure
                    </span>
                    <h3
                      id="brochure-modal-title"
                      className="text-xl sm:text-[1.75rem] font-bold leading-snug text-[#1E3930]"
                      style={{ fontFamily: "Cinzel, serif" }}
                    >
                      Receive the Complete PDF
                    </h3>
                    <p className="mt-1 sm:mt-1.5 max-w-none text-[15px] sm:text-lg text-[#564838] leading-snug">
                      Share your details below — your brochure will unlock &amp;
                      deliver immediately upon submission.
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4" noValidate>
                    {/* Name field */}
                    <div>
                      <label
                        htmlFor="brochure-name"
                        className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.18em] text-[#294C40]"
                        style={{ fontFamily: "Cinzel, serif" }}
                      >
                        Full Name *
                      </label>
                      <div className="rounded-2xl bg-[#294C40]/[0.04] p-1 ring-1 ring-[#294C40]/12 focus-within:ring-[#C8A96A]">
                        <input
                          id="brochure-name"
                          name="name"
                          type="text"
                          required
                          autoComplete="name"
                          value={form.name}
                          onChange={handleChange}
                          placeholder="Enter your full name"
                          className="w-full rounded-[calc(1rem-0.25rem)] bg-white px-4 py-2.5 text-base text-[#1E3930] placeholder:text-[#8A7D6D] focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Email field */}
                    <div>
                      <label
                        htmlFor="brochure-email"
                        className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.18em] text-[#294C40]"
                        style={{ fontFamily: "Cinzel, serif" }}
                      >
                        Email Address *
                      </label>
                      <div className="rounded-2xl bg-[#294C40]/[0.04] p-1 ring-1 ring-[#294C40]/12 focus-within:ring-[#C8A96A]">
                        <input
                          id="brochure-email"
                          name="email"
                          type="email"
                          required
                          autoComplete="email"
                          value={form.email}
                          onChange={handleChange}
                          placeholder="you@example.com"
                          className="w-full rounded-[calc(1rem-0.25rem)] bg-white px-4 py-2.5 text-base text-[#1E3930] placeholder:text-[#8A7D6D] focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Phone field */}
                    <div>
                      <label
                        htmlFor="brochure-phone"
                        className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.18em] text-[#294C40]"
                        style={{ fontFamily: "Cinzel, serif" }}
                      >
                        Phone / WhatsApp Number *
                      </label>
                      <div className="rounded-2xl bg-[#294C40]/[0.04] p-1 ring-1 ring-[#294C40]/12 focus-within:ring-[#C8A96A]">
                        <input
                          id="brochure-phone"
                          name="phone"
                          type="tel"
                          required
                          autoComplete="tel"
                          value={form.phone}
                          onChange={handleChange}
                          placeholder="+91 98765 43210"
                          className="w-full rounded-[calc(1rem-0.25rem)] bg-white px-4 py-2.5 text-base text-[#1E3930] placeholder:text-[#8A7D6D] focus:outline-none"
                        />
                      </div>
                    </div>

                    {errorMsg && (
                      <p
                        role="alert"
                        className="max-w-none rounded-xl bg-red-950/5 ring-1 ring-red-800/25 px-3.5 py-2 text-sm font-semibold text-red-800"
                      >
                        {errorMsg}
                      </p>
                    )}

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={status === "submitting"}
                        className="group flex w-full items-center justify-between rounded-full bg-[#294C40] pl-6 pr-2 py-2 text-xs sm:text-sm font-bold uppercase tracking-[0.15em] text-[#FAF6EE] shadow-[0_18px_38px_-10px_rgba(41,76,64,0.55)] transition-all duration-500 [transition-timing-function:cubic-bezier(0.32,0.72,0,1)] hover:bg-[#1E3930] active:scale-[0.98] disabled:opacity-60"
                      >
                        <span>
                          {status === "submitting"
                            ? "Sending & Preparing PDF..."
                            : "Submit & Get Brochure PDF"}
                        </span>
                        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-[#C8A96A] text-[#1E3930] transition-transform duration-500 [transition-timing-function:cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-1 group-hover:-translate-y-[1px] group-hover:scale-105">
                          <svg
                            className="h-4 w-4"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.6"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14"
                            />
                          </svg>
                        </span>
                      </button>
                    </div>

                    <p className="max-w-none text-center text-xs text-[#786A58] pt-1">
                      Instant PDF download + email copy &bull; Private &amp;
                      confidential
                    </p>
                  </form>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};

const AnnualGuidanceCard = () => {
  const [isBrochureModalOpen, setIsBrochureModalOpen] = useState(false);

  const whatsAppBookingLink =
    "https://wa.me/918698304955?text=Hi%20Harshaa%2C%20I%20would%20like%20to%20enquire%20about%20the%20Annual%20Guidance%20Package%20(INR%2051%2C000%20%7C%20USD%20510).";

  return (
    <>
      <motion.div
        id="annual-guidance-package"
        initial={{ opacity: 0, y: 36 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.85, ease: LUXURY_EASE }}
        className="scroll-mt-28 mx-auto max-w-7xl"
      >
        {/* Outer Double-Bezel Architectural Shell */}
        <div className="rounded-[1.5rem] sm:rounded-[2.75rem] bg-gradient-to-br from-[#D5BC8A]/45 via-[#294C40]/12 to-[#C8A96A]/40 p-1 sm:p-2.5 ring-1 ring-[#C8A96A]/45 shadow-[0_24px_64px_-20px_rgba(25,48,40,0.24)] sm:shadow-[0_36px_96px_-24px_rgba(25,48,40,0.26)]">
          {/* Inner Core Sanctuary */}
          <div className="relative overflow-hidden rounded-[calc(1.5rem-0.25rem)] sm:rounded-[calc(2.75rem-0.625rem)] bg-gradient-to-b from-[#FBF7EE] via-[#F8F1E3] to-[#F5ECDA] shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]">
            {/* Subtle Ambient Radial Glows */}
            <div
              className="pointer-events-none absolute inset-0"
              aria-hidden="true"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 12% 18%, rgba(200,169,106,0.16) 0%, transparent 45%), radial-gradient(circle at 88% 72%, rgba(41,76,64,0.08) 0%, transparent 48%)",
              }}
            />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C8A96A] to-transparent" />

            {/* Main Content Body */}
            <div className="relative px-3.5 py-5 sm:px-8 sm:py-12 lg:px-14 lg:py-16">
              {/* Top Eyebrow Ornament */}
              <div className="mb-4 sm:mb-12 flex flex-col items-center text-center">
                <div className="inline-flex items-center gap-1.5 sm:gap-2.5 rounded-full bg-[#294C40]/[0.06] ring-1 ring-[#C8A96A]/50 px-3 py-1 sm:px-4 sm:py-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]">
                  <span className="h-1 w-1 sm:h-1.5 sm:w-1.5 flex-shrink-0 rounded-full bg-[#B48F47]" />
                  <span
                    className="text-[8.5px] sm:text-[11px] font-bold uppercase tracking-[0.13em] sm:tracking-[0.24em] text-[#294C40]"
                    style={{ fontFamily: "Cinzel, serif" }}
                  >
                    Touch And Move LLP &bull; Heal &bull; Align &bull; Transform
                  </span>
                  <span className="h-1 w-1 sm:h-1.5 sm:w-1.5 flex-shrink-0 rounded-full bg-[#B48F47]" />
                </div>
              </div>

              {/* TIER 1: Equal-Height Showcase Split (Poster Left + 4 Inclusions Right) */}
              <div className="grid grid-cols-1 gap-5 sm:gap-8 lg:grid-cols-12 lg:gap-10 items-stretch">
                {/* LEFT (col-span-5): Museum-Framed Celestial Lotus Poster stretched flush */}
                <motion.div
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.8, delay: 0.1, ease: LUXURY_EASE }}
                  className="lg:col-span-5 flex"
                >
                  <div className="group flex w-full flex-col rounded-[1.35rem] sm:rounded-[2rem] bg-gradient-to-b from-[#D5BC8A]/55 via-[#C8A96A]/25 to-[#294C40]/30 p-1 sm:p-1.5 ring-1 ring-[#C8A96A]/50 shadow-[0_20px_50px_-18px_rgba(30,57,48,0.28)] sm:shadow-[0_28px_70px_-18px_rgba(30,57,48,0.32)]">
                    <div className="flex flex-1 flex-col overflow-hidden rounded-[calc(1.35rem-0.25rem)] sm:rounded-[calc(2rem-0.375rem)] bg-[#EFE3CA]">
                      {/* Full-width uncropped poster artwork */}
                      <div className="relative w-full overflow-hidden bg-[#EFE3CA]">
                        <img
                          src={posterCover}
                          alt="Annual Guidance Package — Tarot, Astrology & Healing Yearly Roadmap Poster"
                          loading="lazy"
                          width="1250"
                          height="1520"
                          className="block w-full h-auto"
                        />
                        <div
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-14 sm:h-20"
                          style={{
                            background:
                              "linear-gradient(to top, #EFE3CA 8%, rgba(239,227,202,0) 100%)",
                          }}
                        />
                      </div>

                      {/* Authentic Phoenix Seal + Intention Footer */}
                      <div className="relative flex flex-1 flex-col bg-[#EFE3CA] px-4 pb-4 pt-0.5 sm:px-5 sm:pb-7 sm:pt-1 text-center">
                        <div className="mx-auto -mt-7 mb-2 h-14 w-14 sm:-mt-9 sm:mb-3 sm:h-20 sm:w-20 rounded-full p-0.5 sm:p-1 bg-gradient-to-b from-[#E5C98B] to-[#9E7B36] shadow-[0_10px_24px_-6px_rgba(0,0,0,0.38)]">
                          <img
                            src={phoenixEmblem}
                            alt="Golden Phoenix Emblem"
                            loading="lazy"
                            width="160"
                            height="160"
                            className="h-full w-full rounded-full object-contain"
                          />
                        </div>

                        <div className="my-auto flex flex-col items-center">
                          <p className="max-w-none text-base sm:text-xl italic text-[#2B241B] mb-0.5 sm:mb-1 leading-snug">
                            Your year, held with intention
                          </p>
                          <p
                            className="max-w-none text-[9px] sm:text-[11px] font-bold uppercase tracking-[0.18em] sm:tracking-[0.22em] text-[#856426]"
                            style={{ fontFamily: "Cinzel, serif" }}
                          >
                            Your Year &bull; Your Path &bull; Your Light
                          </p>

                          <div className="mx-auto my-2 sm:my-3 flex w-full max-w-[180px] sm:max-w-[240px] items-center justify-center gap-2">
                            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#B59452]" />
                            <span className="h-1 w-1 sm:h-1.5 sm:w-1.5 rotate-45 bg-[#B59452]" />
                            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#B59452]" />
                          </div>

                          <p
                            className="max-w-none text-[9.5px] sm:text-xs font-bold uppercase tracking-[0.13em] sm:tracking-[0.16em] text-[#1E3930]"
                            style={{ fontFamily: "Cinzel, serif" }}
                          >
                            With Sarvesh Mopkar &amp; Harshaa Gurnani
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* RIGHT (col-span-7): Editorial Header + 4 Watercolor Medallion Cards */}
                <div className="lg:col-span-7 flex flex-col justify-between">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{
                      duration: 0.75,
                      delay: 0.15,
                      ease: LUXURY_EASE,
                    }}
                    className="mb-4 sm:mb-7"
                  >
                    <div className="mb-2.5 sm:mb-3.5 flex flex-wrap items-center gap-1.5 sm:gap-2">
                      {["Tarot", "Astrology", "Healing"].map((pillar) => (
                        <span
                          key={pillar}
                          className="rounded-full bg-[#294C40] px-2.5 py-0.5 sm:px-3.5 sm:py-1 text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.16em] sm:tracking-[0.22em] text-[#EAD4A4]"
                          style={{ fontFamily: "Cinzel, serif" }}
                        >
                          {pillar}
                        </span>
                      ))}
                    </div>

                    <h2
                      className="text-[1.6rem] sm:text-4xl lg:text-[2.6rem] xl:text-[3.15rem] font-extrabold leading-[1.12] sm:leading-[1.08] text-[#1E3930] mb-2 sm:mb-3"
                      style={{ fontFamily: "Cinzel, serif" }}
                    >
                      Annual Guidance Package
                    </h2>

                    <p className="max-w-none text-[15px] sm:text-2xl italic text-[#4D3F30] leading-snug sm:leading-relaxed">
                      “A complete yearly roadmap for your life, energy and
                      evolution — gain clarity, embrace your path and flow with
                      the cosmic rhythm.”
                    </p>
                  </motion.div>

                  {/* Section Divider: What's Included */}
                  <div className="mb-3 sm:mb-5 flex items-center gap-3 sm:gap-4">
                    <span
                      className="text-[11px] sm:text-sm font-bold uppercase tracking-[0.18em] sm:tracking-[0.24em] text-[#7D6027]"
                      style={{ fontFamily: "Cinzel, serif" }}
                    >
                      What&rsquo;s Included
                    </span>
                    <span className="h-px flex-1 bg-gradient-to-r from-[#C8A96A]/60 to-transparent" />
                  </div>

                  {/* 4 Bespoke Double-Bezel Inclusion Cards (Compact horizontal rows on mobile, 2x2 vertical cards on sm+) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-4 flex-1">
                    {INCLUSIONS.map((item, idx) => (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{
                          duration: 0.65,
                          delay: 0.18 + idx * 0.07,
                          ease: LUXURY_EASE,
                        }}
                        className="group flex rounded-[1.15rem] sm:rounded-[1.5rem] bg-[#294C40]/[0.04] p-0.5 sm:p-1 ring-1 ring-[#C8A96A]/35 transition-all duration-500 [transition-timing-function:cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1 hover:ring-[#C8A96A]/75 hover:shadow-[0_20px_44px_-16px_rgba(41,76,64,0.2)]"
                      >
                        <div className="flex w-full flex-row items-start gap-3 rounded-[calc(1.15rem-0.125rem)] sm:rounded-[calc(1.5rem-0.25rem)] bg-[#FFFDF9] p-3 sm:flex-col sm:items-stretch sm:gap-0 sm:p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
                          <div className="sm:mb-3.5 sm:flex sm:w-full sm:items-center sm:justify-between sm:gap-3">
                            <div className="h-11 w-11 sm:h-14 sm:w-14 flex-shrink-0 rounded-full p-0.5 ring-1 ring-[#C8A96A]/45 bg-[#FAF3E4] shadow-sm transition-transform duration-500 [transition-timing-function:cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105">
                              <img
                                src={item.icon}
                                alt={item.title}
                                loading="lazy"
                                width="112"
                                height="112"
                                className="h-full w-full rounded-full object-contain"
                              />
                            </div>
                            <span className="hidden sm:inline-block rounded-full bg-[#F5ECDA] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#7D6027]">
                              {item.tag}
                            </span>
                          </div>

                          <div className="min-w-0 flex-1">
                            <span className="mb-1 inline-block sm:hidden rounded-full bg-[#F5ECDA] px-2 py-0.5 text-[8.5px] font-semibold uppercase tracking-[0.12em] text-[#7D6027]">
                              {item.tag}
                            </span>
                            <h3
                              className="text-[14.5px] sm:text-[1.15rem] font-bold text-[#1E3930] mb-0.5 sm:mb-1.5 leading-snug"
                              style={{ fontFamily: "Cinzel, serif" }}
                            >
                              {item.title}
                            </h3>
                            <p className="max-w-none text-[13.5px] sm:text-base text-[#524536] leading-[1.38] sm:leading-relaxed">
                              {item.desc}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>

              {/* TIER 2: Matched Equal-Height Bento Row (Left Emerald Brochure Vault + Right Gilded Contribution) */}
              <div className="mt-4 sm:mt-7 lg:mt-10 grid grid-cols-1 gap-3.5 sm:gap-6 lg:grid-cols-12 lg:gap-10 items-stretch">
                {/* BOTTOM-LEFT (col-span-5): Deep Emerald & Gold Foil Brochure Vault Card */}
                <motion.div
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.75, delay: 0.25, ease: LUXURY_EASE }}
                  className="lg:col-span-5 flex"
                >
                  <div className="group relative flex w-full rounded-[1.35rem] sm:rounded-[1.85rem] bg-gradient-to-br from-[#DFC590]/55 via-[#294C40]/35 to-[#C8A96A]/45 p-1 sm:p-1.5 ring-1 ring-[#C8A96A]/50 shadow-[0_20px_48px_-18px_rgba(24,46,38,0.34)] sm:shadow-[0_24px_56px_-18px_rgba(24,46,38,0.36)]">
                    <div className="relative flex w-full flex-col justify-between overflow-hidden rounded-[calc(1.35rem-0.25rem)] sm:rounded-[calc(1.85rem-0.375rem)] bg-gradient-to-br from-[#1C362D] via-[#234338] to-[#152922] px-4 py-4 sm:px-7 sm:py-7 text-[#FAF6EE] shadow-[inset_0_1px_1px_rgba(255,255,255,0.16)]">
                      {/* Decorative Sacred Celestial Astrolabe Watermark */}
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 200 200"
                        className="pointer-events-none absolute -right-14 -top-14 h-40 w-40 sm:h-52 sm:w-52 text-[#DFC590]/[0.11] transition-transform duration-1000 [transition-timing-function:cubic-bezier(0.32,0.72,0,1)] group-hover:rotate-12"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1"
                      >
                        <circle cx="100" cy="100" r="88" strokeDasharray="3 5" />
                        <circle cx="100" cy="100" r="68" />
                        <circle cx="100" cy="100" r="44" strokeDasharray="2 4" />
                        <path d="M100 6v188M6 100h188M34 34l132 132M166 34L34 166" />
                      </svg>

                      <div className="relative">
                        <div className="mb-2 sm:mb-3.5 inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-[#C8A96A]/15 ring-1 ring-[#DFC590]/35 px-2.5 py-0.5 sm:px-3 sm:py-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#E5C98B]" />
                          <span
                            className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.16em] sm:tracking-[0.2em] text-[#EAD4A4]"
                            style={{ fontFamily: "Cinzel, serif" }}
                          >
                            Official 2-Page Brochure
                          </span>
                        </div>

                        <h3
                          className="text-base sm:text-2xl font-bold text-[#FAF6EE] mb-1 sm:mb-2 leading-snug"
                          style={{ fontFamily: "Cinzel, serif" }}
                        >
                          Your Complete 12-Month Sacred Blueprint
                        </h3>

                        <p className="max-w-none text-[13.5px] sm:text-[1.08rem] text-[#E6DEC8]/90 leading-snug sm:leading-relaxed mb-3 sm:mb-5">
                          Receive the official printable brochure covering your
                          month-wise Tarot PDF, Vedic &amp; Nakshatra analysis,
                          monthly calls, and complimentary sound healing.
                        </p>
                      </div>

                      <div className="relative pt-2.5 sm:pt-4 border-t border-[#C8A96A]/25 flex items-center justify-between gap-2.5 sm:gap-3">
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                          <span className="rounded-full bg-white/[0.07] ring-1 ring-white/15 px-2.5 py-0.5 sm:px-3 sm:py-1 text-[9px] sm:text-[10px] uppercase tracking-[0.14em] sm:tracking-[0.16em] text-[#EAD4A4] font-semibold">
                            Instant PDF
                          </span>
                          <span className="rounded-full bg-white/[0.07] ring-1 ring-white/15 px-2.5 py-0.5 sm:px-3 sm:py-1 text-[9px] sm:text-[10px] uppercase tracking-[0.14em] sm:tracking-[0.16em] text-[#EAD4A4] font-semibold">
                            12 Months
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => setIsBrochureModalOpen(true)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-bold uppercase tracking-[0.14em] sm:tracking-[0.16em] text-[#E5C98B] hover:text-white transition-colors whitespace-nowrap"
                          style={{ fontFamily: "Cinzel, serif" }}
                        >
                          <span>Get PDF</span>
                          <svg
                            className="h-3.5 w-3.5 transition-transform duration-500 [transition-timing-function:cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-1"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M5 12h14m-5-5l5 5-5 5"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* BOTTOM-RIGHT (col-span-7): Gilded Champagne Contribution & Dual Action Island */}
                <motion.div
                  initial={{ opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.75, delay: 0.32, ease: LUXURY_EASE }}
                  className="lg:col-span-7 flex"
                >
                  <div className="flex w-full rounded-[1.35rem] sm:rounded-[1.85rem] bg-gradient-to-r from-[#C8A96A]/45 via-[#DFC590]/30 to-[#C8A96A]/45 p-1 sm:p-1.5 ring-1 ring-[#C8A96A]/55 shadow-[0_18px_44px_-18px_rgba(41,76,64,0.2)] sm:shadow-[0_22px_50px_-18px_rgba(41,76,64,0.22)]">
                    <div className="flex w-full flex-col justify-between rounded-[calc(1.35rem-0.25rem)] sm:rounded-[calc(1.85rem-0.375rem)] bg-gradient-to-br from-[#F3E8D0] via-[#F9F2E2] to-[#EFE1C3] px-4 py-4 sm:px-8 sm:py-7 shadow-[inset_0_1px_1px_rgba(255,255,255,0.88)]">
                      <div className="pb-3.5 mb-3.5 sm:pb-5 sm:mb-5 border-b border-[#C8A96A]/40">
                        <p
                          className="max-w-none text-[9.5px] sm:text-[11px] font-bold uppercase tracking-[0.2em] sm:tracking-[0.24em] text-[#856426] mb-1 sm:mb-2"
                          style={{ fontFamily: "Cinzel, serif" }}
                        >
                          Your Contribution
                        </p>

                        <div
                          className="flex flex-wrap items-center gap-x-3 sm:gap-x-5 gap-y-2 text-xl sm:text-3xl xl:text-[2.25rem] font-extrabold text-[#1E3930] mb-1.5 sm:mb-2"
                          style={{ fontFamily: "Cinzel, serif" }}
                        >
                          <span className="inline-flex items-center gap-2 whitespace-nowrap">
                            <span
                              aria-hidden="true"
                              className="inline-flex h-7 w-7 sm:h-9 sm:w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#294C40]/10 ring-1 ring-[#B39150]/55 text-[#1E3930]"
                            >
                              <svg
                                className="h-3.5 w-3.5 sm:h-[18px] sm:w-[18px]"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d="M6 3h12M6 8h12M6 13l8.5 8M6 13h3a4 4 0 0 0 0-8" />
                              </svg>
                            </span>
                            <span>51,000</span>
                            <span className="text-[11px] sm:text-sm font-bold tracking-[0.14em] text-[#856426]">
                              INR
                            </span>
                          </span>

                          <span
                            className="hidden sm:inline-block h-7 w-px bg-[#B39150]/65"
                            aria-hidden="true"
                          />
                          <span className="sm:hidden text-[#B39150] font-light">
                            &bull;
                          </span>

                          <span className="inline-flex items-center gap-2 whitespace-nowrap">
                            <span
                              aria-hidden="true"
                              className="inline-flex h-7 w-7 sm:h-9 sm:w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#294C40]/10 ring-1 ring-[#B39150]/55 text-[#1E3930]"
                            >
                              <svg
                                className="h-3.5 w-3.5 sm:h-[18px] sm:w-[18px]"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <line x1="12" y1="2" x2="12" y2="22" />
                                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                              </svg>
                            </span>
                            <span>510</span>
                            <span className="text-[11px] sm:text-sm font-bold tracking-[0.14em] text-[#856426]">
                              USD
                            </span>
                          </span>
                        </div>

                        <p className="max-w-none text-[14px] sm:text-lg italic text-[#4D3F30] leading-snug">
                          “Invest in your well-being, and let the universe guide
                          you.”
                        </p>
                      </div>

                      {/* Dual Crisp Single-Line Pill CTAs (44px+ mobile touch targets) */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3.5">
                        <button
                          type="button"
                          onClick={() => setIsBrochureModalOpen(true)}
                          className="group flex min-h-[44px] items-center justify-between rounded-full bg-[#294C40] pl-4 pr-1.5 py-1.5 sm:pl-5 sm:pr-2 sm:py-2 text-[11px] sm:text-xs font-bold uppercase tracking-[0.13em] sm:tracking-[0.14em] text-[#FAF6EE] shadow-[0_14px_32px_-10px_rgba(41,76,64,0.5)] transition-all duration-500 [transition-timing-function:cubic-bezier(0.32,0.72,0,1)] hover:bg-[#1E3930] active:scale-[0.98]"
                        >
                          <span className="whitespace-nowrap">
                            Download Brochure
                          </span>
                          <span className="flex h-8 w-8 sm:h-9 sm:w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#C8A96A] text-[#1E3930] transition-transform duration-500 [transition-timing-function:cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-1 group-hover:-translate-y-[1px] group-hover:scale-105">
                            <svg
                              className="h-3.5 w-3.5 sm:h-4 sm:w-4"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.6"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14"
                              />
                            </svg>
                          </span>
                        </button>

                        <a
                          href={whatsAppBookingLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group flex min-h-[44px] items-center justify-between rounded-full bg-white/95 ring-1 ring-[#294C40]/25 pl-4 pr-1.5 py-1.5 sm:pl-5 sm:pr-2 sm:py-2 text-[11px] sm:text-xs font-bold uppercase tracking-[0.13em] sm:tracking-[0.14em] text-[#1E3930] shadow-sm transition-all duration-500 [transition-timing-function:cubic-bezier(0.32,0.72,0,1)] hover:bg-white hover:ring-[#294C40]/55 active:scale-[0.98]"
                          style={{ fontFamily: "Cinzel, serif" }}
                        >
                          <span className="whitespace-nowrap">
                            Book via WhatsApp
                          </span>
                          <span className="flex h-8 w-8 sm:h-9 sm:w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#294C40]/10 text-[#1E3930] transition-transform duration-500 [transition-timing-function:cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-1 group-hover:-translate-y-[1px] group-hover:bg-[#294C40] group-hover:text-[#FAF6EE]">
                            <svg
                              className="h-3.5 w-3.5 sm:h-4 sm:w-4"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.5"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M7 17L17 7M9 7h8v8"
                              />
                            </svg>
                          </span>
                        </a>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>

            {/* Deep Forest Emerald Dual Guides Footer Bar */}
            <div className="relative bg-[#26463B] border-t border-[#C8A96A]/40 px-4 py-5 sm:px-10 sm:py-8 lg:px-14">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#DFC590]/60 to-transparent" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-0 divide-y divide-[#C8A96A]/20 md:divide-y-0 md:divide-x md:divide-[#C8A96A]/25">
                {/* Guide 1: Sarvesh Mopkar */}
                <div className="md:pr-10">
                  <h3
                    className="text-base sm:text-2xl font-bold text-[#FAF6EE] mb-0.5"
                    style={{ fontFamily: "Cinzel, serif" }}
                  >
                    Sarvesh Mopkar
                  </h3>
                  <p className="max-w-none text-[13.5px] sm:text-base italic text-[#DFC590] mb-2 sm:mb-4">
                    Coach &nbsp;|&nbsp; Healer &nbsp;|&nbsp; Mentor
                  </p>
                  <div className="space-y-1 sm:space-y-1.5 text-[13.5px] sm:text-base text-[#FAF6EE]/90">
                    <div className="flex items-center gap-2.5 sm:gap-3">
                      <span
                        className="w-12 sm:w-14 text-[9.5px] sm:text-[10px] font-bold uppercase tracking-[0.18em] sm:tracking-[0.2em] text-[#C8A96A]"
                        style={{ fontFamily: "Cinzel, serif" }}
                      >
                        Call
                      </span>
                      <a
                        href="tel:+919822243867"
                        className="hover:text-[#E5C98B] transition-colors"
                      >
                        +91 98222 43867
                      </a>
                    </div>
                    <div className="flex items-center gap-2.5 sm:gap-3">
                      <span
                        className="w-12 sm:w-14 text-[9.5px] sm:text-[10px] font-bold uppercase tracking-[0.18em] sm:tracking-[0.2em] text-[#C8A96A]"
                        style={{ fontFamily: "Cinzel, serif" }}
                      >
                        Email
                      </span>
                      <a
                        href="mailto:coach@sarveshmopkar.co"
                        className="hover:text-[#E5C98B] transition-colors break-all"
                      >
                        coach@sarveshmopkar.co
                      </a>
                    </div>
                  </div>
                </div>

                {/* Guide 2: Harshaa Gurnani */}
                <div className="pt-4 md:pt-0 md:pl-10">
                  <h3
                    className="text-base sm:text-2xl font-bold text-[#FAF6EE] mb-0.5"
                    style={{ fontFamily: "Cinzel, serif" }}
                  >
                    Harshaa Gurnani
                  </h3>
                  <p className="max-w-none text-[13.5px] sm:text-base italic text-[#DFC590] mb-2 sm:mb-4">
                    Tarot &amp; Vastu Consultant
                  </p>
                  <div className="space-y-1 sm:space-y-1.5 text-[13.5px] sm:text-base text-[#FAF6EE]/90">
                    <div className="flex items-center gap-2.5 sm:gap-3">
                      <span
                        className="w-12 sm:w-14 text-[9.5px] sm:text-[10px] font-bold uppercase tracking-[0.18em] sm:tracking-[0.2em] text-[#C8A96A]"
                        style={{ fontFamily: "Cinzel, serif" }}
                      >
                        Call
                      </span>
                      <a
                        href="tel:+918698304955"
                        className="hover:text-[#E5C98B] transition-colors"
                      >
                        +91 86983 04955
                      </a>
                    </div>
                    <div className="flex items-center gap-2.5 sm:gap-3">
                      <span
                        className="w-12 sm:w-14 text-[9.5px] sm:text-[10px] font-bold uppercase tracking-[0.18em] sm:tracking-[0.2em] text-[#C8A96A]"
                        style={{ fontFamily: "Cinzel, serif" }}
                      >
                        Web
                      </span>
                      <a
                        href="https://www.harshaagurnani.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-[#E5C98B] transition-colors"
                      >
                        www.harshaagurnani.com
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      <BrochureGateModal
        isOpen={isBrochureModalOpen}
        onClose={() => setIsBrochureModalOpen(false)}
      />
    </>
  );
};

export default AnnualGuidanceCard;
