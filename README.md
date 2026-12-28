# NXTRONICS

From Ideas to Innovation.

NXTRONICS is an electronics marketplace, fabrication and engineering services desk, and training portal. The Next.js storefront and its separate admin routes share a Firebase data layer with a native Expo Android app.

## Run the demo

Use Node 22 LTS and npm. From the repository root:

```sh
npm ci
npm run dev
npm run check
npm test
npm run build
```

Open http://localhost:3000. At [/login](http://localhost:3000/login), choose **Continue as demo customer**. At [/admin/login](http://localhost:3000/admin/login), choose **Continue as demo administrator**. Sign out between roles to test their distinct screens. Use the same browser profile to see a submitted customer request in the admin queue. All demo records and authentication stay in the current browser or Android installation. Use sample data on public demo deployments.

To run Expo, use `cd apps/mobile` and `npm start`. Run `npx expo export --platform android` to check the Android JavaScript bundle. The complete native app with Google Sign-In uses a development, preview, or production binary. Standard Expo Go does not include its Google Sign-In module.

## Workspace layout

| Path | Purpose |
| --- | --- |
| `apps/web` | Next.js storefront, customer dashboard, certificate verifier, Android download page, and admin portal |
| `apps/mobile` | React Native Android app, assets, and EAS profiles |
| `packages/shared` | Domain types, validation, demo records, real-time Firestore access, and Storage integration |
| `firebase` | Firestore indexes, authorization rules, and Storage rules |

## Connect Firebase

