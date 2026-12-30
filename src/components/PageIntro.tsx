import type { ReactNode } from "react";

type Props = {
  title: string;
  description?: ReactNode;
};

export function PageIntro({ title, description }: Props) {
  return (
    <div className="app-glass rounded-[20px] p-5">
      <h2 className="text-lg font-semibold text-[#1f2933]">{title}</h2>
      {description ? <p className="mt-1 text-sm text-[#4b5563]">{description}</p> : null}
    </div>
  );
}