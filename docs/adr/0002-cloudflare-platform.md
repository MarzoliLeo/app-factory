# Tutto su Cloudflare, niente Supabase

Hosting, server, database e file stanno su Cloudflare (Workers, D1, R2) con login tramite Better Auth dentro ogni Prodotto. Il piano gratuito di Supabase permette solo 2 progetti attivi e mette in pausa quelli fermi da una settimana: incompatibile con tanti Prodotti, ognuno col suo database. Escluso anche il piano Hobby di Vercel perché ne vieta l'uso commerciale.

## Considered Options

- Supabase (Postgres + Auth): ottimo, ma limite di 2 progetti gratuiti.
- Vercel + Next.js: Hobby vieta l'uso commerciale; Pro costa 20 $/mese per utente.
