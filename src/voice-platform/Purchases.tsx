import { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, CheckCircle2, Clock3, CircleAlert } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { authServiceConfigured } from "../lib/authApiConfig";
import { allowedOrigins, checkoutAttempt, checkoutError, finishAttempt, hostedUrl, validPurchaseId } from "../lib/checkout";
import { formatWalletAmount } from "../lib/walletMoney";
import { getWorkspaceAccess } from "../lib/workspaceAccess";
import { authApi } from "../store/authApi";
import type { Plan } from "../store/planApi";
import {
  useAdminPurchasesQuery, useCreateCheckoutMutation, usePurchaseQuery, usePurchasesQuery,
  type Checkout, type Purchase, type PurchaseStatus,
} from "../store/purchaseApi";
import { useWalletBalanceQuery } from "../store/walletApi";
import { kicker, muted, panel, VPButton } from "./ui";
import { VpDataError } from "./VpDataError";

const origins = allowedOrigins(import.meta.env.VITE_CHECKOUT_ORIGINS ?? "");
export const checkoutEnabled = authServiceConfigured() && origins.length > 0;

const statusText: Record<PurchaseStatus, string> = {
  PENDING: "Awaiting payment confirmation",
  PROCESSING: "Processing your payment",
  COMPLETED: "Wallet credited",
  FAILED: "Payment failed",
  CANCELLED: "Purchase cancelled",
  EXPIRED: "Checkout expired",
};

function pending(status: PurchaseStatus) {
  return status === "PENDING" || status === "PROCESSING";
}

function Total({ purchase }: { purchase: Purchase }) {
  const { currency, totalMinor } = purchase;
  if (!currency || totalMinor == null) return null;
  const money = (amount: number) => formatWalletAmount(amount, currency);
  return <div className="space-y-2 border-t border-[#dfe6e9] pt-3">
    {purchase.taxMinor != null && <p className={muted}>Tax {money(purchase.taxMinor)}</p>}
    {purchase.feeMinor != null && <p className={muted}>Fees {money(purchase.feeMinor)}</p>}
    <p className="flex flex-wrap justify-between gap-2 font-semibold">Total <span>{money(totalMinor)}</span></p>
  </div>;
}

