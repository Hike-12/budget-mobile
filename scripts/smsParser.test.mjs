import assert from 'node:assert/strict';
import { test } from 'node:test';
import { captureKey, parsePaymentAlert } from '../utils/smsParser.js';

const time = Date.parse('2026-11-24T08:54:00Z');
const fixtures = [
  ['HDFC', 'Rs.1,245.50 debited from HDFC Bank A/c XX1234 to Zomato on 24-11-26. UPI Ref No 628412345601', 1245.5, 'expense', 'Zomato'],
  ['ICICI', 'INR 350.00 debited from ICICI Bank A/c XX1144 to Apollo Pharmacy on 24-Nov-26. UPI Ref: 628412345602', 350, 'expense', 'Apollo Pharmacy'],
  ['SBI', 'Dear UPI user, A/c X123 debited by  Rs.210.00 on 24Nov26. Info: IRCTC. Ref No 628412345603', 210, 'expense', 'IRCTC'],
  ['Axis', 'INR 700 credited to Axis Bank A/c XX9911 from Rahul on 24/11/2026 via UPI. RRN: 628412345604', 700, 'income', 'Rahul'],
  ['Kotak', 'Paid ₹75 to Metro via UPI from Kotak account ending 1234. UPI Ref 628412345605', 75, 'expense', 'Metro'],
  ['Yes Bank', 'Yes Bank A/c X1234 credited INR 950 via UPI from Meera. Ref 628412345606', 950, 'income', 'Meera'],
  ['IDFC', 'Rs 129 debited from IDFC FIRST Bank A/c XX1122 at Cafe Coffee Day on 24-11-26. UPI Ref 628412345607', 129, 'expense', 'Cafe Coffee Day'],
  ['Paytm', 'Received ₹500 from Akash via UPI in Paytm Payments Bank. UPI RRN 628412345608', 500, 'income', 'Akash'],
  ['GPay', 'Google Pay: You sent ₹299 to Swiggy. UPI transaction ID: 628412345609', 299, 'expense', 'Swiggy'],
];
for (const [index, [bank, message, amount, type, title]] of fixtures.entries()) {
  test(bank, () => {
    const item = parsePaymentAlert(message, time);
    assert.deepEqual([item.amount, item.type, item.title], [amount, type, title]);
    assert.equal(item.upiRefId, String(628412345601 + index));
    assert.ok(item.createdAt.startsWith('2026-11-24'));
    assert.ok(!item.rawSmsSnippet.includes(item.upiRefId));
  });
}
test('SBI UPI debit without a currency marker and with a joined reference label', () => {
  const message = 'Dear UPI user A/C X4321 debited by 190.00 on date 29Nov26 trf to EXAMPLESTORE Refno 628412345610 If not u? call your bank-SBI';
  const item = parsePaymentAlert(message, time);
  assert.deepEqual([item?.amount, item?.type, item?.title], [190, 'expense', 'EXAMPLESTORE']);
  assert.equal(item.createdAt, '2026-11-29T06:30:00.000Z');
  assert.equal(captureKey(item, { body: message, timestamp: time }), '628412345610');
  assert.equal(parsePaymentAlert(`${message} Bal INR 900.00`, time)?.amount, 190);
});

