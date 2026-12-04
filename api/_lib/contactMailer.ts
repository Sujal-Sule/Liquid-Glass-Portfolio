import nodemailer from 'nodemailer';

export interface ContactMailerOptions {
  pooled?: boolean;
}

export interface ContactSubmissionResult {
  status: number;
  body: Record<string, unknown>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CONTROL_CHARS_REGEX = /[\u0000-\u001F\u007F]/g;

let cachedPooledTransporter: nodemailer.Transporter | null = null;
let cachedPoolKey = '';

function sanitizeHeader(value: string): string {
  return value.replace(CONTROL_CHARS_REGEX, ' ').replace(/\s+/g, ' ').trim();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatIstTimestamp(date: Date): string {
  const datePart = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
  const timePart = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
  return `${datePart} · ${timePart} IST`;
}

function createSmtpTransporter(
  gmailUser: string,
  gmailPass: string,
  pooled: boolean,
): nodemailer.Transporter {
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: gmailUser,
      pass: gmailPass,
    },
    ...(pooled
      ? {
          pool: true,
          maxConnections: 5,
          maxMessages: 100,
        }
      : {
          pool: false,
        }),
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 10000,
  });
}

function getTransporter(
  gmailUser: string,
  gmailPass: string,
  pooled: boolean,
): { transporter: nodemailer.Transporter; shouldClose: boolean } {
  if (!pooled) {
    return {
      transporter: createSmtpTransporter(gmailUser, gmailPass, false),
      shouldClose: true,
    };
  }

  const nextKey = `${gmailUser}:${gmailPass}`;
  if (!cachedPooledTransporter || cachedPoolKey !== nextKey) {
    cachedPooledTransporter?.close();
    cachedPooledTransporter = createSmtpTransporter(gmailUser, gmailPass, true);
    cachedPoolKey = nextKey;
  }

  return { transporter: cachedPooledTransporter, shouldClose: false };
}

export function warmupContactMailer(): void {
  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailPass = process.env.GMAIL_PASS;

  if (gmailUser && gmailPass) {
    console.log('[Contact Form] Initializing persistent SMTP Connection Pool...');
    getTransporter(gmailUser, gmailPass, true);
  } else {
    console.warn(
      '[Contact Form] WARNING: GMAIL_USER or GMAIL_PASS is not configured. Setup environment variables to enable emails.',
    );
  }
}

