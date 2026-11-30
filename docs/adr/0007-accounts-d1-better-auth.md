# Account con Cloudflare D1 e Better Auth

Gli account stanno in **Cloudflare D1** (database SQLite di Cloudflare, uno per Prodotto) e sono gestiti con
**Better Auth**, una libreria che gira dentro il nostro server: email e password, verifica dell'email, sessioni,
limite ai tentativi. Nessun servizio di login esterno a pagamento, i dati restano nel nostro database e lo stesso
schema si riusa nei prossimi Prodotti. Le tabelle sono descritte con Drizzle e cambiano solo tramite migrazioni.

## Considered Options

- Servizio di login gestito (Clerk, Auth0, Supabase Auth): più semplice, ma costi che crescono con gli utenti e dati fuori casa.
- Database Postgres esterno (Neon, Supabase): più potente, ma un servizio in più quando D1 basta per account e iscrizioni.

## Consequences

- **CPU**: l'hash delle password (scrypt) supera i 10 ms di CPU del piano gratuito di Workers. Per pubblicare gli account
  serve il piano **Workers Paid (5 $/mese)**. Indebolire l'hash per stare nel limite è escluso.
- **Email**: nella fase di test partono via SMTP da un account Gmail dedicato (gratis, ~500/giorno). Con un **dominio nostro** passeremo a Resend: da `workers.dev` non si possono
  verificare indirizzi. In locale le email finiscono nella casella di prova `/dev/mailbox`.
- **Limiti D1 gratuiti**: 5 milioni di righe lette e 100.000 scritte al giorno, 500 MB per database. Oltre, le query falliscono.