export function CheckoutButton({ plan, refresh }: { plan: Plan; refresh: () => void }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [create, request] = useCreateCheckoutMutation();
  const [error, setError] = useState("");
  const [changed, setChanged] = useState(false);
  const [checkout, setCheckout] = useState<Checkout>();
  const submitting = useRef(false);
  const active = !!user?.tenantId && user.role === "tenant_admin" && user.tenantStatus === "ACTIVE";
  const wallet = useWalletBalanceQuery(undefined, { skip: !active });
  if (!checkoutEnabled) return <p className={muted}>Online checkout is unavailable. Contact your administrator to add funds.</p>;
  const access = getWorkspaceAccess(user);
  if (access.level !== "full") return <p role="alert">{access.message}</p>;
  if (!active || !wallet.currentData || wallet.isError) return <p role="alert">A verified wallet is required for checkout.</p>;
  if (!wallet.currentData.enabled) return <p role="alert">Wallet funding is paused.</p>;
  if (wallet.currentData.currency !== plan.currency) return <p role="alert">Plan currency differs from your wallet currency.</p>;

  async function start() {
    if (!user?.tenantId || submitting.current || changed) return;
    submitting.current = true;
    setError("");
    try {
      const intent = checkoutAttempt(sessionStorage, user.tenantId + ":" + user.id, plan.id, plan.version);
      const result = await create({idempotencyKey: intent.idempotencyKey, body: intent.body}).unwrap();
      if (!validPurchaseId(result.purchaseId) || !Object.hasOwn(statusText, result.status) ||
          result.currency !== plan.currency ||
          result.walletCreditMinor !== plan.walletCreditMinor ||
          !Number.isSafeInteger(result.totalMinor) || result.totalMinor <= 0) {
        setError("Checkout terms could not be verified. Review the plan again.");
        return;
      }
      intent.remember(result.purchaseId);
      if (result.status !== "PENDING") {
        navigate(`/plan/return/${result.purchaseId}`);
        return;
      }
      if (!hostedUrl(result.checkoutUrl, origins) || !(Date.parse(result.expiresAt) > Date.now())) {
        setError("This checkout link is invalid or expired. Check Purchases before trying again.");
        return;
      }
      setCheckout(result);
    } catch (err) {
      const conflict = (err as {status?: number}).status === 409;
      setChanged(conflict);
      setError(conflict ? "The plan or checkout changed. Review the latest terms before continuing."
        : err instanceof DOMException ? "Allow session storage to protect checkout retries." : checkoutError(err));
    } finally {
      submitting.current = false;
    }
  }

  function continueToPayment() {
    if (!checkout || submitting.current) return;
    const destination = hostedUrl(checkout.checkoutUrl, origins);
    if (!destination || !(Date.parse(checkout.expiresAt) > Date.now())) {
      navigate(`/plan/return/${checkout.purchaseId}`);
      return;
    }
    submitting.current = true;
    window.location.assign(destination);
  }

  if (checkout) return <>
    <Total purchase={checkout}/>
    <p className={muted}>Confirm the total before paying on the provider’s secure checkout page.</p>
    <VPButton onClick={continueToPayment}>Continue to payment <ArrowUpRight size={16}/></VPButton>
  </>;
  return <>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {changed ? <VPButton onClick={refresh}>Review latest plan</VPButton> :
      <VPButton disabled={request.isLoading} onClick={start}>
        {request.isLoading ? "Preparing checkout…" : error ? "Retry checkout" : "Review total"}
      </VPButton>}
  </>;
}

export function PaymentReturn({cancelled = false}: {cancelled?: boolean}) {
  const { user } = useAuth();
  const { purchaseId = "" } = useParams();
  if (!authServiceConfigured() || !user?.tenantId || user.role !== "tenant_admin" || user.tenantStatus !== "ACTIVE") {
    return <Navigate to="/" replace/>;
  }
  if (!validPurchaseId(purchaseId)) return <p role="alert">Invalid purchase link. <Link className="underline" to="/plan">Back to wallet</Link></p>;
  return <PurchaseResult key={purchaseId} id={purchaseId} account={user.tenantId + ":" + user.id} cancelled={cancelled}/>;
}

