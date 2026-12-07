const { Resend } = require("resend");

const PRIMARY_INBOX = "harsha12.g@gmail.com";

const ALLOWED_ORIGINS = [
  "https://marigoldmagick.com",
  "https://www.marigoldmagick.com",
  "https://harshaagurnani.com",
  "https://www.harshaagurnani.com",
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
  "http://localhost:3000",
  "http://localhost:3001",
].filter(Boolean);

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

function isAllowedOrigin(origin) {
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    if (parsed.hostname === "marigoldmagick.com") return true;
    if (parsed.hostname === "www.marigoldmagick.com") return true;
    if (parsed.hostname === "harshaagurnani.com") return true;
    if (parsed.hostname === "www.harshaagurnani.com") return true;
    if (parsed.hostname.endsWith(".vercel.app")) return true;
    if (parsed.hostname === "localhost") return true;
    return ALLOWED_ORIGINS.some(
      (allowed) => allowed && parsed.origin === new URL(allowed).origin,
    );
  } catch {
    return false;
  }
}

const rateLimitMap = new Map();

function checkRateLimit(ip) {
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 5;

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

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-XSS-Protection", "0");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");

  if (req.method === "OPTIONS") return res.status(204).end();

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const rateLimitResult = checkRateLimit(
    req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown",
  );
  if (!rateLimitResult.allowed) {
    res.setHeader("Retry-After", String(rateLimitResult.retryAfter));
    return res
      .status(429)
      .json({ error: "Too many requests. Please try again later." });
  }

  try {
    const { name, email, phone, message } = req.body || {};

    if (!name || !email || !message) {
      return res
        .status(400)
        .json({ error: "Name, email, and message are required" });
    }

    const cleanName = String(name).trim().slice(0, 100);
    const cleanEmail = String(email).trim().toLowerCase().slice(0, 254);
    const cleanPhone = String(phone || "")
      .trim()
      .slice(0, 20);
    const cleanMessage = String(message).trim().slice(0, 5000);

    if (!isValidEmail(cleanEmail)) {
      return res.status(400).json({ error: "Invalid email address" });
    }

    if (cleanName.length < 2) {
      return res
        .status(400)
        .json({ error: "Name must be at least 2 characters" });
    }

    if (cleanMessage.length < 10) {
      return res
        .status(400)
        .json({ error: "Message must be at least 10 characters" });
    }

    const RESEND_API_KEY = (process.env.RESEND_API_KEY || "").trim();
    const hasValidKey =
      RESEND_API_KEY.startsWith("re_") &&
      RESEND_API_KEY !== "re_your_resend_api_key_here";
    const FROM_EMAIL =
      (process.env.FROM_EMAIL || "").trim() || "noreply@harshaagurnani.com";
    const envRecipients = (process.env.CONTACT_EMAIL || "")
      .split(",")
      .map((e) => e.trim())
      .filter(Boolean);
    const recipients = Array.from(new Set([PRIMARY_INBOX, ...envRecipients]));

    if (!hasValidKey) {
      console.warn(
        "[send-contact] RESEND_API_KEY not configured. Logging contact submission.",
      );
      console.log({
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        message: cleanMessage,
        intendedInbox: PRIMARY_INBOX,
        timestamp: new Date().toISOString(),
      });
      return res.status(503).json({
        error:
          "Email service is not configured yet (missing RESEND_API_KEY in .env).",
      });
    }

    const resend = new Resend(RESEND_API_KEY);
    const safeSubject = sanitizeSubject(cleanName);
    const htmlName = escapeHtml(cleanName);
    const htmlEmail = escapeHtml(cleanEmail);
    const htmlPhone = cleanPhone ? escapeHtml(cleanPhone) : null;
    const htmlMessage = escapeHtml(cleanMessage).replace(/\n/g, "<br>");

    const emailHtml = `
        <!DOCTYPE html>
        <html>
        <head><meta charset="utf-8"></head>
        <body style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: #D4AF37; padding: 20px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="color: #1a1a1a; margin: 0; font-size: 24px;">&#10022; Marigold Magick &#10022;</h1>
          </div>
          <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
            <h2 style="color: #1a1a1a; font-size: 20px; margin-top: 0;">New Contact Form Submission</h2>
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 12px 0; border-bottom: 1px solid #f3f4f6; color: #6b7280; width: 100px; vertical-align: top;"><strong>Name:</strong></td>
                <td style="padding: 12px 0; border-bottom: 1px solid #f3f4f6; color: #1a1a1a;">${htmlName}</td>
              </tr>
              <tr>
                <td style="padding: 12px 0; border-bottom: 1px solid #f3f4f6; color: #6b7280; vertical-align: top;"><strong>Email:</strong></td>
                <td style="padding: 12px 0; border-bottom: 1px solid #f3f4f6; color: #1a1a1a;">${htmlEmail}</td>
              </tr>
              ${
                htmlPhone
                  ? `<tr>
                <td style="padding: 12px 0; border-bottom: 1px solid #f3f4f6; color: #6b7280; vertical-align: top;"><strong>Phone:</strong></td>
                <td style="padding: 12px 0; border-bottom: 1px solid #f3f4f6; color: #1a1a1a;">${htmlPhone}</td>
              </tr>`
                  : ""
              }
              <tr>
                <td style="padding: 12px 0; color: #6b7280; vertical-align: top;"><strong>Message:</strong></td>
                <td style="padding: 12px 0; color: #1a1a1a; white-space: pre-wrap;">${htmlMessage}</td>
              </tr>
            </table>
            <hr style="border: none; border-top: 1px solid #f3f4f6; margin: 20px 0;">
            <p style="color: #9ca3af; font-size: 12px; text-align: center;">
              Submitted on ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
            </p>
          </div>
        </body>
        </html>
      `;

    let { error } = await resend.emails.send({
      from: `Marigold Magick <${FROM_EMAIL}>`,
      to: [PRIMARY_INBOX],
      replyTo: cleanEmail,
      subject: `New contact form submission from ${safeSubject}`,
      html: emailHtml,
    });

    // Also forward to any extra configured recipients (best-effort)
    const extraRecipients = recipients.filter((r) => r !== PRIMARY_INBOX);
    if (!error && extraRecipients.length > 0) {
      await resend.emails
        .send({
          from: `Marigold Magick <${FROM_EMAIL}>`,
          to: extraRecipients,
          replyTo: cleanEmail,
          subject: `New contact form submission from ${safeSubject}`,
          html: emailHtml,
        })
        .catch(() => {});
    }

    if (error) {
      console.error("Resend error:", error);
      return res
        .status(500)
        .json({ error: error.message || "Failed to send message" });
    }

    // Send warm auto-reply confirmation email to the user
    let autoReplySent = false;
    try {
      const { error: autoReplyError } = await resend.emails.send({
        from: `Marigold Magick <${FROM_EMAIL}>`,
        to: [cleanEmail],
        replyTo: PRIMARY_INBOX,
        subject: "Thank you for reaching out — Marigold Magick",
        html: `
          <!DOCTYPE html>
          <html>
          <head><meta charset="utf-8"></head>
          <body style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #FAF6EE; color: #2B251E;">
            <div style="background: #294C40; padding: 28px 24px; text-align: center; border-radius: 14px 14px 0 0; border-bottom: 2px solid #C8A96A;">
              <p style="color: #C8A96A; margin: 0 0 6px; font-size: 11px; letter-spacing: 3px; text-transform: uppercase;">&#10022; Marigold Magick &#10022;</p>
              <h1 style="color: #FAF6EE; margin: 0; font-size: 24px; font-weight: normal;">We Have Received Your Message</h1>
            </div>
            <div style="background: #FFFDF8; padding: 30px 26px; border: 1px solid #DFD2B9; border-top: none; border-radius: 0 0 14px 14px;">
              <p style="margin-top: 0; font-size: 16px;">Dear <strong>${htmlName}</strong>,</p>
              <p style="font-size: 15px; line-height: 1.75; color: #4A3E31;">
                Thank you for connecting with <strong>Harshaa Gurnani — Marigold Magick</strong>. Your message has been received safely, and we will personally get back to you within <strong>24 hours</strong>.
              </p>
              <div style="background: #F4ECDC; border-left: 3px solid #C8A96A; border-radius: 6px; padding: 14px 18px; margin: 22px 0;">
                <p style="margin: 0 0 6px; font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #8A6A2F; font-weight: bold;">Your Message Summary</p>
                <p style="margin: 0; font-size: 14px; color: #3A3025; line-height: 1.6; white-space: pre-wrap;">${htmlMessage}</p>
              </div>
              <p style="font-size: 14px; line-height: 1.7; color: #4A3E31; margin-bottom: 22px;">
                For urgent session bookings or quicker assistance, feel free to message directly on WhatsApp:
              </p>
              <div style="text-align: center; margin: 24px 0;">
                <a href="https://wa.me/918698304955" style="display: inline-block; background: #294C40; color: #FAF6EE; text-decoration: none; font-weight: bold; padding: 13px 26px; border-radius: 999px; font-size: 13px; letter-spacing: 1px; text-transform: uppercase; border: 1px solid #C8A96A;">
                  Connect on WhatsApp (+91 86983 04955)
                </a>
              </div>
              <hr style="border: none; border-top: 1px solid #EDE4D3; margin: 24px 0;">
              <p style="margin: 0; font-size: 13px; color: #5C4F40; text-align: center; line-height: 1.7;">
                Warm regards &amp; blessings,<br>
                <strong>Harshaa Gurnani</strong> &bull; Marigold Magick<br>
                <a href="https://www.harshaagurnani.com" style="color: #294C40; text-decoration: none;">www.harshaagurnani.com</a>
              </p>
            </div>
          </body>
          </html>
        `,
      });

      if (!autoReplyError) {
        autoReplySent = true;
      } else {
        console.warn("[send-contact] Auto-reply warning:", autoReplyError);
      }
    } catch (autoErr) {
      console.warn("[send-contact] Auto-reply exception:", autoErr.message);
    }

    return res.status(200).json({
      success: true,
      autoReplySent,
      message: "Message sent successfully",
    });
  } catch (err) {
    console.error("Contact form error:", err);
    return res.status(500).json({ error: "Internal server error" });
  }
};