const expandedFormats = [
  ['SBI UPI with one decimal', 'Dear UPI user A/C X0001 debited by 44.5 on 03Dec26 trf to CORNER CAFE Refno 600000000001. If not u? Call your bank.',
    44.5, 'expense', 'CORNER CAFE', '600000000001'],
  ['SBI debit by transfer', 'Your A/C XX0002 has a debit by transfer of Rs 110.50 on 03/12/26. Avl Bal Rs 2,400.00.',
    110.5, 'expense', 'Bank debit', null],
  ['Axis slash-delimited UPI', 'Debit INR 90.00 A/c no. XX0003 on 03-12-26. Info- UPI/P2M/600000000003/BOOK SHOP. Avl Bal- INR 6,000.00',
    90, 'expense', 'BOOK SHOP', '600000000003'],
  ['ICICI with recipient credit wording', 'ICICI Acct XX0004 debited for Rs 72.00 on 03-Dec-26 to SAMPLE SHOP; SAMPLE SHOP credited. UPI Refno 600000000004.',
    72, 'expense', 'SAMPLE SHOP', '600000000004'],
  ['HDFC multiline transfer', 'Sent Rs.60.00\nFrom A/C XX0005\nTo TEST CAFE\nOn 03/12/26\nRef 600000000005\nNot You? Report it to your bank.',
    60, 'expense', 'TEST CAFE', null],
  ['HDFC card with purchase time', 'INR 1,250.50 spent on HDFC Bank CREDIT Card ending 0006 at CORNER STORE on 2026-12-03:18:20:00. Avl Limit INR 50,000.',
    1250.5, 'expense', 'CORNER STORE', null],
  ['Card purchase with location', 'Thank you for using your bank debit card ending 0007 for Rs.80.00 towards SAMPLE STORE in Mumbai at 2026-12-03 18:40:00.',
    80, 'expense', 'SAMPLE STORE', null],
  ['Axis card with merchant after timestamp', 'Spent Card no. XX0008 INR 40.00 03-12-26 18:40:00 TEST MARKET Avl Lmt INR 5,000.',
    40, 'expense', 'TEST MARKET', null],
  ['Canara ATM withdrawal', 'Rs. 1,500 withdrawn from A/c XX0009 at ATM STATION ROAD on 03.12.2026. Available balance: Rs. 2,430.00.',
    1500, 'expense', 'ATM STATION ROAD', null],
  ['ATM withdrawal using only a debit card', 'Rs. 2,500 withdrawn from ATM on 03/12/26 using debit card ending 0010. Available balance: Rs. 11,000.00.',
    2500, 'expense', 'ATM withdrawal', null],
  ['Union Bank amount with colon', 'A/c *0011 debited for Rs:250.00 on 03-12-26 at LOCAL SHOP. Avl Bal Rs:600.00.',
    250, 'expense', 'LOCAL SHOP', null],
  ['Account number immediately before INR', 'A/c 0012 INR 840.00 debited on 03/12/26 to EXAMPLE STORE.',
    840, 'expense', 'EXAMPLE STORE', null],
  ['Currency written after the amount', 'Your account XX0013 was debited by 2,100.25 INR on 03/12/2026 to SAMPLE TRADER. Fee INR 10.00.',
    2100.25, 'expense', 'SAMPLE TRADER', null],
  ['Cash deposit', 'INR 1,20,000.00 deposited in Account XX0014 from EXAMPLE EMPLOYER on 03-Dec-26. Available balance: INR 1,90,000.',
    120000, 'income', 'EXAMPLE EMPLOYER', null],
  ['Bank credit with merchant from wallet', 'Account XX0015 credited INR 200.00 from Paytm wallet on 03Dec2026.',
    200, 'income', 'Paytm wallet', null],
  ['Bank credit for refund', 'Rs 245.00 credited to A/c XX0016 on 03-Dec-26 towards refund from TEST STORE.',
    245, 'income', 'TEST STORE', null],
  ['PhonePe payment receipt', 'Bill of Rs 360.00 paid to TEST ELECTRIC via PhonePe on 03/12/26. Txn ID: TEST-0017',
    360, 'expense', 'TEST ELECTRIC', null],
  ['Paytm wallet debit', 'Rs 500.00 debited from Paytm wallet at TEST MART on 03/12/26. Wallet balance Rs 1,500.',
    500, 'expense', 'TEST MART', null],
  ['App receipt with success wording', 'PhonePe: Payment successful. ₹125.00 to TEST PHARMACY on 03/12/26 via UPI. UPI RRN 600000000019.',
    125, 'expense', 'TEST PHARMACY', '600000000019'],
];

for (const [name, message, amount, type, title, reference] of expandedFormats) {
  test(name, () => {
    const item = parsePaymentAlert(message, time);
    assert.deepEqual([item?.amount, item?.type, item?.title, item?.upiRefId], [amount, type, title, reference]);
    assert.equal(item.createdAt, '2026-12-03T06:30:00.000Z');
  });
}

