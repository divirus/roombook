# RoomBook

A daily meeting room booking interface built with React, TypeScript and Vite. The app manages one room, Meeting room A, during working hours from 09:00 to 18:00.

## Run locally

Use Node.js 22.12 or newer and npm.

```bash
npm ci
npm run dev
```

Open the URL printed by Vite. To verify the production build:

```bash
npm test
npm run typecheck
npm run build
npm run preview
```

## Features

- Select a date and view bookings and available intervals.
- Create, edit and delete bookings with confirmation.
- Validate working hours, duration, past times and overlaps. Adjacent bookings are allowed.
- Handle loading, empty, error and saving states. A server conflict refreshes the schedule while retaining the form.
- Use the responsive layout and keyboard-accessible native dialog.

## Architecture

- `src/bookings/model.ts` contains the time and interval rules.
- `src/bookings/bookingApi.ts` is the fetch client and validates API responses.
- `src/bookings/useBookings.ts` loads the selected day and cancels outdated requests.
- `src/mocks/handlers.ts` implements the mock HTTP API and localStorage persistence.
- `src/bookings/BookingDialog.tsx` and `Schedule.tsx` provide the form and schedule.

The mock API supports GET and POST at `/api/bookings`, and PATCH and DELETE at `/api/bookings/:id`. MSW runs in the browser in both development and production builds. Tests use the same handlers in Node.

Dates and times use the browser's local time zone. Past bookings can be viewed and deleted. Editing requires a future start. Data is stored in the current browser under `roombook.bookings.v1`. The demo has no shared database or cross-user concurrency guarantees. Removing that key restores the initial sample data on the next request.

## Verification

The test suite covers interval boundaries, past dates, overlaps, CRUD, API conflicts, retained form values on 409, loading errors and date navigation. The production preview and the desktop create flow were checked in a browser.

## Deployment

Deploy the `dist` directory after `npm run build` to an HTTPS static host. Keep `mockServiceWorker.js` at the deployment root. The default configuration expects deployment at the domain root.

Repository and deployed demo links are not yet available.

## Scope and time

The requested booking workflow is implemented. Shared server storage, authentication and multiple rooms are outside this demo's scope. Remaining delivery work includes publishing the repository and demo, and adding their URLs here. A manual screen-reader audit remains to be done.

Implementation session elapsed time was approximately 15 minutes, including dependency installation and verification. Earlier planning time was not tracked in this session.
