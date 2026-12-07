// An error whose message is safe to show to the person using the app.
export class HttpError extends Error {
  // code lets the website show its own translated message.
  constructor(readonly status: number, message: string, readonly code?: string) {
    super(message);
  }
}
