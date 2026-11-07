import { isAuthRetryableFetchError, type AuthError } from "@supabase/supabase-js";

// Supabase Auth errors (sign-in, sign-up) as translation keys.
export function authErrorKey(error: AuthError): string {
  if (isAuthRetryableFetchError(error)) return "errors.network";
  switch (error.code) {
    case "invalid_credentials":
      return "signIn.invalidCredentials";
    case "email_not_confirmed":
      return "signIn.emailNotConfirmed";
    case "user_already_exists":
    case "email_exists":
      return "register.accountExists";
    case "weak_password":
      return "register.passwordRule";
    case "email_address_invalid":
      return "errors.invalid_email";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "errors.rate_limited";
    default:
      return "errors.unknown";
  }
}