export async function handleContactSubmission(
  rawBody: unknown,
  options: ContactMailerOptions = {},
): Promise<ContactSubmissionResult> {
  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    return { status: 400, body: { error: 'Invalid request payload.' } };
  }

  const payload = rawBody as Record<string, unknown>;

  if (typeof payload.website === 'string' && payload.website.trim().length > 0) {
    return { status: 200, body: { ok: true, skipped: true } };
  }

  const { name, email, message } = payload;

  if (typeof name !== 'string' || typeof email !== 'string' || typeof message !== 'string') {
    return { status: 400, body: { error: 'All fields are required (Name, Email, Message).' } };
  }

  const cleanName = name.trim();
  const cleanEmail = email.trim();
  const cleanMessage = message.trim();

  if (!cleanName || !cleanEmail || !cleanMessage) {
    return { status: 400, body: { error: 'All fields are required (Name, Email, Message).' } };
  }

  if (cleanName.length > 100) {
    return { status: 400, body: { error: 'Name must be 100 characters or fewer.' } };
  }

  if (cleanEmail.length > 254) {
    return { status: 400, body: { error: 'Email address must be 254 characters or fewer.' } };
  }

  if (cleanMessage.length > 5000) {
    return { status: 400, body: { error: 'Message must be 5000 characters or fewer.' } };
  }

  if (CONTROL_CHARS_REGEX.test(cleanEmail) || !EMAIL_REGEX.test(cleanEmail)) {
    return { status: 400, body: { error: 'Please enter a valid email address.' } };
  }

  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailPass = process.env.GMAIL_PASS;

  if (!gmailUser || !gmailPass) {
    return {
      status: 500,
      body: {
        error: 'Email service is not configured on the server. Please check environment variables.',
      },
    };
  }

  const recipientEmail = (process.env.CONTACT_TO_EMAIL || 'sujalsule31@gmail.com').trim();
  const safeHeaderName = sanitizeHeader(cleanName) || 'Portfolio Visitor';
  const receivedAtIst = formatIstTimestamp(new Date());

  const firstNameRaw = cleanName.split(/\s+/)[0] || cleanName;
  const escapedFirstName = escapeHtml(firstNameRaw);
  const normalizedPreview = cleanMessage.replace(/\s+/g, ' ').trim();
  const messagePreview =
    normalizedPreview.length > 120 ? `${normalizedPreview.slice(0, 117)}...` : normalizedPreview;

  const safeNameHtml = escapeHtml(cleanName);
  const safeEmailHtml = escapeHtml(cleanEmail);
  const safeMessageHtml = escapeHtml(cleanMessage);
  const safePreviewHtml = escapeHtml(messagePreview);
  const safeReceivedHtml = escapeHtml(receivedAtIst);
  const replyHref = `mailto:${encodeURIComponent(cleanEmail)}?subject=${encodeURIComponent('Re: Your message on sujalsule.in')}`;
  const monoFont = "'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace";
  const serifFont = "Georgia, 'Times New Roman', serif";
  const sansFont = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

  const { transporter, shouldClose } = getTransporter(gmailUser, gmailPass, Boolean(options.pooled));

  try {
    await transporter.sendMail({
      from: {
        name: 'sujalsule.in Portfolio',
        address: gmailUser,
      },
      to: recipientEmail,
      replyTo: {
        name: safeHeaderName,
        address: cleanEmail,
      },
      subject: `Inbound Inquiry — ${safeHeaderName} · sujalsule.in`,
      text: [
        'SUJAL SULE // INBOUND INQUIRY (sujalsule.in)',
        '--------------------------------------------------',
        `Sender:   ${cleanName}`,
        `Email:    ${cleanEmail}`,
        `Received: ${receivedAtIst}`,
        '',
        'Message:',
        cleanMessage,
      ].join('\n'),
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Inbound Inquiry — sujalsule.in</title>
        </head>
        <body style="margin: 0; padding: 0; background-color: #050507; font-family: ${sansFont}; color: #F8FAFC;">
          <span style="display:none; font-size:1px; line-height:1px; max-height:0; max-width:0; opacity:0; overflow:hidden;">${safeNameHtml} (${safeEmailHtml}): ${safePreviewHtml}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</span>
          <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #050507; padding: 32px 16px;">
            <tr>
              <td align="center">
                <table border="0" cellpadding="0" cellspacing="0" width="100%" style="width: 100%; max-width: 580px; background-color: #0B0D12; border: 1px solid #222733; border-top: 1px solid #3B4252; border-radius: 20px; overflow: hidden;">
                  <tr>
                    <td style="height: 2px; line-height: 2px; font-size: 2px; background: linear-gradient(90deg, #0B0D12 0%, #E2E8F0 35%, #14B8A6 65%, #0B0D12 100%);">&nbsp;</td>
                  </tr>
                  <tr>
                    <td style="padding: 24px 28px; border-bottom: 1px solid #1A1E28;">
                      <table border="0" cellpadding="0" cellspacing="0" width="100%">
                        <tr>
                          <td valign="middle">
                            <table border="0" cellpadding="0" cellspacing="0">
                              <tr>
                                <td valign="middle" style="width: 38px; height: 38px; background: linear-gradient(135deg, #1E2430 0%, #0D1017 100%); border: 1px solid #3A4254; border-radius: 999px; font-family: ${serifFont}; font-style: italic; font-size: 16px; color: #FFFFFF; text-align: center; line-height: 38px;">SS</td>
                                <td valign="middle" style="padding-left: 12px; font-family: ${serifFont}; font-style: italic; font-size: 20px; color: #FFFFFF;">Sujal Sule</td>
                              </tr>
                            </table>
                          </td>
                          <td align="right" valign="middle">
                            <span style="display: inline-block; font-family: ${monoFont}; font-size: 10px; letter-spacing: 0.16em; color: #2DD4BF; background-color: #0D1F21; border: 1px solid #153E3D; border-radius: 999px; padding: 5px 10px; white-space: nowrap;">// INBOUND INQUIRY</span>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 28px 28px 0 28px;">
                      <table border="0" cellpadding="0" cellspacing="0" width="100%">
                        <tr>
                          <td width="96" valign="top" style="padding: 11px 0; font-family: ${monoFont}; font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; color: #64748B; border-bottom: 1px solid #181C25;">SENDER</td>
                          <td valign="top" style="padding: 11px 0 11px 12px; font-size: 14px; font-weight: 600; color: #F8FAFC; border-bottom: 1px solid #181C25;">${safeNameHtml}</td>
                        </tr>
                        <tr>
                          <td width="96" valign="top" style="padding: 11px 0; font-family: ${monoFont}; font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; color: #64748B; border-bottom: 1px solid #181C25;">EMAIL</td>
                          <td valign="top" style="padding: 11px 0 11px 12px; font-size: 14px; border-bottom: 1px solid #181C25;">
                            <a href="mailto:${safeEmailHtml}" style="color: #2DD4BF; text-decoration: none;">${safeEmailHtml}</a>
                          </td>
                        </tr>
                        <tr>
                          <td width="96" valign="top" style="padding: 11px 0; font-family: ${monoFont}; font-size: 10px; letter-spacing: 0.14em; text-transform: uppercase; color: #64748B; border-bottom: 1px solid #181C25;">RECEIVED</td>
                          <td valign="top" style="padding: 11px 0 11px 12px; font-family: ${monoFont}; font-size: 12px; color: #94A3B8; border-bottom: 1px solid #181C25;">${safeReceivedHtml}</td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 24px 28px;">
                      <div style="background-color: #11141C; border: 1px solid #242A38; border-top: 1px solid #394154; border-left: 3px solid #14B8A6; border-radius: 14px; padding: 22px 24px;">
                        <p style="margin: 0 0 10px 0; font-family: ${monoFont}; font-size: 10px; text-transform: uppercase; letter-spacing: 0.16em; color: #64748B;">MESSAGE</p>
                        <p style="margin: 0; font-size: 15px; line-height: 1.7; color: #E2E8F0; white-space: pre-wrap; word-break: break-word;">${safeMessageHtml}</p>
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 4px 28px 32px 28px;">
                      <a href="${replyHref}" style="display: inline-block; background-color: #FFFFFF; color: #050507; font-size: 13px; font-weight: 600; padding: 13px 26px; border-radius: 999px; text-decoration: none;">Reply to ${escapedFirstName} &#8599;</a>
                      <a href="https://sujalsule.in" style="display: inline-block; color: #94A3B8; text-decoration: none; font-size: 12px; margin-left: 16px;">View sujalsule.in &#8599;</a>
                    </td>
                  </tr>
                  <tr>
                    <td style="background-color: #080A0E; border-top: 1px solid #181C25; padding: 18px 28px; font-family: ${monoFont}; font-size: 11px; letter-spacing: 0.1em; color: #525B6B;">
                      <a href="https://sujalsule.in" style="color: #94A3B8; text-decoration: none;">SUJALSULE.IN</a> &middot; INDORE, INDIA &middot; &copy; 2026
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
    });

    return {
      status: 200,
      body: { success: true, message: 'Your message has been sent successfully!' },
    };
  } catch (error: unknown) {
    const mailError = error as { code?: string; command?: string; message?: string };
    let errorMessage = 'Failed to send email. ';
    if (mailError.code === 'EAUTH') {
      errorMessage +=
        "Authentication failed. Check your App Password. IMPORTANT: You MUST use a 16-character 'App Password' from Google Account settings if 2FA is on.";
    } else if (mailError.code === 'ECONNECTION') {
      errorMessage +=
        "Connection timed out. Gmail's SMTP server might be unreachable from this network context or port 465 is blocked.";
    } else if (mailError.command === 'CONN') {
      errorMessage += "Network connection error. Try using service 'gmail' instead of explicit host.";
    } else {
      errorMessage += mailError.message || 'An unexpected error occurred.';
    }

    return { status: 500, body: { error: errorMessage } };
  } finally {
    if (shouldClose) {
      transporter.close();
    }
  }
}
