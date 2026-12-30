import { LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";
import { useAuth } from "../context/AuthContext";
import { cn } from "../lib/utils";
import { muted, panel } from "./ui";

type Props = {
  name: string;
  headerLabel?: string;
  role: "admin" | "tenant";
  tenantLabel: string;
  initials: string;
};

export function VpUserMenu({ name, headerLabel, role, tenantLabel, initials }: Props) {
  const triggerName = headerLabel ?? name;
  const { logout } = useAuth();
  const navigate = useNavigate();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "flex min-h-11 items-center gap-2 rounded-lg px-1.5 outline-none hover:bg-[#f3f6f7] focus-visible:ring-3 focus-visible:ring-[#6b9a88]/30",
        )}
        aria-label={`Profile menu, ${name}`}
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#e4efeb] text-sm font-semibold text-[#245345]">
          {initials}
        </span>
        <span className="hidden max-w-[7.5rem] text-left md:block lg:max-w-[10rem]">
          <span className="block truncate text-sm leading-4 font-medium">{triggerName}</span>
          <span className={`block truncate text-xs leading-4 ${muted}`}>
            {role === "admin" ? "Super admin" : "Tenant admin"}
          </span>
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={cn(panel, "z-[100] w-60 p-1")}>
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-3 py-2 font-normal">
            <p className="font-semibold text-[#1f2933]">{name}</p>
            <p className={muted}>
              {role === "admin" ? "Super admin" : `Tenant admin · ${tenantLabel}`}
            </p>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem
            className="min-h-11 cursor-pointer gap-2"
            onClick={() => {
              void logout().then(() => navigate("/login", { replace: true }));
            }}
          >
            <LogOut size={16} />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}