import { VPButton } from "./ui";

type Props = {
  message: string;
  onRetry: () => void;
  className?: string;
};

export function VpDataError({ message, onRetry, className }: Props) {
  return (
    <div
      role="alert"
      className={
        className ??
        "mb-4 flex flex-col gap-3 rounded-lg border border-[#f0c9cc] bg-[#fdf0f2] px-3 py-2.5 text-sm text-[#8d2935] sm:flex-row sm:items-center sm:justify-between"
      }
    >
      <p className="min-w-0">{message}</p>
      <VPButton type="button" variant="secondary" className="w-full shrink-0 sm:w-auto" onClick={onRetry}>
        Try again
      </VPButton>
    </div>
  );
}