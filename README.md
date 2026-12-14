# FleetCare (app, step 1)

Login, family workspace setup, dashboard counts, vehicles list + add vehicle. English and Hindi.

## Run it on your Mac
1. Install Node.js LTS from nodejs.org (once).
2. In Terminal, inside this folder:
   npm install
   cp .env.example .env.local
3. Open .env.local and paste your Supabase URL and publishable key
   (Supabase dashboard > green "Connect" button). Never use the secret/service_role key.
4. npm run dev   ->  open http://localhost:3000

## First run
Create account -> confirm the email -> sign in -> "Create workspace" (this calls create_organization).
