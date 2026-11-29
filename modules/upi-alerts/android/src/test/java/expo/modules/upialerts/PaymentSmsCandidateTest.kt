package expo.modules.upialerts

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class PaymentSmsCandidateTest {
  @Test
  fun passesBankAndPaymentReceiptsAcrossDifferentWordings() {
    val receipts = mapOf(
      "SBI amount without currency" to "Dear UPI user A/C X4321 debited by 190.00 on date 29Nov26 trf to TEST SHOP",
      "Axis slash reference" to "Debit INR 90.00 A/c XX1234. Info- UPI/P2M/600000000003/TEST SHOP",
      "HDFC card purchase" to "Rs.180.00 spent on HDFC Bank Card X4321 at TEST SHOP",
      "card charge" to "Your debit card X4321 was charged INR 750.00",
      "ATM withdrawal" to "Rs.2,000 withdrawn from ATM STATION ROAD",
      "Union Bank colon amount" to "A/c X4321 debited for Rs:50.00",
      "currency after the amount" to "Account X4321 was debited by 210.25 INR",
      "multiline transfer" to "Sent Rs.60.00\nFrom A/C XX1234\nTo TEST CAFE",
      "deposit" to "INR 40.00 deposited in A/c X4321",
      "transfer without account wording" to "IMPS received 750.00 INR from TEST COMPANY",
      "wallet debit" to "Rs 500.00 debited from Paytm wallet",
      "payment app receipt" to "PhonePe: Payment successful. ₹125.00 to TEST SHOP",
      "GPay notification" to "Google Pay: You paid ₹99 to TEST SHOP",
      "dispute instructions" to "A/c X4321 debited INR 650. If not you, call to report a failed dispute."
    )

    for ((format, body) in receipts) {
      assertTrue(format, PaymentSmsCandidate.matches(body))
    }
  }

  @Test
  fun skipsAuthenticationMessagesBeforeBufferingTheirBody() {
    assertFalse(PaymentSmsCandidate.matches("OTP 123456 for your bank card payment of INR 90.00"))
    assertFalse(PaymentSmsCandidate.matches("Your one-time password is 123456 for Rs.50 on UPI"))
    assertFalse(PaymentSmsCandidate.matches("Verification code 123456 for UPI payment of ₹90"))
  }

  @Test
  fun skipsMessagesWithoutPaymentContextOrAnAmount() {
    assertFalse(PaymentSmsCandidate.matches("Your card ending 1234 has been activated"))
    assertFalse(PaymentSmsCandidate.matches("The restaurant bill is Rs. 450"))
  }
}
