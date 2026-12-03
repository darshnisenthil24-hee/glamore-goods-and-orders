import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { StoreLayout } from "@/components/store-layout";
import { Button } from "@/components/ui/button";

export function StoreError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <StoreLayout>
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-3xl font-semibold">This page didn't load</h1>
        <p className="mt-2 text-muted-foreground">Something went wrong on our side. Please try again.</p>
        <Button
          className="mt-6"
          onClick={() => {
            void router.invalidate();
            reset();
          }}
        >
          Try again
        </Button>
      </div>
    </StoreLayout>
  );
}

export function StoreNotFound() {
  return (
    <StoreLayout>
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-3xl font-semibold">We couldn't find that</h1>
        <p className="mt-2 text-muted-foreground">It may have been removed or is no longer available.</p>
        <Button asChild className="mt-6">
          <Link to="/shop">Browse the shop</Link>
        </Button>
      </div>
    </StoreLayout>
  );
}
