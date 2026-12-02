// Error that has a translation key instead of a ready text.
// The component translates it with t(message) or t([message, params]).
export class AppError extends Error {
  constructor(key, params) {
    super(key);
    this.params = params;
  }
}

// What we show to the user: a key, [key, params] or just a plain text (for unknown errors)
export function errorMessage(err) {
  return err.params ? [err.message, err.params] : err.message;
}

// validation returns a key or [key, params]; this makes an AppError from it
export function toAppError(validationError) {
  const [key, params] = Array.isArray(validationError) ? validationError : [validationError];
  return new AppError(key, params);
}
