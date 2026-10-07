/**
 * Generated drafts sometimes contain bracketed placeholders. Replace them with real values
 * where we know them, otherwise with neutral wording.
 */
export function fillPlaceholders(str, { customerName } = {}) {
  if (!str) return "";
  const first = customerName ? customerName.trim().split(/\s+/)[0] : null;
  return str
    .replace(/\[(?:Your |My |Our |The )?(?:Company|Telecom|Organization|Brand)(?: Name)?\]/gi, "Neural Nexus Telecom")
    .replace(/\[(?:Your |My |Rep |Representative )?(?:Name|Sender|Agent|Title)\]/gi, "your account representative")
    .replace(/\[Customer's Name\]/gi, first ? `${first}'s` : "Customer's")
    .replace(/\[(?:Customer|Customer Name)\]/gi, first || "Customer");
}
