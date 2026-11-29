export const REVIEW_CATEGORIES = ['Food', 'Transport', 'Shopping', 'Bills', 'Health', 'Other'];

const rejected = /\b(?:otp|one.time password|verification code|declined|failed|unsuccessful|reversed|reversal|refunded|pending|requested|collect request|cashback offer|credit card bill|payment due|minimum due|win prizes|returned unpaid|funds blocked)\b/i;
const nonTransactionNotice = /\b(?:mandate (?:has been )?(?:created|registered)|statement (?:has been )?generated|(?:total|minimum) amount due|payment (?:of .+? )?(?:has been )?credited to (?:your )?.*?\bcard|(?:spent|spends) .+? (?:this month|this cycle|year.to.date)|(?:upcoming|pre.debit) (?:payment|debit|transfer|notice))\b/i;
const disputeFooter = /\b(?:if (?:this was )?not (?:you|u)\b|not (?:you|u)\s*\?|(?:report|raise) (?:it|a dispute)\b)/i;
const suspiciousLink = /\b(?:click|tap|visit|open)\s+(?:https?:\/\/|www\.|[^\s]+\.[a-z]{2,}\b)/i;
const balanceOrLimit = /\b(?:(?:avl|avail(?:able)?|remaining|updated|wallet|current)\.?\s+)?bal(?:ance)?\b|\b(?:avl|avail(?:able)?|remaining)\.?\s+(?:credit\s+)?(?:lmt|limit)\b|\b(?:credit limit|curr(?:ent)?\s+o\/s|total spends)\b/i;
const reference = /\b(?:upi\s*[-/]?\s*(?:ref(?:erence)?|rrn|transaction id|txn id)|rrn|ref(?:erence)?(?:\s*(?:no|number|id))?)\.?\s*[:#.-]?\s*(\d{12})\b/i;
const slashUpi = /\bUPI\/(?:P2[MP]\/)?(\d{12})(?:\/([^/]+))?/i;
const groupedNumber = String.raw`(?:\d{1,3}(?:,\d{2,3})*,\d{3}|\d+)`;
const decimalAmount = String.raw`${groupedNumber}(?:\.\d{1,2})?`;
const prefixedAmount = new RegExp(String.raw`(?:₹|\b(?:INR|Rs)\.?)\s*[:=]?\s*(${decimalAmount})(?![\w,]|\.\d)`, 'i');
const suffixedAmount = new RegExp(String.raw`(?:^|[^\w,.+-])(${decimalAmount})\s*(?:₹|(?:INR|Rs\.?)(?!\w))`, 'i');
const unmarkedUpiAmount = new RegExp(String.raw`\b(debited|credited)\s+by\s+(${groupedNumber}\.\d{1,2})\b(?![.,]\d)`, 'i');
const upiMarker = /\b(?:UPI|VPA|RRN|GPay|Google Pay)\b/i;
const bankAccount = /\b(?:a\s*\/\s*c|a\/cno|acct|acc|account)\b/i;
const paymentCard = /\bcard\b/i;
const transferRail = /\b(?:NEFT|IMPS|RTGS|NACH|ECS|ATM)\b/i;
const paymentWallet = String.raw`(?:Paytm|PhonePe|Amazon Pay|Mobikwik|Airtel|Freecharge)\s+wallet`;
const wallet = new RegExp(String.raw`\b${paymentWallet}\b`, 'i');
const walletRecipient = new RegExp(String.raw`\b(?:in|into|to)\s+(?:your\s+)?${paymentWallet}\b`, 'i');
const appReceipt = /^(?:PhonePe|Paytm|BHIM|Amazon Pay)\s*[:!-]|\b(?:via|through)\s+(?:PhonePe|Paytm|BHIM|Amazon Pay)\b.*\b(?:txn|transaction)\s+id\s*[:#-]/i;
const paymentConfirmed = /\b(?:payment|transfer)\s+(?:(?:of|for)\s+[^.;]{1,80}?\s+)?(?:(?:was|is)\s+)?(?:successful|completed|confirmed)\b/i;
const cardActivity = /^(?:alert\s*[:!-]\s*)?(?:(?:txn|transaction) of|thank(?:s| you) for using)\b|\b(?:was|has been) used for\b/i;
const movementWords = String.raw`(?:credited|debited|paid|paying|sent|received|transferred|spent|charged|deducted|withdrawn|deposited|(?:credit|debit)(?!\s+(?:card|limit|facility|line)\b)|cr|dr)`;
const movement = new RegExp(String.raw`\b(${movementWords})\b`, 'i');
const directionBeforeAmount = new RegExp(String.raw`\b(${movementWords})\b(?:\s+(?:by transfer|by|with|for|of))?\s*[:=-]?\s*$`, 'i');
const directionAfterAmount = new RegExp(String.raw`^\s*(?:(?:is|was|has been)\s+)?\b(${movementWords})\b`, 'i');
const incompleteBankMovement = new RegExp(String.raw`\b(?:(?:will|would|may|to)\s+be|(?:not|never)(?:\s+been)?|scheduled to be|no amount (?:was |has been )?)\s*(?:${movementWords})\b`, 'i');
const incomeMovement = /^(?:credited|credit|received|deposited|cr)$/i;
const ownInstrument = String.raw`(?:your\s+)?(?:bank\s+)?(?:a\s*\/\s*c|acct|acc|account|card)\b`;
const incomingParty = new RegExp(String.raw`\bfrom\s+(?!${ownInstrument})(.+)`, 'i');
const outgoingParty = new RegExp(String.raw`\b(?:to|towards)\s+(?!${ownInstrument})(.+)|\bat\s+(?!\d{1,2}:|\d{4}-)(.+)`, 'i');
const merchantEnd = /\s+(?:on|via|using|with|in [\w -]+ at (?=\d)|from (?:your )?(?:bank )?(?:a\s*\/\s*c|acct|acc|account)|UPI|Ref(?:erence)?(?:\s*(?:no|number|id))?|RRN|Txn|Avl|Balance|VPA)\b|[;,()]|\.(?=\s|$)/i;

export function merchantKey(merchant) {
  return merchant.trim().toLowerCase().replace(/\s+/g, ' ');
}

function guessCategory(merchant) {
  if (/zomato|swiggy|restaurant|cafe|food/i.test(merchant)) return 'Food';
  if (/uber|ola\b|rapido|metro|irctc|fuel/i.test(merchant)) return 'Transport';
  if (/amazon|flipkart|myntra|mart/i.test(merchant)) return 'Shopping';
  if (/electric|airtel|jio\b|broadband|water bill/i.test(merchant)) return 'Bills';
  if (/pharma|hospital|clinic|medical/i.test(merchant)) return 'Health';
  return 'Other';
}

function messageDate(text, fallback) {
  const numeric = text.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})\b/);
  const named = text.match(/\b(\d{1,2})[- ]?([A-Za-z]{3})[- ]?(\d{4}|\d{2})\b/);
  const iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (!numeric && !named && !iso) return fallback;
  const months = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
  const [day, month, year] = iso ? [iso[3], iso[2], iso[1]] : numeric
    ? numeric.slice(1) : [named[1], months.indexOf(named[2].toLowerCase()) + 1, named[3]];
  const date = new Date(Date.UTC(Number(year) + (String(year).length === 2 ? 2000 : 0), Number(month) - 1, Number(day), 6, 30));
  return date.getUTCDate() === Number(day) && date.getUTCMonth() === Number(month) - 1 ? date : fallback;
}

