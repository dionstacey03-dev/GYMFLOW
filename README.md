# GYMFLOW

**Gym Management SaaS — built for modern gyms in Sri Lanka.**

GYMFLOW brings day-to-day gym operations into one responsive workspace, with a Claymorphism interface, role-based access, Firebase-backed persistence, and Sri Lankan localization.

> **Project status:** Repository created. Upload the application's source code from Google AI Studio to begin tracking the implementation here. The current repository is a documentation starter.

## Highlights

- Role-based workspaces for **Owner, Admin, Trainer, Receptionist, and Member**
- Member directory, QR passes, membership plans, and renewals
- Attendance check-ins with QR/camera and manual entry
- Payments, invoices, and financial reporting
- Trainer schedules, workout plans, exercise library, and class bookings
- Equipment maintenance tracking
- Analytics dashboard, CSV exports, and printable reports
- Firebase Authentication and Cloud Firestore
- Isolated Demo Mode for exploring the app without touching production data

## Sri Lankan localization

- Currency: **Sri Lankan Rupee (LKR / Rs.)**
- Locale: `en-LK`
- Time zone: `Asia/Colombo`
- 24-hour time formatting
- Fictional Sri Lankan demo profiles and sample operational data
- Historical records retain their original currency; do not reinterpret or convert old amounts without an explicit conversion process

## User roles

| Role | Typical access |
|---|---|
| Owner | Gym-wide overview and settings |
| Admin | Operational management |
| Trainer | Training plans, schedules, and assigned members |
| Receptionist | Member support, check-ins, and payments |
| Member | Personal membership, bookings, and workout information |

Actual permissions should always be enforced by the application and Firebase security rules, not only by hiding UI elements.

## Tech stack

- React + TypeScript + Vite
- Tailwind CSS
- Firebase Authentication
- Cloud Firestore
- Motion/animation and responsive UI components

Update this section if the final source project uses different libraries or versions.

## Getting started

The source code has not yet been added to this repository.

1. Export or download the GYMFLOW project source from Google AI Studio.
2. Copy the application files into this repository's working folder.
3. Review the environment-variable requirements and remove any secrets from the source.
4. Commit and push the source to the `main` branch.
5. Once the source and its `package.json` are present, follow the project's actual install and development scripts.

Do not commit Firebase service-account keys, private API keys, production data, or local environment files.

## Firebase and security

Before sharing a live deployment:

- Review and test Firestore rules in the Firebase Console.
- Verify each of the five roles can access only the data they are permitted to access.
- Confirm Demo Mode is isolated from production Firebase data.
- Test authentication, session handling, and sensitive subcollections.
- Use environment variables for public client configuration where appropriate; never ship server credentials to the browser.
- Confirm historical non-LKR transactions display their stored currency correctly.

## Demo data

Demo Mode is intended to use fictional Sri Lankan gym profiles and sample records. It must not seed, overwrite, or modify live production data.

## License

No license has been added yet. Until a license is selected, all rights are reserved by the repository owner.
