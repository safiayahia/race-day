# Race Day

A free running plan app. Answer a few questions and get a training plan built around your race, your week and your current fitness.

**Open the app:** https://safiayahia.github.io/race-day/

## Features

- Training plans made to measure, with run/walk plans for beginners
- Run logging, finish time prediction and optional plan adjustments
- Gym and core sessions, with logged weights and a rest timer
- Runner's cards in four designs
- Optional workout reminders, as notifications on the phone
- English and Arabic, including right-to-left layout
- Optional extras that each person turns on in Me > Updates
- Works offline and installs on a phone's home screen

## Project structure

A static web app in plain HTML, CSS and JavaScript, with no framework and no build step.

```
index.html              page structure, and the order the files load in
privacy.html            privacy note, in English and Arabic
sw.js                   service worker for offline use
manifest.webmanifest    install settings

css/
  fonts.css             built-in fonts
  base.css              layout, navigation and building blocks
  pages.css             styles for each page
  print.css             printable calendar
  arabic.css            right-to-left layout
  theme.css             what each colour and size means
  motion.css            opening and refresh animations

js/
  start.js              language and colours, before the first paint
  core/                 saved data, helpers, page switching, taps and typing
  data/                 workouts, exercises and icon sets
  plan/                 plan maker, logged runs, prediction and suggestions
  pages/                Today, Plan, Settings, Help, questions, timer and print
  gym/                  gym sessions and own workouts
  cards/                runner's cards, sharing and card orders
  account/              sign-in, sync and reminders
  i18n/                 Arabic text and how it is applied

assets/
  icons/                app icons
  screens/              pictures on the welcome page

push/                   notification worker
.github/workflows/      scheduled job that sends the reminders
```

| Service | Used for |
| --- | --- |
| GitHub Pages | Hosting. Every push to `main` goes live within a few minutes |
| Firebase | Accounts, and keeping each person's plan in sync |
| OneSignal | Delivering the reminders |
| GitHub Actions | Telling OneSignal when reminders are due |

## Reminders

1. When someone turns reminders on, the app saves their next 5 workouts as tags in OneSignal: `a1` to `a5` hold the times in UTC, and `w` holds the texts. Opening the app again refreshes them, so reminders stop by themselves 5 workouts after the last visit.
2. `.github/workflows/reminders.yml` runs on a schedule and asks OneSignal to notify everyone who is due. Each run also looks back two hours. The same reminder is never sent twice.

**Setup.** In Settings > Secrets and variables > Actions, add the variable `ONESIGNAL_APP_ID` and the secret `ONESIGNAL_API_KEY`. Never put the key in a file. The app ID is also in `js/account/reminders.js`.

**Send now.** Actions > Reminders > Run workflow. The log shows `sent`, `nobody due` or `failed` for each hour it checked.

**If reminders stop.**

- GitHub turns off scheduled workflows in a public repository after 60 days without activity. To turn it back on, open Actions > Reminders and press Enable workflow. A commit at least every 60 days prevents it.
- GitHub can start scheduled runs late or skip them. A gap of more than two hours between runs means that reminders due in the gap are missed. The run list under Actions > Reminders shows the real times.
- On iPhone, notifications only work after the app is added to the Home Screen.

## Run it locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Add `?today=2027-01-16` to the address to preview another day.

## Making a change

- The files in `js/` share one scope and load in the order listed in `index.html`. Keep that order.
- In every release, raise the `?v=` numbers in `index.html` and `V` in `sw.js` to the same new number, so phones pick up the new files.
- Test on a phone-sized screen, in English and Arabic, before pushing to `main`.
- A new CSS or JavaScript file goes in both `index.html` and the list in `sw.js`.

## License

Copyright (c) 2026-2027 Saf. All rights reserved. This is not an open source project: copying, changing or reusing it needs written permission. See [LICENSE](LICENSE).