export function parsePaymentAlert(raw, receivedAt = Date.now(), categories = {}) {
  if (typeof raw !== 'string') return null;
  const text = raw.replace(/(?:\\[nr]|\s)+/g, ' ').trim();
  if (suspiciousLink.test(text)) return null;
  const receipt = text.split(disputeFooter, 1)[0];
  if (rejected.test(receipt) || nonTransactionNotice.test(receipt) || incompleteBankMovement.test(receipt)) return null;
  const transaction = receipt.split(balanceOrLimit, 1)[0];
  const isUpi = upiMarker.test(text);
  const hasBankAccount = bankAccount.test(transaction);
  const isCard = paymentCard.test(transaction);
  const isWallet = wallet.test(transaction);
  const isAppReceipt = appReceipt.test(transaction);
  if (!isUpi && !hasBankAccount && !isCard && !transferRail.test(transaction) &&
    !isWallet && !isAppReceipt) return null;

  const unmarkedAmount = isUpi && hasBankAccount ? transaction.match(unmarkedUpiAmount) : null;
  const prefixed = transaction.match(prefixedAmount);
  const suffixed = transaction.match(suffixedAmount);
  // In "A/c 1234 INR 250", INR belongs to the amount after it.
  const currencyAmount = suffixed && (!prefixed || suffixed.index + suffixed[0].length <= prefixed.index)
    ? suffixed : prefixed;
  const amountMatch = unmarkedAmount || currencyAmount;
  if (!amountMatch) return null;
  const before = transaction.slice(0, amountMatch.index);
  const amount = Number((unmarkedAmount?.[2] ?? currencyAmount[1]).replaceAll(',', ''));
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const afterAmount = transaction.slice(amountMatch.index + amountMatch[0].length);
  const confirmedDirection = (isUpi || isAppReceipt) && paymentConfirmed.test(transaction)
    ? outgoingParty.test(transaction) ? 'paid' : incomingParty.test(transaction) ? 'received' : null
    : null;
  const direction = unmarkedAmount?.[1] || before.match(directionBeforeAmount)?.[1] ||
    afterAmount.match(directionAfterAmount)?.[1] || transaction.match(movement)?.[1] || confirmedDirection ||
    (isCard && cardActivity.test(transaction) ? 'spent' : null);
  if (!direction) return null;
  const type = incomeMovement.test(direction) ? 'income' : 'expense';
  if (type === 'income' && ((isWallet && (!hasBankAccount || walletRecipient.test(transaction))) ||
    (isCard && !isUpi && !hasBankAccount))) return null;
  const expenseTitle = /^withdrawn$/i.test(direction) ? 'ATM withdrawal' : isCard ? 'Card purchase' : 'Bank debit';
  const fallbackTitle = isUpi ? 'UPI transaction' : type === 'expense' ? expenseTitle
    : /\bsalary\b/i.test(transaction) ? 'Salary' : 'Bank credit';
  const tail = afterAmount.replace(/^\s*(?:debited|credited|charged|withdrawn)\s+(?:to|from)\s+(?:your\s+)?(?:bank\s+)?(?:a\s*\/\s*c|acct|acc|account)\s*[\w*.-]*/i, '');
  const upiDetails = transaction.match(slashUpi);
  const party = type === 'income' ? incomingParty : outgoingParty;
  const counterparty = tail.match(party) ?? before.match(party);
  const merchant = (upiDetails?.[2] || counterparty?.[1] || counterparty?.[2] ||
    tail.match(/\b(?:VPA|Info)\s*[:/-]?\s*(.+)/i)?.[1] ||
    (isCard && tail.match(/^\s*\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}\s+\d{1,2}:\d{2}(?::\d{2})?\s+(.+)/)?.[1]) || '')
    .replace(/^VPA\s*[:/-]?\s*/i, '')
    .split(merchantEnd, 1)[0]
    .replace(/[\s:-]+$/, '')
    .trim()
    .slice(0, 80) || fallbackTitle;
  const upiRefId = isUpi ? upiDetails?.[1] || receipt.match(reference)?.[1] || null : null;
  const time = new Date(receivedAt);
  const fallback = Number.isFinite(time.getTime()) ? time : new Date();
  const timestamp = messageDate(transaction, fallback);
  const remembered = categories[merchantKey(merchant)];
  return {
    title: merchant,
    amount,
    type,
    category: REVIEW_CATEGORIES.includes(remembered) ? remembered : guessCategory(merchant),
    upiRefId,
    createdAt: timestamp.toISOString(),
    ...(isUpi && {
      rawSmsSnippet: text.replace(/[\w.+-]+@[\w.-]+/g, '[UPI address]').replace(/\d+/g, '•').slice(0, 180),
    }),
  };
}

export function captureKey(item, alert) {
  if (item.upiRefId) return item.upiRefId;
  // Identical inbox messages can describe separate payments received at different times.
  const body = merchantKey(alert.body);
  let hash = 2166136261;
  for (const char of body) hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
  return `receipt-${alert.timestamp ?? 'paste'}-${(hash >>> 0).toString(36)}`;
}
