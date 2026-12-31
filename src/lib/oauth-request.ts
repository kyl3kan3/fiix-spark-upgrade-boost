/** Bound the wait without replaying a consent decision that may already have succeeded. */
export async function oauthRequest<T>(request: Promise<T>, timeoutMs = 15000): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  try {
    return await Promise.race([
      request,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("The connection request took too long. Reload the request to check its status, or start a new connection from your AI client.")), timeoutMs);
      }),
    ]);
  } finally {
    clearTimeout(timer!);
  }
}