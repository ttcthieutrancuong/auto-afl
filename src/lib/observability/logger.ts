import { randomUUID } from 'node:crypto';

type LogValue = string | number | boolean | null | undefined;
type LogContext = Record<string, LogValue>;

const SENSITIVE_KEY =
  /(token|secret|password|authorization|cookie|payload|body|email|phone|address)/i;

function safeContext(context: LogContext) {
  return Object.fromEntries(
    Object.entries(context).filter(
      ([key, value]) => !SENSITIVE_KEY.test(key) && value !== undefined,
    ),
  );
}

export function getRequestId(request?: Request) {
  return request?.headers.get('x-request-id') || randomUUID();
}

function write(
  level: 'info' | 'warn' | 'error',
  event: string,
  context: LogContext = {},
) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service: 'aff',
    event,
    ...safeContext(context),
  };
  if (level === 'error') console.error(JSON.stringify(entry));
  else if (level === 'warn') console.warn(JSON.stringify(entry));
  else console.info(JSON.stringify(entry));
}

export const logger = {
  info: (event: string, context?: LogContext) => write('info', event, context),
  warn: (event: string, context?: LogContext) => write('warn', event, context),
  error: (event: string, context?: LogContext) =>
    write('error', event, context),
};
