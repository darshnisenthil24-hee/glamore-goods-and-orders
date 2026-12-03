import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut, Menu, Package, Search, ShoppingBag, User } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/hooks/use-auth";
import { useCart } from "@/hooks/use-cart";
import { CATEGORIES } from "@/lib/catalog";

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-display text-3xl font-semibold italic tracking-tight text-rose-shimmer ${className}`}>
      Glamoré
    </span>
  );
}

function SearchForm({ onDone }: { onDone?: () => void }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void navigate({ to: "/shop", search: q.trim() ? { q: q.trim() } : {} });
    onDone?.();
  };
  return (
    <form onSubmit={submit} role="search" className="relative w-full">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search accessories"
        aria-label="Search products by name"
        className="h-10 rounded-full border-border bg-card pl-9"
      />
    </form>
  );
}

function Header() {
  const { user, ready, signOut } = useAuth();
  const { count } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="bg-gradient-rose px-4 py-1.5 text-center text-xs tracking-wide text-primary-foreground">
        Cash on Delivery available on every order
      </div>
      <div className="mx-auto grid max-w-7xl grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 md:gap-6">
        <div className="flex items-center gap-2">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 bg-background">
              <SheetHeader>
                <SheetTitle>
                  <Wordmark />
                </SheetTitle>
              </SheetHeader>
              <div className="flex flex-col gap-5 px-4">
                <SearchForm onDone={() => setMenuOpen(false)} />
                <nav className="flex flex-col gap-1 text-base">
                  <Link to="/" onClick={() => setMenuOpen(false)} className="rounded-md px-3 py-2 hover:bg-accent">
                    Home
                  </Link>
                  <Link to="/shop" onClick={() => setMenuOpen(false)} className="rounded-md px-3 py-2 hover:bg-accent">
                    Shop all
                  </Link>
                  {CATEGORIES.map((c) => (
                    <Link
                      key={c.slug}
                      to="/shop"
                      search={{ category: c.slug }}
                      onClick={() => setMenuOpen(false)}
                      className="rounded-md px-3 py-2 hover:bg-accent"
                    >
                      {c.label}
                    </Link>
                  ))}
                </nav>
              </div>
            </SheetContent>
          </Sheet>
          <Link to="/" aria-label="Glamoré home" className="shrink-0">
            <Wordmark />
          </Link>
        </div>

        <div className="hidden min-w-0 justify-center md:flex">
          <div className="w-full max-w-md">
            <SearchForm />
          </div>
        </div>
        <div className="md:hidden" />

        <div className="flex items-center gap-1">
          {ready && user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Your account">
                  <User />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="truncate font-normal text-muted-foreground">
                  {user.email}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/orders">
                    <Package /> My orders
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => void signOut()}>
                  <LogOut /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild variant="ghost" size="sm" className="px-2 sm:px-3">
              <Link to="/auth">
                <User /> <span className="hidden sm:inline">Sign in</span>
              </Link>
            </Button>
          )}
          <Button asChild variant="ghost" size="icon" className="relative">
            <Link to="/cart" aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}>
              <ShoppingBag />
              {count > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid size-4.5 min-w-4.5 place-items-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
                  {count}
                </span>
              )}
            </Link>
          </Button>
        </div>
      </div>
      <nav className="mx-auto hidden max-w-7xl items-center justify-center gap-7 px-4 pb-3 text-sm tracking-wide text-muted-foreground lg:flex">
        <Link to="/shop" className="transition-colors hover:text-primary">
          Shop all
        </Link>
        {CATEGORIES.map((c) => (
          <Link
            key={c.slug}
            to="/shop"
            search={{ category: c.slug }}
            className="transition-colors hover:text-primary"
          >
            {c.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

function Footer() {
  return (
    <footer className="mt-20 border-t border-border bg-cream">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <Wordmark />
          <p className="mt-3 max-w-sm text-sm text-muted-foreground">
            Glamoré – Accessories Boutique. Pretty little things for your hair, neck, ears, wrists and hands, chosen
            with love.
          </p>
        </div>
        <div>
          <h3 className="text-lg font-semibold">Shop</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link to="/shop" search={{ category: c.slug }} className="hover:text-primary">
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-lg font-semibold">Your account</h3>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link to="/orders" className="hover:text-primary">
                My orders
              </Link>
            </li>
            <li>
              <Link to="/cart" className="hover:text-primary">
                Cart
              </Link>
            </li>
            <li>
              <Link to="/auth" className="hover:text-primary">
                Sign in or register
              </Link>
            </li>
            <li>
              <Link to="/admin/login" className="hover:text-primary">
                Owner login
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border py-4 text-center text-xs text-muted-foreground">
        Glamoré – Accessories Boutique · Payment by Cash on Delivery
      </div>
    </footer>
  );
}

export function StoreLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
