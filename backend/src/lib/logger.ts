type LogLevel = 'debug' | 'info' | 'warn' | 'error';

function write(level: LogLevel, message: string, context: Record<string, unknown> = {}): void {
  const entry = { level, message, ...context, timestamp: new Date().toISOString() };
  const channel = level === 'debug' ? 'log' : level;
  console[channel](JSON.stringify(entry));
}

export const logger = {
  debug: (message: string, context?: Record<string, unknown>) => write('debug', message, context),
  info: (message: string, context?: Record<string, unknown>) => write('info', message, context),
  warn: (message: string, context?: Record<string, unknown>) => write('warn', message, context),
  error: (message: string, context?: Record<string, unknown>) => write('error', message, context),
};
