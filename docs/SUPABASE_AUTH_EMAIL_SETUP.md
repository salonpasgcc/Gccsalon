# Salon Pas Authentication Email Setup

## Customer account creation

The customer registration form uses Supabase email/password sign-up, requires a verified email before sign-in when email confirmation is enabled, and redirects confirmation links to:

`https://gccsalon.vercel.app`

The app provides a resend-verification action and keeps duplicate-account guidance separate from a successful registration.

## Apply the branded confirmation email

The HTML template is in [`supabase/templates/confirmation.html`](../supabase/templates/confirmation.html).

In the Supabase project connected to the live Salon Pas app:

1. Open **Authentication → Emails → Templates**.
2. Select **Confirm signup**.
3. Set the subject to: `Confirm your Salon Pas account | تأكيد حساب صالون باس`
4. Replace the message body with the complete contents of `supabase/templates/confirmation.html`.
5. Save the template.
6. Under **Authentication → URL Configuration**, ensure `https://gccsalon.vercel.app` is in the allowed redirect URLs.

Keep email confirmation enabled. Do not disable verification just to make registration appear successful. Use a custom SMTP provider later if you want the sender address to use a Salon Pas-owned domain; the HTML template alone does not change the sender address.

## Important environment note

The connected Supabase account currently exposes the project `salonpas-gcc-development`. Confirm the exact Supabase project used by the production Vercel environment before applying dashboard-level email settings. Do not paste service-role keys or SMTP passwords into the frontend or GitHub.
