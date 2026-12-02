# GYMFLOW

**Gym Management SaaS for Sri Lankan gyms**  
*Member operations, attendance, memberships, payments and training in one workspace.*

GYMFLOW is a responsive React + TypeScript gym management application with a claymorphism interface, Firebase Authentication, Cloud Firestore persistence and Sri Lankan localization.

## Features

- Role-based workspaces: Owner, Administrator, Trainer, Receptionist and Member
- Member directory, profile management and QR passes
- Membership plans, renewals and history
- QR/manual attendance check-in and check-out
- Payment records, invoices, balances and reports
- Trainer directory, compensation records and schedules
- Workout plans, exercise library, workout sessions and progress tracking
- Group classes, bookings and capacity tracking
- Equipment and maintenance records
- Dashboard, CSV exports, notifications and responsive navigation
- Demo Mode with fictional sample data isolated from Firebase

## Sri Lankan localization

- Default currency: Sri Lankan Rupee (LKR / Rs.)
- Locale: `en-LK`
- Time zone: `Asia/Colombo`
- 24-hour time display
- Fictional Sri Lankan demo profiles and sample operational data
- Historical transactions retain their stored currency. Reports must not combine currencies unless a documented exchange-rate conversion is applied.

## Tech stack

- React 19, TypeScript and Vite
- Tailwind CSS 4
- Firebase Authentication
- Cloud Firestore
- React Router
- Recharts
- Motion

## Requirements

- Node.js 22.12+ (Node.js 24 LTS is also suitable)
- npm
- A Firebase project configured for the application

## Run locally

1. Clone the repository and enter the project directory.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Confirm `firebase-applet-config.json` contains your Firebase **web app configuration**. These values identify the Firebase web project; do not place service-account credentials or private server keys in this file.
4. Configure Firebase Authentication and Firestore for your project. Enable the sign-in provider used by the app and verify the email-verification requirements.
5. Start the development server:

   ```bash
   npm run dev
   ```

   Vite serves the app on port `3000` by default.

## Quality checks

```bash
npm run lint
npm run build
npm run preview
```

- `lint` runs TypeScript's no-emit check.
- `build` creates the production bundle in `dist/`.
- `preview` serves the production bundle locally.

## Firebase security setup

The Firestore rules are maintained in `firestore.rules`. Review them against your own user roles and data model before deploying.

The rules currently contain a bootstrap-owner email used to initialize privileged access. **Replace that email in both `firestore.rules` and the bootstrap-owner check in `src/contexts/GymDataContext.tsx` with the verified owner account for your Firebase project before production deployment.** Keep the bootstrap identity controlled and do not use a shared account.

Deploy rules with the Firebase CLI after linking the correct Firebase project:

```bash
firebase deploy --only firestore:rules
```

Before a public launch, test each role with the Firebase Emulator Suite or a dedicated staging project. Pay special attention to member profile access, private notes, payments, attendance, class bookings and role changes. UI permission checks are not a substitute for server-side Firestore rules.

## Demo Mode

Demo Mode uses fictional data stored separately in browser local storage. It is for exploring and testing the interface only; it is not a production database and should never contain real member or payment information.

## Deployment

GYMFLOW is a Vite single-page application and can be hosted on a static frontend platform such as Vercel. Configure SPA fallback/rewrite behavior so React Router routes load directly. Configure Firebase Authentication authorized domains and deploy the reviewed Firestore rules to the matching Firebase project.

## Security notes

- Never commit Firebase service-account JSON, private API keys, production exports or real member records.
- Firebase web configuration is client-side configuration, not a service-account secret; secure access through Authentication and Firestore rules.
- Restrict member-facing queries to the authenticated member's linked profile.
- Use transactions for operations affected by concurrency, including attendance and class capacity.
- Keep payment records immutable where possible and preserve the original currency on historical records.

## License

No open-source license is currently included. Until a license is added, all rights are reserved by the repository owner.


## Trusted class-booking backend

Live Firebase class booking, cancellation, rebooking and attendance status changes use the callable Cloud Function `manageClassBooking`. It verifies the user's role/member ownership and applies capacity updates atomically in Firestore transactions. Client writes to `classBookings` and `classes.enrolledCount` are denied; demo mode remains local-only.

Deploy after configuring Firebase and testing in an emulator or staging project:

```bash
cd functions
npm install
npm run build
cd ..
firebase deploy --only functions:manageClassBooking,firestore:rules
```

The function uses `us-central1`. Deployment requires Firebase Functions billing/plan eligibility and an authenticated Firebase CLI.
