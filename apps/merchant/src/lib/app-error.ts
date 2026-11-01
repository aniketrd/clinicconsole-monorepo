export class AppError extends Error {
  constructor(
    readonly code: string,
    readonly detail: string | null = null,
    readonly isNetwork = false,
  ) {
    super(code);
    this.name = "AppError";
  }
}
