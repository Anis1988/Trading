import type { Signal } from '../types';
import { EXEC_NOTE, formatInstruction, type OrderPlan } from './instructions';

const FROM_NAME = 'Trading Assistant';

/**
 * Fields read by EmailJS's stock "Contact Us" template (subject "Contact Us: {{title}}",
 * greeting "A message by {{name}} ..."), so a template that was never customised still shows
 * the alert in the subject and a sender name instead of a blank.
 */
const contactFields = (subject: string, toEmail: string, time: string) => ({
  title: subject,
  name: FROM_NAME,
  email: toEmail,
  time,
});

/**
 * EmailJS template variables. The full text is provided under several names
 * (instructions / message / intake_summary) so it renders in templates that only use one of them.
 */
export function tradeEmailParams(sig: Signal, plan: OrderPlan, toEmail: string): Record<string, string | number> {
  const text = formatInstruction(sig, plan);
  const subject = `${sig.side} ${sig.qty} ${sig.symbol} (${(sig.confidence * 100).toFixed(0)}% confidence)`;
  return {
    ...contactFields(subject, toEmail, sig.createdAt),
    to_email: toEmail,
    subject,
    from_name: FROM_NAME,
    reply_to: toEmail,
    action: sig.side,
    symbol: sig.symbol,
    quantity: sig.qty,
    order_type: plan.orderType,
    limit_price: plan.limitPrice ? plan.limitPrice.toFixed(2) : 'n/a',
    reason: sig.reason,
    confidence: `${(sig.confidence * 100).toFixed(0)}%`,
    timestamp: sig.createdAt,
    note: EXEC_NOTE,
    instructions: text,
    message: text,
    intake_summary: text,
  };
}

/** A plain-text email (weekly summary, tests) through the same template. */
export function textEmailParams(subject: string, text: string, toEmail: string): Record<string, string> {
  const timestamp = new Date().toISOString();
  return {
    ...contactFields(subject, toEmail, timestamp),
    to_email: toEmail, subject, from_name: FROM_NAME, reply_to: toEmail, action: '', symbol: '', quantity: '', order_type: '', limit_price: '',
    reason: '', confidence: '', timestamp, note: '', instructions: text, message: text, intake_summary: text,
  };
}
