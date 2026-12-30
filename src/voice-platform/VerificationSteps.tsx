import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useVerifyContactMutation } from "../store/authApi";
import { VPButton, field, muted, panel } from "./ui";

type Channel = "EMAIL" | "PHONE";
export function VerificationSteps() {
  const { user, updateVerification } = useAuth();
  const [verify, request] = useVerifyContactMutation();
  const [message, setMessage] = useState("");
  if (!user || user.tenantStatus !== "PENDING_VERIFICATION") return null;

  async function submit(channel: Channel, code?: string) {
    setMessage("");
    try {
      const result = await verify({channel, code}).unwrap();
      updateVerification(result);
      if (!code) setMessage(channel === "EMAIL" ? "Email code sent." : "Text message sent.");
      else if (channel === "EMAIL" ? !result.emailVerified : !result.phoneVerified) {
        setMessage("Code invalid or expired. Check the code or request a new one.");
      }
    } catch (err) {
      const error = err as {status?: number; data?: {detail?: string}};
      setMessage(error.status === 429 ? "Wait one minute before resending." :
        error.data?.detail || "Verification is temporarily unavailable.");
    }
  }

  return <section className={panel + " space-y-4 p-5"}>
    <h2 className="text-xl font-semibold">Verify your organisation</h2>
    <p className={muted}>Verify your email and phone to submit your organisation for review and unlock the $10 allowance after approval.</p>
    {(["EMAIL", "PHONE"] as const).map(channel => {
      const email = channel === "EMAIL";
      const label = email ? "Email" : "Phone";
      const done = email ? user.emailVerified : user.phoneVerified;
      return <form key={channel} className="flex flex-wrap items-end gap-3" onSubmit={event => {
        event.preventDefault();
        const code = String(new FormData(event.currentTarget).get("code"));
        void submit(channel, code);
      }}>
        <p className="w-full font-medium">{email ? "1" : "2"}. {label} {done && "verified"}</p>
        {!done && <>
          <VPButton variant="secondary" type="button" disabled={request.isLoading} onClick={() => void submit(channel)}>Send {label.toLowerCase()} code</VPButton>
          <label className="text-sm">{label} code
            <input name="code" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{4,10}" required className={field + " mt-1 w-36"}/>
          </label>
          <VPButton type="submit" disabled={request.isLoading}>Verify {label.toLowerCase()}</VPButton>
        </>}
      </form>;
    })}
    {message && <p role="status">{message}</p>}
  </section>;
}
