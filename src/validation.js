const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validate a contact form submission.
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

  const email = typeof payload.email === "string" ? payload.email.trim() : "";
  if (!email) {
    errors.push("Email is required");
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.push("Email is invalid");
  }

  return { valid: errors.length === 0, errors };
}