for (const message of [
  'OTP 123456 for UPI payment of INR 200 to Zomato',
  'GPay payment failed. INR 700 was not debited',
  'Credit card bill payment due Rs. 800. Pay with UPI',
  'GPay payment requested for ₹100',
  'Win prizes when you paid ₹499 on UPI',
  'UPI payment declined. INR 15 debited',
  'A/c XX1234 will be credited with INR 2500 on 27-Nov-26',
  'A/c XX1234 not debited INR 250. Bal INR 11000.',
  'A/c XX1234 Bal Rs 250.00 after the last debit.',
  'Account XX1234: Pay your EMI of INR 500 on 27-Nov-26.',
  'Dear UPI user A/c X4321 was not debited by 190.00 on 29Nov26.',
  'Dear UPI user A/c X4321 debited by 628412345610 on 29Nov26.',
  'You have spent Rs 20,000 on your card this month. See your spend analysis.',
  'Your payment of Rs 600 has been credited to your bank credit card ending 1234.',
  'Your HDFC credit card statement generated. Total amount due Rs 700.',
  'UPI mandate has been created for INR 800. Funds blocked from A/c XX1234.',
  'An upcoming debit of INR 899 is scheduled for A/c XX1234.',
  'Cheque of INR 7,000 deposited in A/c XX1234 has been returned unpaid.',
  'UPI transfer of INR 50 pending approval at TEST STORE.',
  'Your bank card available credit limit is now INR 50,000.',
  'Save Rs 200 using your Visa card today at EXAMPLE STORE.',
  'I paid you ₹500 for dinner via PhonePe!',
  'Rs 500 received in your Paytm wallet from A/c XX1234.',
  'Account debited INR 600. If not you, click example.invalid to block.',
  'A/c XX1234 debited by -500 INR to EXAMPLE STORE.',
  'Your order of Rs 300 was paid at EXAMPLE STORE. Txn ID: ORDER123.',
]) test(message, () => assert.equal(parsePaymentAlert(message, time), null));

for (const [name, message, type, amount, title] of [
  ['Union Bank Dr', 'Union Bank of India A/c*4321 Dr Rs12.00 on 25-11-26 10:46 by MB 111111222222 Fv.CMP P, Bal Rs912.34 Not U?Call your bank.', 'expense', 12, 'Bank debit'],
  ['Union Bank Cr salary', 'Union Bank of India A/c*4321 Cr Rs52,000.00 on 25-11-26 10:46 by NEFT SALARY, Bal Rs72,345.67', 'income', 52000, 'Salary'],
  ['NEFT credit', 'INR 2,000.50 credited to A/c XX1234 from Example Co via NEFT. Available balance: INR 3200.', 'income', 2000.5, 'Example Co'],
  ['ATM debit', 'Account debited INR 250 at ATM', 'expense', 250, 'ATM'],
  ['UPI debit abbreviated by the bank', 'A/c XX1234 Dr Rs75.00 to Metro via UPI. RRN: 111111222222', 'expense', 75, 'Metro'],
]) {
  test(name, () => {
    const item = parsePaymentAlert(message, time);
    assert.deepEqual([item?.type, item?.amount, item?.title], [type, amount, title]);
    if (!message.includes('UPI')) {
      assert.equal(item.upiRefId, null);
      assert.equal(item.rawSmsSnippet, undefined);
    }
  });
}

test('remembered category and receipt timestamp', () => {
  const item = parsePaymentAlert('Google Pay: You paid ₹300 to Zomato.', time, { zomato: 'Personal' });
  assert.equal(item.category, 'personal');
  assert.equal(item.createdAt, new Date(time).toISOString());
});

test('SMS categories fall back to Miscellaneous for legacy and uncategorized payments', () => {
  const message = 'Google Pay: You paid ₹300 to Zomato.';
  assert.equal(parsePaymentAlert(message, time, { zomato: 'Food' }).category, 'miscellaneous');
  assert.equal(parsePaymentAlert(message, time).category, 'miscellaneous');
});

test('an inbox rescan keeps the same identity without collapsing separate receipts', () => {
  const alert = { body: 'Google Pay: You paid ₹40 to Cafe.', timestamp: time };
  const item = parsePaymentAlert(alert.body, alert.timestamp);
  assert.equal(captureKey(item, alert), captureKey(item, { ...alert }));
  assert.notEqual(captureKey(item, alert), captureKey(item, { ...alert, timestamp: time + 60_000 }));
});

test('a reference identifies the same payment in an SMS and a GPay notification', () => {
  const sms = { body: fixtures[0][1], timestamp: time };
  const notification = { body: 'Google Pay: You paid ₹1,245.50 to Zomato. Ref: 628412345601' };
  assert.equal(captureKey(parsePaymentAlert(sms.body, time), sms),
    captureKey(parsePaymentAlert(notification.body, time), notification));
});

test('a slash-delimited UPI reference also matches a GPay notification', () => {
  const sms = { body: expandedFormats[2][1], timestamp: time };
  const notification = { body: 'Google Pay: You paid ₹90 to BOOK SHOP. UPI Ref: 600000000003' };
  assert.equal(captureKey(parsePaymentAlert(sms.body, time), sms),
    captureKey(parsePaymentAlert(notification.body, time), notification));
});
