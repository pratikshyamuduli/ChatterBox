import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client.js";

const SLOW_AFTER_MS = 4000;

// status: "checking" -> "waking" (after 4 seconds) -> "ok" | "no-database" | "error"
export function useHealth() {
  const [status, setStatus] = useState("checking");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const slowTimer = setTimeout(() => setStatus("waking"), SLOW_AFTER_MS);

    api
      .get("/health", { signal: controller.signal })
      .then(({ data }) => {
        // A wrong VITE_API_URL can return a web page with status 200, so check the body too.
        if (data?.status !== "ok") setStatus("error");
        else setStatus(data.database === "connected" ? "ok" : "no-database");
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("error");
      })
      .finally(() => clearTimeout(slowTimer));

    // Runs when the page closes: stop waiting for an answer nobody will see.
    return () => {
      clearTimeout(slowTimer);
      controller.abort();
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setStatus("checking");
    setAttempt((n) => n + 1);
  }, []);

  return { status, retry };
}
