import { useEffect, useState } from "react";

export type QueryResult<T> =
  | { status: "loading"; data: undefined; error: undefined }
  | { status: "ready"; data: T; error: undefined }
  | { status: "error"; data: undefined; error: Error };

export function useOsdkQuery<T>(
  query: () => Promise<T>,
  deps: ReadonlyArray<unknown>,
): QueryResult<T> {
  const [result, setResult] = useState<QueryResult<T>>({
    status: "loading",
    data: undefined,
    error: undefined,
  });

  useEffect(() => {
    let cancelled = false;
    setResult({ status: "loading", data: undefined, error: undefined });

    query().then(
      (data) => {
        if (cancelled) {
          return;
        }

        setResult({ status: "ready", data, error: undefined });
      },
      (error: unknown) => {
        if (cancelled) {
          return;
        }

        setResult({
          status: "error",
          data: undefined,
          error: error instanceof Error ? error : new Error(String(error)),
        });
      },
    );

    return () => {
      cancelled = true;
    };
  }, deps);

  return result;
}
