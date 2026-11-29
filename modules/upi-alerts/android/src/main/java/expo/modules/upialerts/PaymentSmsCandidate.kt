package expo.modules.upialerts

internal object PaymentSmsCandidate {
  private val codeMessage = Regex("""\b(?:otp|one.time password|verification code)\b""", RegexOption.IGNORE_CASE)
  private val paymentContext = Regex(
    """\b(?:a\s*/\s*c(?:no)?|acct|acc|account|card|wallet|upi|vpa|rrn|gpay|google\s+pay|neft|imps|rtgs|nach|ecs|atm|phonepe|paytm|bhim|amazon\s+pay)\b""",
    RegexOption.IGNORE_CASE
  )
  private val rupeeAmount = Regex(
    """(?:₹|\b(?:inr|rs)\.?)\s*[:=]?\s*\d|\d\s*(?:₹|(?:inr|rs)(?!\w))""",
    RegexOption.IGNORE_CASE
  )
  private val unmarkedMovement = Regex("""\b(?:debited|credited)\s+by\s+\d""", RegexOption.IGNORE_CASE)

  // Keep this intake filter broad. The shared parser decides which candidates are completed transactions.
  fun matches(body: String): Boolean =
    !codeMessage.containsMatchIn(body) && paymentContext.containsMatchIn(body) &&
      (rupeeAmount.containsMatchIn(body) || unmarkedMovement.containsMatchIn(body))
}
