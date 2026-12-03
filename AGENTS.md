<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Public product reads go through `src/lib/products.functions.ts` (server function, publishable-key client); signed-in and owner data is read in the browser with the Supabase client under RLS. Why: storefront pages render on the server, while sessions live in the browser.
- Orders are created only through the `place_order` database function. Why: it re-prices from the database, checks and reduces stock, and assigns the order ID in one transaction.
- Owner access is the `admin` role in `user_roles`, granted by a signup trigger to emails listed in `owner_emails`; pages under `src/routes/_admin/` gate on `has_role`. Why: roles must never come from client state or profile data.
- Sales figures are computed by pure functions in `src/lib/analytics.ts` from real orders (weeks start Monday); never add placeholder numbers. Tests live in `src/test/`.
- Product photos uploaded by the owner go to the private `product-images` bucket and are stored as long-lived signed URLs. Why: the workspace blocks public buckets.
- Storefront pages wrap content in `StoreLayout`; dashboard pages render inside the `_admin` shell. Colours, fonts and gradients come from tokens in `src/styles.css`.
- Currency formatting and category definitions live in `src/lib/catalog.ts`.
