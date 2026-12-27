# Afloat

A job application tracker with no database and no account. Every application has a depth: the longer you hear nothing, the deeper it sinks. Log a follow-up and it rises back to the surface.

- **Depth is days of silence.** Under a week is fresh, one to two weeks is going quiet, two to four is sinking, a month or more is deep. An upcoming interview or deadline holds an application at the surface.
- **Four stages.** To apply, Applied, Interviewing, Offer. Drag between them, or open one and pick a stage.
- **Paste a job link** and the company name is guessed from it, without fetching anything.
- **List view** with search, closed applications and how many turned into interviews.
- **Shortcuts:** `n` adds an application, `/` searches.

## Where the data lives

In your browser's `localStorage`, on your device. The site is static files, and its content security policy (`vercel.json`) blocks the page's scripts from making network requests.

Clearing browsing data erases it, so the **Your data** panel has a JSON backup and restore, a CSV export, and a link that moves everything to another device. The link carries the data after the `#`, which browsers don't send to servers. Anyone who has the link can read it.

## Run it

```sh
npm install
npm run dev
npm test
npm run build
```

React, TypeScript and Vite. The rules for depth, imports and exports are in `src/model.ts`.
