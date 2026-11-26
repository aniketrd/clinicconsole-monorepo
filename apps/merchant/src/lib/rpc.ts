import type { Database } from "@clinicconsole/db-types";

import { AppError } from "@/lib/app-error";
import { supabase } from "@/lib/supabase";

type Functions = Database["public"]["Functions"];

const CODE_PATTERN = /^[a-z_]+(:[a-z0-9_]+)?$/;
const STATEMENT_TIMEOUT = "57014";

// The database raises its codes as the error message, so they arrive unchanged.
function toAppError(error: { message: string; details: string | null; code: string }, status: number) {
  if (status === 0) return new AppError("network", null, true);
  if (error.code === STATEMENT_TIMEOUT) return new AppError("busy");
  if (CODE_PATTERN.test(error.message)) return new AppError(error.message, error.details || null);
  return new AppError("unknown");
}

export async function callRpc<Name extends keyof Functions & string>(
  name: Name,
  args?: Functions[Name]["Args"],
): Promise<Functions[Name]["Returns"]> {
  const { data, error, status } = await supabase.rpc(name, args as never);
  if (error) throw toAppError(error, status);
  return data as Functions[Name]["Returns"];
}
