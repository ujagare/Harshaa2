const fs = require("fs");
const path = require("path");
const { Resend } = require("resend");

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

function sanitizeSubject(str) {
  return String(str)
    .replace(/[<>&"'\n\r]/g, "")
    .trim()
    .slice(0, 100);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function isValidPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

const rateLimitMap = new Map();

function checkRateLimit(ip) {
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 8;

  const entry = rateLimitMap.get(ip);
  if (!entry || now - entry.windowStart > windowMs) {
    rateLimitMap.set(ip, { windowStart: now, count: 1 });
    return { allowed: true };
  }

  entry.count += 1;
  if (entry.count > maxRequests) {
    return {
      allowed: false,
      retryAfter: Math.ceil((windowMs - (now - entry.windowStart)) / 1000),
    };
  }

  return { allowed: true };
}

function loadPdfAttachment() {
  const candidates = [
    path.resolve(__dirname, "../apps/web/public/annual-guidance-package.pdf"),
    path.resolve(process.cwd(), "apps/web/public/annual-guidance-package.pdf"),
    path.resolve(process.cwd(), "public/annual-guidance-package.pdf"),
  ];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        return fs.readFileSync(filePath);
      }
    } catch {
      // try next path
    }
  }
  return null;
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");

  if (req.method === "OPTIONS") return res.status(204).end();

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const rateLimitResult = checkRateLimit(
    req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown",
  );
  if (!rateLimitResult.allowed) {
    res.setHeader("Retry-After", String(rateLimitResult.retryAfter));
    return res
      .status(429)
      .json({ error: "Too many requests. Please try again in a minute." });
  }

  try {
    // Read env dynamically on every invocation so local .env updates apply immediately
    const PRIMARY_INBOX = "harsha12.g@gmail.com";
    const RESEND_API_KEY = (process.env.RESEND_API_KEY || "").trim();
    const hasValidKey =
      RESEND_API_KEY.startsWith("re_") &&
      RESEND_API_KEY !== "re_your_resend_api_key_here";
    const FROM_EMAIL =
      (process.env.FROM_EMAIL || "").trim() || "noreply@harshaagurnani.com";
    const PUBLIC_SITE_URL =
      process.env.PUBLIC_SITE_URL || "https://www.harshaagurnani.com";

    const extraRecipients = (process.env.CONTACT_EMAIL || "")
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item && item.toLowerCase() !== PRIMARY_INBOX);
    const contactRecipients = [PRIMARY_INBOX, ...extraRecipients];

    const { name, email, phone } = req.body || {};

    if (!name || !email || !phone) {
      return res
        .status(400)
        .json({ error: "Name, email, and phone number are required" });
    }

    const cleanName = String(name).trim().slice(0, 100);
    const cleanEmail = String(email).trim().toLowerCase().slice(0, 254);
    const cleanPhone = String(phone).trim().slice(0, 24);

    if (cleanName.length < 2) {
      return res
        .status(400)
        .json({ error: "Name must be at least 2 characters" });
    }

    if (!isValidEmail(cleanEmail)) {
      return res
        .status(400)
        .json({ error: "Please enter a valid email address" });
    }

    if (!isValidPhone(cleanPhone)) {
      return res
        .status(400)
        .json({ error: "Please enter a valid phone / WhatsApp number" });
    }

    const downloadPath = "/annual-guidance-package.pdf";
    const originUrl =
      req.headers.origin && /^https?:\/\//.test(req.headers.origin)
        ? req.headers.origin
        : PUBLIC_SITE_URL;
    const fullBrochureUrl = `${originUrl.replace(/\/$/, "")}${downloadPath}`;

    if (!hasValidKey) {
      console.warn(
        "[send-brochure] RESEND_API_KEY is not set in .env! Lead logged to console only:",
        {
          name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          toWouldBe: contactRecipients,
          timestamp: new Date().toISOString(),
        },
      );
      return res.status(200).json({
        success: true,
        adminNotified: false,
        emailDelivered: false,
        missingApiKey: true,
        downloadUrl: downloadPath,
        message: "Brochure unlocked (configure RESEND_API_KEY in .env to enable inbox emails)",
      });
    }

    const resend = new Resend(RESEND_API_KEY);
    const safeSubject = sanitizeSubject(cleanName);
    const htmlName = escapeHtml(cleanName);
    const htmlEmail = escapeHtml(cleanEmail);
    const htmlPhone = escapeHtml(cleanPhone);
    const digitsOnly = cleanPhone.replace(/\D/g, "");
    const submittedAt = new Date().toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
    });

    // 1. Send Lead Info Email to Primary Inbox (harsha12.g@gmail.com)
    let adminNotified = false;
    let adminEmailError = null;

    const adminLeadHtml = `
        <!DOCTYPE html>
        <html>
        <head><meta charset="utf-8"></head>
        <body style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #FAF6EE;">
          <div style="background: #294C40; padding: 24px; text-align: center; border-radius: 12px 12px 0 0; border-bottom: 2px solid #C8A96A;">
            <p style="color: #C8A96A; margin: 0 0 6px; font-size: 11px; letter-spacing: 3px; text-transform: uppercase;">Touch And Move LLP &bull; Marigold Magick</p>
            <h1 style="color: #FAF6EE; margin: 0; font-size: 22px;">New Annual Guidance Brochure Lead</h1>
          </div>
          <div style="background: #ffffff; padding: 28px; border: 1px solid #E5DCCB; border-top: none; border-radius: 0 0 12px 12px;">
            <p style="margin-top: 0; color: #374151; font-size: 15px;">A visitor just unlocked &amp; downloaded the <strong>Annual Guidance Package</strong> PDF brochure:</p>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 12px 0; border-bottom: 1px solid #f3efe6; color: #6b7280; width: 120px;"><strong>Full Name:</strong></td>
                <td style="padding: 12px 0; border-bottom: 1px solid #f3efe6; color: #1a1a1a; font-weight: bold;">${htmlName}</td>
              </tr>
              <tr>
                <td style="padding: 12px 0; border-bottom: 1px solid #f3efe6; color: #6b7280;"><strong>Email:</strong></td>
                <td style="padding: 12px 0; border-bottom: 1px solid #f3efe6; color: #1a1a1a;"><a href="mailto:${htmlEmail}" style="color: #294C40;">${htmlEmail}</a></td>
              </tr>
              <tr>
                <td style="padding: 12px 0; border-bottom: 1px solid #f3efe6; color: #6b7280;"><strong>Phone / WhatsApp:</strong></td>
                <td style="padding: 12px 0; border-bottom: 1px solid #f3efe6; color: #1a1a1a;">
                  <a href="tel:${htmlPhone}" style="color: #1a1a1a; text-decoration: none;">${htmlPhone}</a>
                  ${digitsOnly ? ` &nbsp;&bull;&nbsp; <a href="https://wa.me/${digitsOnly}" style="color: #294C40; font-weight: bold;">Chat on WhatsApp &rarr;</a>` : ""}
                </td>
              </tr>
              <tr>
                <td style="padding: 12px 0; color: #6b7280;"><strong>Package:</strong></td>
                <td style="padding: 12px 0; color: #1a1a1a;">Annual Guidance Package (INR 51,000 | USD 510)</td>
              </tr>
            </table>
            <p style="color: #9ca3af; font-size: 12px; text-align: center; margin: 22px 0 0;">
              Submitted on ${submittedAt} IST
            </p>
          </div>
        </body>
        </html>
      `;

    const { error: leadErr } = await resend.emails.send({
      from: `Marigold Magick <${FROM_EMAIL}>`,
      to: [PRIMARY_INBOX],
      replyTo: cleanEmail,
      subject: `New Brochure Lead: ${safeSubject} — Annual Guidance Package`,
      html: adminLeadHtml,
    });

    if (!leadErr && extraRecipients.length > 0) {
      await resend.emails
        .send({
          from: `Marigold Magick <${FROM_EMAIL}>`,
          to: extraRecipients,
          replyTo: cleanEmail,
          subject: `New Brochure Lead: ${safeSubject} — Annual Guidance Package`,
          html: adminLeadHtml,
        })
        .catch(() => {});
    }

    if (leadErr) {
      adminEmailError = leadErr.message || String(leadErr);
      console.error("[send-brochure] Resend admin lead email error:", leadErr);
    } else {
      adminNotified = true;
    }

    // 2. Send PDF Brochure Email to User (best-effort; requires verified domain in Resend)
    let emailDelivered = false;
    try {
      const pdfBuffer = loadPdfAttachment();
      const emailPayload = {
        from: `Marigold Magick <${FROM_EMAIL}>`,
        to: [cleanEmail],
        replyTo: contactRecipients[0] || "marigoldmagick@harshaagurnani.com",
        subject: "Your Annual Guidance Package Brochure — Touch And Move LLP",
        html: `
          <!DOCTYPE html>
          <html>
          <head><meta charset="utf-8"></head>
          <body style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #FAF6EE; color: #2B251E;">
            <div style="background: #294C40; padding: 30px 24px; text-align: center; border-radius: 14px 14px 0 0; border-bottom: 2px solid #C8A96A;">
              <p style="color: #C8A96A; margin: 0 0 8px; font-size: 11px; letter-spacing: 3px; text-transform: uppercase;">Touch And Move LLP &bull; Heal &bull; Align &bull; Transform</p>
              <h1 style="color: #FAF6EE; margin: 0; font-size: 26px; font-weight: normal;">Annual Guidance Package</h1>
              <p style="color: #E2D5BC; margin: 8px 0 0; font-style: italic; font-size: 15px;">A complete yearly roadmap for your life, energy and evolution</p>
            </div>
            <div style="background: #FFFDF8; padding: 30px 26px; border: 1px solid #DFD2B9; border-top: none; border-radius: 0 0 14px 14px;">
              <p style="margin-top: 0; font-size: 16px;">Dear <strong>${htmlName}</strong>,</p>
              <p style="font-size: 15px; line-height: 1.7; color: #4A3E31;">
                Thank you for exploring the <strong>Annual Guidance Package</strong> with <strong>Sarvesh Mopkar &amp; Harshaa Gurnani</strong>. Your complete brochure is attached to this email and linked below.
              </p>
              <div style="text-align: center; margin: 26px 0;">
                <a href="${escapeHtml(fullBrochureUrl)}" style="display: inline-block; background: #C8A96A; color: #1E3930; text-decoration: none; font-weight: bold; padding: 14px 28px; border-radius: 999px; font-size: 14px; letter-spacing: 1px; text-transform: uppercase;">
                  Download Brochure PDF
                </a>
              </div>
              <hr style="border: none; border-top: 1px solid #EDE4D3; margin: 24px 0;">
              <p style="margin: 0; font-size: 13px; color: #5C4F40; text-align: center; line-height: 1.7;">
                <strong>Sarvesh Mopkar:</strong> +91 98222 43867 &bull; coach@sarveshmopkar.co<br>
                <strong>Harshaa Gurnani:</strong> +91 86983 04955 &bull; www.harshaagurnani.com
              </p>
            </div>
          </body>
          </html>
        `,
      };

      if (pdfBuffer) {
        emailPayload.attachments = [
          {
            filename: "Annual-Guidance-Package-Brochure.pdf",
            content: pdfBuffer,
          },
        ];
      }

      const { error: userEmailErr } = await resend.emails.send(emailPayload);
      if (!userEmailErr) {
        emailDelivered = true;
      } else {
        console.warn("[send-brochure] User brochure email skipped:", userEmailErr.message);
      }
    } catch (userErr) {
      console.warn("[send-brochure] User brochure email exception:", userErr.message);
    }

    return res.status(200).json({
      success: true,
      adminNotified,
      adminEmailError,
      emailDelivered,
      downloadUrl: downloadPath,
      message: "Brochure ready",
    });
  } catch (err) {
    console.error("Brochure delivery error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};
