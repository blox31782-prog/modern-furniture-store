# VOODA — Furniture Store

Static Persian furniture storefront on GitHub Pages with an independent Supabase backend.

- Project ref: `jodagdvkfixqtrzawnza`
- URL: `https://jodagdvkfixqtrzawnza.supabase.co`
- Frontend uses the Supabase Publishable key only. Never commit a service-role or secret key.

## Database
The SQL schema creates `products`, `orders`, `user_roles`, RLS policies and the transactional `place_order` function. It seeds the demo catalog without overwriting existing product IDs. Orders are submitted through the RPC only; it validates stock, locks product rows, calculates totals from database prices, decrements stock and snapshots purchased items. Anonymous users cannot query orders or assign roles.

## First admin setup
1. In Supabase Dashboard → Authentication → Users, create the manager account using the manager's phone number and a strong password. Enable/configure Phone authentication provider as needed.
2. Copy the Auth user's UUID.
3. In SQL Editor run:
   ```sql
   insert into public.user_roles(user_id,role) values ('AUTH_USER_UUID','admin')
   on conflict(user_id) do update set role=excluded.role;
   ```
Only the project owner should perform this initial role assignment. The client cannot mutate roles. Passwords are handled by Supabase Auth.

## GitHub Pages
Enable Pages from the `main` branch, root folder. The `/admin/` entry redirects to the storefront's protected admin login modal under the repository subpath.

## Production checklist
Configure Phone auth/SMS, create the first admin, set appropriate Auth redirect URLs, test phone/password login, checkout, RLS and stock concurrency. Demo catalog stock starts at 10 for each item.
