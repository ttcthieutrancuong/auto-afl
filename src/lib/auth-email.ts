import { env } from '@/config/env';

type AuthEmailInput = {
  to: string;
  subject: string;
  url: string;
  actionLabel: string;
};

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export async function sendAuthEmail({
  to,
  subject,
  url,
  actionLabel,
}: AuthEmailInput) {
  const apiKey = env.RESEND_API_KEY;
  const from = env.AUTH_EMAIL_FROM || 'AFF <onboarding@resend.dev>';

  if (
    process.env.NODE_ENV === 'production' &&
    (!apiKey || !env.AUTH_EMAIL_FROM)
  ) {
    throw new Error(
      'RESEND_API_KEY and AUTH_EMAIL_FROM are required in production.',
    );
  }

  if (!apiKey) {
    if (process.env.NODE_ENV !== 'production') {
      console.info(`[AFF auth] ${actionLabel} link for ${to}: ${url}`);
      return;
    }

    throw new Error('RESEND_API_KEY is required in production.');
  }

  const safeUrl = escapeHtml(url);
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      text: `${actionLabel}: ${url}`,
      html: `<p>${actionLabel}:</p><p><a href="${safeUrl}">${safeUrl}</a></p>`,
    }),
  });

  if (!response.ok) {
    throw new Error(`Email provider returned HTTP ${response.status}.`);
  }
}
