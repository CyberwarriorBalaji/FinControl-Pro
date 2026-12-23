# FinControl Pro v3 (TypeScript + Supabase + Admin Panel + Tamil/English + Exports)

Full-stack **Next.js (App Router) + TypeScript** app ready for **Vercel** deployment with **Supabase** storage, **Gmail OTP Forgot Password**, **Full Admin Control**, **Tamil & English Language Toggle**, and **Excel / PDF / Word (.docx) Exports**.

## Features
- **Full Admin Control:**
  - View all users, add new users, delete users
  - Audit logs (who logged in, who added/deleted users, who changed settings, who deleted transactions)
  - Manage **Rent Percentage (%)** setting used to calculate rent share on income
  - Download **Income & Rent** or **Full System Report**
- **Bilingual Support:** Full **English** and **Tamil (தமிழ்)** toggle across the UI and exported reports.
- **Export Formats:** Excel (`.xlsx`), PDF (`.pdf`), and Word Document (`.docx`).
- **Gmail OTP Forgot Password:** 6-digit hashed OTP stored in Supabase with 10-minute expiry.

## Setup
1. Run `supabase/schema.sql` in **Supabase Dashboard -> SQL Editor**.
2. Make yourself an admin by running `supabase/make_admin.sql` (replace the email).
3. Copy `.env.example` to `.env.local` and fill in your keys.
4. Run `npm install && npm run dev`.
5. Push to GitHub and import into Vercel with the same environment variables.
"# FinControl-Pro" 
https://balajicybersecurity.vercel.app/
