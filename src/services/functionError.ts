import { FunctionsHttpError } from "@supabase/supabase-js";

/** Swaps the library's "non-2xx status" message for the reason the function gave, such as a daily limit. */
export const functionError = async (error: Error): Promise<Error> => {
  const body = error instanceof FunctionsHttpError ? await error.context.json().catch(() => null) : null;
  return body?.error ? new Error(body.error) : error;
};
