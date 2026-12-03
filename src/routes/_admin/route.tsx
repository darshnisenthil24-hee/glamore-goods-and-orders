import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";
import { BarChart3, LayoutDashboard, LogOut, Package, ShoppingBag, Store } from "lucide-react";

import { Wordmark } from "@/components/store-layout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";

// Owner-only area. The page gate runs in the browser; the database enforces the same rule on every read and write.
export const Route = createFileRoute("/_admin")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/admin/login" });
    const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: data.user.id, _role: "admin" });
    if (isAdmin !== true) throw redirect({ to: "/admin/login" });
    return { ownerEmail: data.user.email ?? "" };
  },
  component: AdminShell,
});

const NAV = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/admin/orders", label: "Orders", icon: ShoppingBag, exact: false },
  { to: "/admin/products", label: "Products", icon: Package, exact: false },
  { to: "/admin/reports", label: "Sales reports", icon: BarChart3, exact: false },
] as const;

function AdminShell() {
  const { ownerEmail } = Route.useRouteContext();
  const { signOut } = useAuth();

  return (
    <div className="min-h-screen bg-muted">
      <header className="sticky top-0 z-30 border-b border-border bg-card">
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <div className="flex min-w-0 items-baseline gap-3">
            <Wordmark className="text-2xl" />
            <span className="truncate text-sm text-muted-foreground">Owner dashboard</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="mr-2 hidden max-w-56 truncate text-sm text-muted-foreground md:inline">{ownerEmail}</span>
            <Button asChild variant="ghost" size="sm">
              <Link to="/">
                <Store /> <span className="hidden sm:inline">View shop</span>
              </Link>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => void signOut()}>
              <LogOut /> <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4" aria-label="Dashboard sections">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.exact }}
              className="inline-flex shrink-0 items-center gap-2 border-b-2 border-transparent px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:text-foreground data-[status=active]:border-primary data-[status=active]:font-medium data-[status=active]:text-primary"
            >
              <item.icon className="size-4" /> {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