1. Create a Firebase project, register a web app, enable Firestore and Storage, and enable Google and Email/Password sign-in. Use the same Firebase web client config on both application clients. Add the Vercel domain to Authentication's authorized domains.
2. Copy the two app-specific `.env.example` files to `.env.local` for development. Set the client variables to the project's web client configuration and set both mode variables to `firebase`. Also set those variables in Vercel and the EAS production environment before building. Release builds default to Firebase mode. Demo sign-in requires an explicit demo build and is disabled in Firebase mode even with incomplete configuration.
3. Deploy rules and indexes with `npx firebase-tools deploy --project YOUR_PROJECT_ID --only firestore:rules,firestore:indexes,storage`. Configure the bucket's CORS for authenticated browser model downloads through the Firebase Storage SDK.
4. Create the administrator's Firebase Auth account. From a trusted environment with Firebase Admin SDK access, set the `admin: true` custom claim on its UID. Preserve any other claims already assigned to that user. The administrator should sign in again to refresh the ID token. Firestore and Storage authorize administrative actions from that claim.
5. Add production products, programmes, services and print material rates in the admin portal. Set the four print-rate record IDs to `PLA`, `PETG`, `ABS`, and `TPU` respectively. The fabricated material estimate uses user-entered weight per unit. Use the print request queue to review the model and create a quotation, then change its status to **Approved** to make it available to the customer.
6. For native Google sign-in, register Android package `com.nxtronics.app` and the fingerprints for the signing keys your builds use. Set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` to the Firebase project's OAuth **web** client ID. Rebuild the app after changing its public environment. Set `EXPO_PUBLIC_SITE_URL` for cross-platform sharing and certificate links.

Firebase mode ships without demo seed data. Browser file previews depend on WebGL and the model data supported by the loader. Review every uploaded model before quoting.

## Release

- **Vercel** imports the repository with Root Directory set to `apps/web`. Enable inclusion of source files outside that directory so Vercel can build `packages/shared`. Use Next.js defaults and npm. The admin and Android download routes are `/admin` and `/download` on the same deployment. Set `NEXT_PUBLIC_MODE=demo` for the public sample deployment and `firebase` on the customer-facing production deployment.
- **Expo EAS** runs from `apps/mobile`. Authenticate with `npx eas-cli login`, link the intended project using `npx eas-cli init`, and run `npx eas-cli build --platform android --profile preview` for a Firebase-connected APK. Use the `demo` profile for a separate sample build. The `production` profile produces a Play Store AAB and requires the Firebase configuration. Keep the linked project ID in Expo configuration or the matching public build environment variable. Verify APK installation on a device before distributing.
- **APK publication** uses a release asset or another authorized HTTPS download host. Set `NEXT_PUBLIC_APK_URL` to the actual asset URL and redeploy Vercel. The download page creates a QR code from its own URL and displays the APK button when the URL is configured.

Deployment documentation is available from [Vercel](https://vercel.com/docs/monorepos), [Expo](https://docs.expo.dev/build-reference/apk/) and [Firebase](https://firebase.google.com/docs/auth/admin/custom-claims).

## Production integrations

Razorpay, WhatsApp Business, email delivery, push delivery, and GST-compliant digital invoices require provider configuration and separate production validation. The shared settings interface identifies the required configuration. The app can collect a device push token behind a build flag. In-app notifications are Firestore records. Certificate verification and its QR code are built in. Certificate holders can open the verified certificate and use the browser's print or PDF save function.

The demo uses a temporary wordmark and icon until the official brand files are supplied. Product and fabrication photos are illustrative.

## Image assets

The built-in image generator produced the photography in `apps/web/public/images` and `apps/mobile/assets`. The prompts were:

- Photorealistic studio product photography for a dark navy electronics storefront. Extreme close angled macro of a modern dark microcontroller development PCB, black silicon processor and crisp silver pin headers, cyan and royal blue edge lighting. Place the board on the right two thirds, pointing diagonally into frame, deep navy negative space on the left, edges falling into black. Wide 3:2, dramatic but technically plausible, no text, no logos.
- A 2 by 2 contact sheet of four separate premium technology ecommerce product photographs, each on an identical dark midnight navy seamless studio backdrop with cold cobalt fill light. Top left: black ESP32 microcontroller board with silver radio shield, diagonal. Top right: green single-board computer with silver USB and Ethernet ports, diagonal. Bottom left: black and blue modular robot car kit with four rugged wheels. Bottom right: desktop 3D printer nozzle printing a vibrant cobalt blue spiral prototype. Equal quadrant sizes. Every object entirely within its own quadrant, framed with wide internal margins. No typography, no captions, no borders, no logos.


## Launch the NXTRONICS Firebase project

Use `nxtronixs` for both clients. The public SDK configuration belongs in the Vercel Production environment and Expo's production EAS environment. Copy the respective environment example for local development. For the Spark launch, keep both `FIREBASE_STORAGE_ENABLED` variables false. Users can provide a shareable reference link or describe the model, and the team can arrange transfer directly. Enable Storage and deploy its rules only after billing approval and configuration.

Run `npx firebase-tools firestore:databases:list --project nxtronixs` with a Firebase-authorized account. Enable Email/Password and Google in Authentication and add the exact Vercel hostname `nxtronics.vercel.app` under Authentication ? Settings ? Authorized domains. Deploy Firestore rules and indexes with `npx firebase-tools deploy --project nxtronixs --only firestore:rules,firestore:indexes`.

For initial administrator setup, sign in to Firebase using the intended business Google account or create its email/password account and verify its email. From a trusted environment with Application Default Credentials and Firebase Authentication admin permissions, run `node scripts/grant-admin.mjs`. The script checks the verified Auth record before assigning a custom claim. Sign out and sign back in at `/admin/login` to refresh that claim. The Firestore rules require the admin claim, verified email, and the intended business account.

For Android Google Sign-In, add Android package `com.nxtronics.app` under Firebase Project settings ? Your apps. Use `npx eas-cli credentials --platform android` to find the SHA-1 and SHA-256 of the keystore for the build profile. Add those fingerprints to that Firebase Android app. In the same Google Cloud project, confirm there is an Android OAuth client with that package and SHA-1, then set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` to the associated Web OAuth client ID. Rebuild the APK after the credentials and EAS variable are configured. Each additional signing key, including Google Play App Signing, needs its own fingerprint and matching Android OAuth registration. Google credentials are configured by the project owner. Use email/password sign-in while native Google credentials are pending.

A customer sees their own project, its public quotation and deadline. The administrator-only `projectPrivate` and `payments` collections contain private notes, communication and recorded payments. The admin project table exports only records shown under its current filters. Production creations use server timestamps. A successful project response includes the Firestore document ID after the write is acknowledged.
