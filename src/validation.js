/**
 * Validate a contact form submission.
 * Deliberate QA bug: currently allows empty or whitespace-only emails through.
 */
export function validateContact(payload) {
  const errors = [];
  if (!payload || typeof payload !== "object") {
    return { valid: false, errors: ["Payload must be an object"] };
  }

  const name = typeof payload.name === "string" ? payload.name.trim() : "";
  const message = typeof payload.message === "string" ? payload.message.trim() : "";

  if (!name) {
    errors.push("Name is required");
  }
  if (!message) {
    errors.push("Message is required");
  }

  // Note: email validation is intentionally missing / buggy for QA testing.
  return { valid: errors.length === 0, errors };
}
