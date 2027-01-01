# Race Day

A free running plan app. Answer a few questions and get a training plan built around your race, your week and your current fitness.

**Open the app:** https://safiayahia.github.io/race-day/

## Features

- Training plans made to measure, with run/walk plans for beginners
- Run logging, finish time prediction and optional plan adjustments
- Gym and core sessions, with logged weights and a rest timer
- Runner's cards in four designs
- Workout reminders
- English and Arabic, including right-to-left layout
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

Accounts and sync use Firebase. Reminders use OneSignal. The site is hosted on GitHub Pages.

## Run it locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Add `?today=2027-01-16` to the address to preview another day.

## Making a change

- The files in `js/` share one scope and load in the order listed in `index.html`. Keep that order.
- In every release, raise the `?v=` numbers in `index.html` and `V` in `sw.js` to the same new number, so phones pick up the new files.
- A new CSS or JavaScript file goes in both `index.html` and the list in `sw.js`.

## License

Copyright (c) 2026-2027 Saf. All rights reserved. This is not an open source project: copying, changing or reusing it needs written permission. See [LICENSE](LICENSE).
