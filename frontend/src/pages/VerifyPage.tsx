import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { authApi } from "../api/endpoints";
import { AuthShell } from "../components/AuthShell";
import { Spinner } from "../components/Spinner";

type State = "loading" | "success" | "error";

export function VerifyPage() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [state, setState] = useState<State>("loading");
  const [message, setMessage] = useState("");
  const ran = useRef(false);

  useEffect(() => {
    // Guard against React StrictMode double-invoke consuming a single-use token twice.
    if (ran.current) return;
    ran.current = true;

    if (!token) {
      setState("error");
      setMessage("This verification link is missing its token.");
      return;
    }
    authApi
      .verify(token)
      .then((res) => {
        setState("success");
        setMessage(res.message);
      })
      .catch((err) => {
        setState("error");
        setMessage(err?.message ?? "Verification failed.");
      });
  }, [token]);

  return (
    <AuthShell title="Email verification">
      {state === "loading" && (
        <div className="flex justify-center py-4">
          <Spinner label="Verifying your email…" />
        </div>
      )}

      {state === "success" && (
        <div className="space-y-4 text-center">
          <div className="text-4xl">✅</div>
          <p className="text-sm text-slate-300">{message}</p>
          <Link to="/login" className="btn-primary w-full">
            Go to login
          </Link>
        </div>
      )}

      {state === "error" && (
        <div className="space-y-4 text-center">
          <div className="text-4xl">⚠️</div>
          <p className="text-sm text-red-300">{message}</p>
          <div className="space-y-2">
            <Link to="/resend" className="btn-primary w-full">
              Request a new verification email
            </Link>
            <Link to="/login" className="btn-ghost w-full">
              Back to login
            </Link>
          </div>
        </div>
      )}
    </AuthShell>
  );
}
