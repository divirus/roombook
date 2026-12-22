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

- `src/app/` assembles the schedule page.
- `src/assets/icons/` contains the SVG files used by the Icon component.
- `src/components/` groups each UI component with its styles.
- `src/api/` contains the fetch client and response validation.
- `src/hooks/` coordinates loading, writes and conflict recovery.
- `src/model/` defines booking types, business rules and schedule calculations.
- `src/utils/` handles local dates, times and UTC offsets.
- `src/mocks/` separates MSW request handlers from localStorage access.
- `src/scss/` contains shared CSS variables in `vars.scss` and base styles in `global.scss`.
- `src/test/` contains the Vitest setup, unit tests and integration tests.

The mock API supports GET and POST at `/api/bookings`, and PATCH and DELETE at `/api/bookings/:id`. MSW runs in the browser in both development and production builds. Tests use the same handlers in Node.

Dates and times use the browser's local time zone. Past bookings can be viewed or deleted. Editing is available until the booking starts. Data is stored in the current browser under `roombook.bookings.v1`. The demo has no shared database or cross-user concurrency guarantees. Removing that key clears all bookings. A new installation starts with an empty schedule.

## Verification

The test suite covers interval boundaries, past dates, overlaps, CRUD, API conflicts, retained form values on 409, loading errors and date navigation. Browser checks included the desktop create flow, opening the form with Enter, returning focus with Escape and checking for horizontal overflow at 320, 375, 390, 701 and 1280 px.

## Deployment

Deploy the `dist` directory after `npm run build` to an HTTPS static host. Keep `mockServiceWorker.js` at the deployment root. The default configuration expects deployment at the domain root.

Repository: [divirus/roombook](https://github.com/divirus/roombook).

The deployed demo URL will be added after publication.

## Scope and time

The requested booking workflow is implemented. Shared server storage, authentication and multiple rooms are outside this demo's scope. Remaining delivery work includes publishing the demo and adding its URL here. A manual screen-reader audit remains to be done.

Implementation session elapsed time was approximately 15 minutes, including dependency installation and verification. Earlier planning time was not tracked in this session.