function PurchaseResult({id, account, cancelled}: {id: string; account: string; cancelled: boolean}) {
  const dispatch = useDispatch();
  const [poll, setPoll] = useState(false);
  const query = usePurchaseQuery(id, {pollingInterval: poll ? 4000 : 0, refetchOnMountOrArgChange: true});
  const purchase = query.currentData?.purchaseId === id ? query.currentData : undefined;
  const status = purchase?.status;
  const confirmed = status === "COMPLETED";
  useEffect(() => {
    setPoll(!query.isError && !!status && pending(status));
    if (!status || pending(status) || query.isError || !Object.hasOwn(statusText, status)) return;
    try { finishAttempt(sessionStorage, account, id); } catch { /* The server still enforces idempotency. */ }
    dispatch(authApi.util.invalidateTags(confirmed ? ["Wallet", "Purchase", "Plan"] : ["Purchase"]));
  }, [status, query.isError, account, id, confirmed, dispatch]);

  return <section className={panel + " mx-auto max-w-xl space-y-5 p-6"}>
    <p className={kicker}>Purchase status</p>
    {query.isError ? <VpDataError message={checkoutError(query.error)} onRetry={() => void query.refetch()}/>
      : !query.currentData ? <p role="status">Checking payment with the server…</p>
      : !purchase || !status || !Object.hasOwn(statusText, status) ? <p role="alert">Unable to verify this purchase.</p>
      : <>
        <div role="status" className="flex items-center gap-2">
          {confirmed ? <CheckCircle2 className="text-[#214c41]"/> : pending(status) ? <Clock3/> : <CircleAlert/>}
          <h1 className="text-2xl font-semibold">{statusText[status]}</h1>
        </div>
        <p className={muted}>{confirmed
          ? purchase.walletCreditMinor != null && purchase.currency
            ? `${formatWalletAmount(purchase.walletCreditMinor, purchase.currency)} was added to your wallet.`
            : "Your payment has been credited to your wallet."
          : pending(status) ? (cancelled ? "You left checkout. " : "") + "We’re checking for the final status. Please avoid making a second payment."
          : "No credit has been confirmed. Check your purchase history before trying again."}</p>
        <p className="break-words font-medium">{purchase.planName ?? "Prepaid package"}
          {purchase.credits != null && " · " + purchase.credits.toLocaleString() + " credits"}</p>
        <Total purchase={purchase}/>
        <p className={muted + " break-all"}>Purchase {id}</p>
        {!confirmed && <VPButton variant="secondary" disabled={query.isFetching} onClick={() => void query.refetch()}>Check again</VPButton>}
      </>}
    <Link to="/plan" className="flex min-h-11 items-center gap-2 text-sm font-semibold text-[#214c41]">
      <ArrowLeft size={16}/> Back to wallet
    </Link>
  </section>;
}

export function PurchaseHistory({tenantId}: {tenantId?: string}) {
  const [page, setPage] = useState(0);
  const options = {refetchOnMountOrArgChange: true, pollingInterval: 30000};
  const own = usePurchasesQuery(page, {...options, skip: !!tenantId || !checkoutEnabled});
  const admin = useAdminPurchasesQuery({tenantId: tenantId ?? "", page}, {...options, skip: !tenantId || !checkoutEnabled});
  const history = tenantId ? admin : own;
  if (!checkoutEnabled) return null;
  return <section className="space-y-3 border-t border-[#dfe6e9] pt-5">
    <h3 className="font-semibold">Purchases</h3>
    {history.isError ? <VpDataError message={checkoutError(history.error)} onRetry={() => void history.refetch()}/>
      : !history.currentData ? <p className={muted}>Loading purchases…</p>
      : history.currentData.content.length === 0 ? <p className={muted}>No purchases yet.</p>
      : <ul className="divide-y">{history.currentData.content.map(item =>
        <li className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm" key={item.purchaseId}>
          <div className="min-w-0">
            <p className="break-words font-semibold">{item.planName ?? "Prepaid package"}</p>
            {item.createdAt && <p className={muted}>{new Date(item.createdAt).toLocaleString()}</p>}
            <p>{Object.hasOwn(statusText, item.status) ? statusText[item.status] : "Unknown status"}{item.currency && item.totalMinor != null && " · " + formatWalletAmount(item.totalMinor, item.currency)}</p>
            {item.currency && item.walletCreditMinor != null &&
              <p className={muted}>Wallet deposit {formatWalletAmount(item.walletCreditMinor, item.currency)}</p>}
            {tenantId && <p className={muted + " break-all"}>Purchase {item.purchaseId}</p>}
          </div>
          {!tenantId && validPurchaseId(item.purchaseId) &&
            <Link className="flex min-h-11 items-center font-semibold text-[#214c41] underline" to={`/plan/return/${item.purchaseId}`}>Check status</Link>}
        </li>)}</ul>}
    {(page > 0 || history.currentData?.last === false) && <div className="flex gap-3">
      <VPButton variant="secondary" disabled={!page} onClick={() => setPage(page - 1)}>Previous</VPButton>
      <VPButton variant="secondary" disabled={history.currentData?.last !== false} onClick={() => setPage(page + 1)}>Next</VPButton>
    </div>}
  </section>;
}
