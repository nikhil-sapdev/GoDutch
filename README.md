# GoDutch — Travel Expense Splitter

[![GoDutch](public/icon.svg)](https://nikhil-sapdev.github.io/GoDutch/)

**GoDutch** is a free, mobile-friendly travel expense splitter for groups, roommates, holidays, and shared trips. Create a trip, add expenses, choose how each cost is divided, and use simplified balances to see who owes whom with the fewest payments.

The app is a **progressive web app (PWA)**. It works on iPhone and Android, can be added to a phone's home screen, and works offline after it has been opened once.

**Live app:** https://nikhil-sapdev.github.io/GoDutch/

## Table of contents

- [Features](#features)
- [How GoDutch works](#how-godutch-works)
- [Install GoDutch on iPhone](#install-godutch-on-iphone)
- [Install GoDutch on Android](#install-godutch-on-android)
- [Run the app locally](#run-the-app-locally)
- [Use GoDutch](#use-godutch)
- [Data privacy and offline use](#data-privacy-and-offline-use)
- [Troubleshooting](#troubleshooting)
- [Technology](#technology)

## Features

### Trip and traveler management

- Create multiple named trips.
- Add at least two travelers when starting a trip.
- Add or remove travelers from an existing trip.
- Choose a traveler as "you" for a personalized balance view.
- Delete a trip or an expense when it is no longer needed.

### Expense tracking

- Record a description, amount, date, payer, category, and optional note.
- Choose between **six categories**: Food & drink, Transport, Stay, Activity, Shopping, and Other.
- Attach a receipt photo to an expense.
- Edit existing expenses or delete incorrect entries.
- See each trip's total spending and the selected traveler's balance.

### Flexible expense splitting

GoDutch supports five ways to split a shared cost:

| Split method | What it does |
| --- | --- |
| Equal | Divides the expense evenly across every traveler in the trip. |
| Select people | Divides the expense evenly across only the travelers you select. |
| Exact amounts | Lets you enter a separate amount for each traveler. |
| Percentages | Lets you divide the cost by percentages totaling 100%. |
| Shares | Lets you divide the cost using a whole-number share ratio. |

The app validates exact amounts and percentages before saving, and shows a live preview of each person's part.

### Balances and settlement

- View "who owes whom" after all expenses are considered.
- Simplify balances into fewer payments.
- Mark a suggested payment as paid.
- Keep a list of recorded payments.
- View positive and negative balances for every traveler.
- Confirm when a trip is fully settled.

### Supported currencies

GoDutch includes EUR, USD, GBP, INR, AUD, CAD, CHF, SEK, SGD, AED, BRL, MXN, and ZAR.

### Offline mobile experience

- Installable on iPhone and Android without an app store.
- Responsive layout for phones and smaller screens.
- Standalone home-screen launch.
- Offline shell and cached app resources after the service worker is installed.
- Local data that remains on the current device.

## How GoDutch works

1. Create a trip and enter the traveler names.
2. Add expenses as they happen.
3. Select who paid and choose a split method.
4. Open **Balances** to see individual balances.
5. Follow the simplified payment suggestions or mark a payment as paid.

Amounts are stored as cents instead of floating-point numbers. This keeps split calculations consistent and helps prevent rounding differences.

## Install GoDutch on iPhone

GoDutch can be installed directly from Safari as a progressive web app. An App Store download is not required.

### iPhone installation steps

1. Open Safari on the iPhone.
2. Visit https://nikhil-sapdev.github.io/GoDutch/
3. Wait for the page to finish loading.
4. Tap the **Share** button at the bottom of Safari. It is the square icon with an upward arrow.
5. Scroll down and tap **Add to Home Screen**.
6. Confirm the name **GoDutch**, then tap **Add**.

The GoDutch icon will appear on the iPhone home screen. Tap it to open the app in a fullscreen, app-like view.

> iPhone installation works best in Safari. Open the app once after installation and keep it on the same browser origin so the offline app data remains available.

## Install GoDutch on Android

GoDutch can be installed directly from Chrome or another supported Android browser.

### Android installation steps

1. Open Chrome on the Android phone.
2. Visit https://nikhil-sapdev.github.io/GoDutch/
3. Open the browser menu using the **three-dot** button.
4. Tap **Install app**, **Add to Home screen**, or **Install**.
5. Confirm the installation.

The GoDutch icon will appear with the phone's other apps. If the browser does not show an installation option, open the page in Chrome, visit it a second time, and check the menu again.

## Run the app locally

### Requirements

- Node.js 20 or newer
- npm

### Beginner setup

Clone the repository:

```bash
git clone https://github.com/nikhil-sapdev/GoDutch.git
cd GoDutch
```

Install the dependencies:

```bash
npm ci
```

Start the development server:

```bash
npm run dev
```

Open http://localhost:3000 in a browser. Changes to the source files will appear automatically.

### Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server on port 3000. |
| `npm run build` | Run TypeScript checks and create a production build in `dist/`. |
| `npm run preview` | Preview the production build on port 3000. |
| `npm run typecheck` | Run TypeScript checks without creating a build. |

## Use GoDutch

### Create a trip

Enter a trip name, select a currency, and add at least two traveler names. Travelers must have unique names.

### Add an expense

Enter the amount and description, choose who paid, add a date and category, and optionally attach a receipt photo or note.

### Split an expense

Start with **Equal** for a simple split, choose **Select people** for selected participants, or use **Exact amounts**, **Percentages**, or **Shares** for custom splits.

### Record a payment

Open the trip's **Balances** tab, review who owes whom, and tap **Mark paid** when a payment has been made. The payment will remain in the Recorded payments section and will update the balances.

### Manage your travelers

Open a trip's **Balances** tab to add more travelers or remove unused travelers. A traveler cannot be removed while they are referenced by an expense or recorded payment.

## Data privacy and offline use

GoDutch data is stored in browser `localStorage` on the current device. It is not sent to a server and there is no account or cloud synchronization.

- Clearing browser or app storage removes saved trips.
- Private browsing modes may not preserve data after the session ends.
- Adding the app to a home screen does not move or back up existing browser data.
- Receipt photos are compressed and stored locally with the expense data.
- Uninstalling or clearing app data may permanently remove trips and receipts.

Export and backup features are not included in the current app version.

## Troubleshooting

### The app does not offer an installation option

Use a supported browser: Safari on iPhone or Chrome on Android. Open the hosted HTTPS URL rather than a local `http://` development address.

### The app is not opening offline

Open GoDutch online once, leave it open until loading finishes, and then close and reopen it. Offline support depends on the browser successfully registering the production service worker.

### A traveler cannot be removed

Delete or edit related expenses and recorded payments first. GoDutch prevents removal when the traveler is still used in trip data.

### Trip data is missing

Check that you are using the same browser and profile that created the trip. GoDutch does not synchronize data between devices, browsers, or private browsing sessions.

## Technology

- React 18
- TypeScript
- Vite
- Browser `localStorage`
- Progressive Web App manifest and service worker
- GitHub Actions deployment to GitHub Pages

## SEO keywords

GoDutch travel expense app, trip expense splitter, group expense tracker, holiday cost calculator, shared expense split app, who owes whom app, expense settlement app, PWA expense tracker, iPhone expense splitter, Android expense splitter.