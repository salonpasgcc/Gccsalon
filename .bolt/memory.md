# Project memory

## Product intent & audience

- **LUMIÈRE Atelier** — futuristic, ultra-premium salon & spa booking and management app inspired by Fresha.com, built with Vite + React + TypeScript.
- Two audiences: customers (self-serve booking portal) and the owner/front desk (operations dashboard).
- Client-side only: no backend; data lives in React state persisted to `localStorage`.
- App is white-label capable: salon identity (name, tagline, logo, accent color, currency, contact info) is owner-configurable via Settings.

## Brand personality & voice

- Luxurious, editorial, high-end hospitality tone (e.g., "Meet Our Specialists", appointment "pass").
- Polished and premium without being cold — glow accents and warm champagne tones soften the dark theme.

## Visual design & UX direction

- Obsidian dark mode default: `#0A0A0B` background, `#141417` surfaces, champagne-gold `#D4AF37` and pearl-white `#F5F2EB` accents.
- Frosted glassmorphism: `backdrop-blur-md bg-white/5` cards, subtle ambient glow gradients, crisp 1px borders, `rounded-2xl` corners.
- Typography: Inter / Plus Jakarta Sans, uppercase micro-labels, generous whitespace, editorial hero.
- Real photography used for hero/specialist imagery.
- Motion: smooth hover transitions, glowing status badges; responsive desktop + mobile.
- Interaction patterns: slide-over drawer for the 5-step booking flow and booking details, modals for My Bookings, tab-based view switching, toast notifications for key actions.
- Hero shows quick stats with rating rendered as text ("4.9 / 5") to avoid symbol rendering issues.
- Accent color and logo are dynamic: CSS-driven re-tinting app-wide (buttons, highlights, header, pass) from Settings; logo supports upload (PNG/JPG/SVG/WebP, persisted) or URL, with text monogram fallback.

## Decisions, constraints & rationale

- UI stack limited to Tailwind + lucide-react (per global instructions in `.bolt/prompt`); no extra UI/icon packages installed.
- Modules imported via `@/` alias (maps to `src/`).
- Architecture: central app store hook with `localStorage` persistence; mock seed data (12+ services, 5 specialists, 10+ bookings across paid/unpaid/confirmed/completed).
- Customer booking flow: services → specialist (or "Any Available") → date/time (booked slots disabled per specialist, bounded by configured opening/closing hours) → details + payment choice → confirmation pass with booking ID; VAT itemized per configured percent.
- "+ Add" on service cards and "Book with [Name]" both pre-populate the booking drawer.
- Owner dashboard: KPI cards update in real time; one-click Paid/Unpaid toggle; status controls (Confirmed / In Service / Completed / No-Show / Cancelled); table vs. staff-timeline view; walk-in booking flow; services CRUD + staff on-duty toggles; Settings tab for identity, contact/socials, currency/tax, hours, payment methods, Save/Reset with toasts.
- Currency: AED/SAR/QAR/KWD/BHD/OMR/USD; 3-decimal formatting for KWD, BHD, OMR; all prices across portal and dashboard render in selected currency; currency passed explicitly into bookings table.
- Payment method checkboxes (Pay at Salon / Card / Tabby-Tamara) control what customers see at checkout.
- Typecheck/build kept clean; unused code and corrupted/duplicated blocks removed on failure — a past Vite overlay error came from a corrupted data file after overlapping edits (fixed by clean rewrite).
- WhatsApp link in footer powered by configured phone; email/Instagram/address configurable.
- Payments are simulated as status toggles only — no real payment processing.

## Open questions & assumptions

- Real online payment (e.g., Stripe) is a possible future addition; "Pay Now" is a simulated status.
- No backend/auth — booking history and settings are device-local; staff login/roles not modeled.
- Availability derives from existing bookings per specialist per day plus configured open hours; no calendar integration or shift exceptions beyond on/off duty toggle.
- Settings persistence via localStorage only; no multi-device sync.