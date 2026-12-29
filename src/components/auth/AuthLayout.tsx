import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { AudioLines } from "lucide-react";
import { AuthDotWave } from "./AuthDotWave";
import { AuthHeroWave } from "./AuthHeroWave";

type Props = {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
};

export function AuthLayout({ title, subtitle, children, footer }: Props) {
  return (
    <div className="auth-shell relative min-h-dvh overflow-hidden">
      <AuthDotWave />
      <div className="relative z-10 mx-auto flex min-h-dvh max-w-6xl flex-col px-4 py-8 sm:px-8 lg:px-12">
        <Link to="/login" className="auth-brand inline-flex items-center gap-3 self-start">
          <span className="grid size-10 shrink-0 place-items-center rounded-[11px] bg-[#20383a] text-sm font-bold text-white shadow-[0_8px_24px_rgba(32,56,58,0.22)]">
            V
          </span>
          <span>
            <span className="block text-[17px] font-semibold tracking-tight text-[#1f2933]">Voice Platform</span>
            <span className="auth-kicker">AI calling for businesses</span>
          </span>
        </Link>

        <div className="flex flex-1 items-center py-6 sm:py-8">
          <div className="grid w-full items-stretch gap-6 lg:grid-cols-[1fr_minmax(0,26rem)] lg:gap-8">
            <div className="auth-hero relative hidden min-h-[28rem] overflow-hidden rounded-[15px] lg:flex lg:flex-col lg:justify-end">
              <AuthHeroWave />
              <div className="relative z-[1] p-6 sm:p-8">
                <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-[#b2e5d2] uppercase">
                  <AudioLines size={16} />
                  Voice platform
                </div>
                <p className="mt-3 max-w-md text-[1.75rem] leading-tight font-semibold tracking-tight text-white sm:text-[2rem]">
                  AI voice agents that call your customers for you.
                </p>
                <p className="mt-4 max-w-md text-sm leading-7 text-[#d8e9e6]">
                  Launch agents in minutes for orders, reminders, follow-ups, and appointment
                  confirmations. Pay only for the minutes you use.
                </p>
              </div>
            </div>

            <div className="auth-card w-full self-center p-6 sm:p-7">
              <p className="mb-4 text-sm leading-relaxed text-[#526371] lg:hidden">
                AI voice agents for orders, reminders, and follow-ups — pay only for the minutes you use.
              </p>
              <p className="auth-kicker mb-2">Account access</p>
              <h1 className="text-2xl font-semibold tracking-tight text-[#1f2933]">{title}</h1>
              <p className="mt-1.5 text-sm leading-6 text-[#526371]">{subtitle}</p>
              <div className="mt-5">{children}</div>
              <div className="mt-5 text-sm text-[#526371]">{footer}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}