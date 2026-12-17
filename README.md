# StudyTrack: GATE Preparation Tracker

StudyTrack is a small full-stack MERN application that helps a student keep track of GATE (or any exam) preparation. You add your subjects and topics, mark each topic as not started, in progress or done, log your study sessions, and the dashboard shows how much of the syllabus is finished, how many hours you studied this week, and which finished topics are due for revision.

## The problem it solves

While preparing for GATE alongside M.Tech coursework, I found it hard to answer simple questions like "how much of OS have I actually finished?" or "when did I last revise Normalization?". Notes and spreadsheets go stale quickly. StudyTrack keeps the syllabus, the study time and a simple spaced-revision schedule in one place.

## Features

- **Subjects**: add subjects with their approximate GATE weightage (marks). Subjects are sorted by weightage so high-value subjects show first. Deleting a subject also deletes its topics and sessions.
- **Topics**: add topics under a subject, change status with a dropdown, add notes, filter by status, delete topics. Duplicate topic titles inside one subject are blocked.
- **Spaced revision**: when a topic is marked done, its first revision is scheduled 3 days later. Each "Mark revised" pushes the next revision further (3, 7, 15, then 30 days).
- **Study log**: log a session (topic, minutes, date, note). Logging time on a "not started" topic moves it to "in progress" automatically.
- **Dashboard**: overall syllabus percentage, minutes in the last 7 days, total time, revisions due today, and a progress bar per subject.
- **Validation and error handling** on both sides: the React forms check input before sending, and the API validates again and always replies with a clear JSON error.

## Screenshots

| Dashboard | Subjects & Topics | Study Log |
| --- | --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Subjects](docs/screenshots/subjects.png) | ![Study log](docs/screenshots/study-log.png) |

Tests passing on Windows:

![Tests passing](docs/code0/00-tests-pass-windows.jpg)

## Technologies used

- **MongoDB** with **Mongoose** (schemas, validation, indexes, aggregation)
- **Express.js 5** (REST API, async error handling)
- **React 19** with **Vite** (frontend, dev proxy to the API)
- **Node.js** (runtime)
- **Jest** + **Supertest** for API tests
- **Code0 VS Code extension** as the AI development assistant

## Architecture

```
React (Vite, port 5173)
   |  fetch('/api/...')  (Vite proxies /api to port 5000 in development)
   v
Express API (port 5000)
   routes/        -> which URL goes to which controller
   middleware/    -> id validation, 404 handler, central error handler
   controllers/   -> request logic (read input, call model, send JSON)
   models/        -> Mongoose schemas with validation rules
   utils/         -> AppError, pick (allowed fields), revision dates
   |
   v
MongoDB (collections: subjects, topics, studysessions)
```

Data model:

- `Subject` { name (unique), weightage }
- `Topic` { subject -> Subject, title, status, notes, revisionCount, nextRevisionAt }, unique on (subject, title)
- `StudySession` { topic -> Topic, minutes (5 to 600), date (not in the future), note }

Project layout:

```
studytrack/
  server/
    src/
      app.js              Express app (routes + middleware), exported for tests
      server.js           Connects to MongoDB and starts listening
      seed.js             Inserts sample GATE subjects and topics
      config/db.js
      models/             Subject.js, Topic.js, StudySession.js
      controllers/        subject, topic, session, stats controllers
      routes/             subjectRoutes.js, topicRoutes.js, sessionRoutes.js
      middleware/         validateObjectId.js, errorHandler.js
      utils/              AppError.js, pick.js, revision.js
    tests/                api.test.js, setup.js
  client/
    src/
      api.js              one fetch helper for every API call
      App.jsx             tabs + success/error message bar
      components/         Dashboard, SubjectsPage, TopicList, SessionsPage
  docs/screenshots/
```

### API endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| GET / POST | `/api/subjects` | List / create subjects |
| GET / PUT / DELETE | `/api/subjects/:id` | Read / update / delete (cascades) a subject |
| GET | `/api/topics?subject=&status=` | List topics, optional filters |
| POST | `/api/topics` | Create a topic |
| PUT / DELETE | `/api/topics/:id` | Update (title, status, notes) / delete a topic |
| POST | `/api/topics/:id/revise` | Record a revision and schedule the next one |
| GET / POST | `/api/sessions` | List latest 50 / log a study session |
| DELETE | `/api/sessions/:id` | Delete a session |
| GET | `/api/stats` | Dashboard numbers in one call |

Error responses always look like `{ "error": "message", "details": { "field": "message" } }` with status 400 (validation, bad id, bad JSON), 404 (not found), 409 (duplicate) or 500 (unexpected).

## Setup and installation

Prerequisites: Node.js 18 or newer, and MongoDB (either MongoDB Community Server running locally, or a free MongoDB Atlas cluster).

```bash
git clone <this-repo-url>
cd studytrack

# backend
cd server
npm install
cp .env.example .env        # on Windows: copy .env.example .env
# edit .env if your MongoDB is not at mongodb://127.0.0.1:27017

# frontend
cd ../client
npm install
```

`.env` values:

```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/studytrack
```

## Running the application

From the project root, one command starts both the API and the React app (using `concurrently`):

```bash
npm run install-all   # first time only: installs root, server and client packages
npm run seed          # optional: loads sample GATE subjects (clears existing data)
npm run dev           # API on http://localhost:5000 + React on http://localhost:5173
```

Then open http://localhost:5173. Press Ctrl + C once to stop both.

You can also run them separately: `npm run dev` inside `server/` and inside `client/`.

## Testing

```bash
npm test        # from the root, or inside server/
```

The tests use a separate database (`studytrack_test`, or `MONGO_URI_TEST` if set) and clear it before every test. They cover:

- creating, listing, updating and deleting subjects, including cascade delete of topics and sessions
- duplicate subject and topic messages (409), topic notes and the 500 character limit
- unit tests for the revision intervals (`tests/revision.test.js`)
- validation errors (short names, out-of-range weightage, bad status, minutes out of range, future dates)
- 400 for invalid ids and malformed JSON, 404 for missing records and unknown routes, 409 for duplicates
- topic filters by subject and status
- revision scheduling and the rule that only finished topics can be revised
- a session moving a topic from "not started" to "in progress"
- dashboard stats (totals, percent done, minutes this week, due revisions)

I also tested the main flows by hand in the browser: adding a subject and topics, trying a 1-letter topic and a duplicate topic (both show an error), logging a session with 3 minutes (blocked) and then 55 minutes (saved), and marking a due revision as revised.

### Bugs found and fixed during testing

- **Future-date bug for Indian time**: the date input gives `2026-12-18`, which JavaScript reads as midnight UTC. For a user in IST logging a session just after midnight, that time is still in the future in UTC, so the server rejected a valid session. Fixed by sending local midnight (`date + 'T00:00'`) from the client.
- **Mass assignment**: updating a subject with extra fields like `createdAt` would have changed them. Added `utils/pick.js` so each endpoint only accepts its allowed fields, with a test for it.
- **Session order**: two sessions on the same day were shown in random order. Now sorted by date, then by creation time.

## AI development experience (Code0)

I used the **Code0 (CodeZero) VS Code extension** with the GitHub Copilot model provider. My workflow was: commit a clean baseline, add the repository to Code0's team graph so it gets indexed (41 files), give Code0 the tasks, review the plan it proposed, approve it, and then check every change myself with `git diff`, the tests and the browser. Code0 works plan-first: it cannot touch the code until the plan is approved, and the plan lists the exact commands it is allowed to run.

One lesson: at first Code0 kept answering about a different repository I had indexed earlier (a FastAPI project) and said the StudyTrack files did not exist. It was correct that it could not see them. After I added StudyTrack with *Code Zero: Add a Repository to Your Team's Graph*, it worked on the right code.

![Code0 plan for the five tasks](docs/code0/01-plan-five-tasks.jpg)

### Tasks where I used Code0

1. **Understanding the request flow (application understanding).** I asked Code0 to explain, file by file, what happens when a study session is logged. It read `SessionsPage.jsx`, `api.js`, `app.js`, `sessionRoutes.js`, `sessionController.js`, `StudySession.js`, `config/db.js` and `server.js`, and traced the payload from the form to `StudySession.create`, including the schema validation and the automatic `not_started` to `in_progress` change of the topic. **Verified:** I opened each file and followed the same path; the order and the status change matched the code. **Outcome:** a clear picture of the flow, no code changes needed.

2. **Improving an unfriendly error (debugging / error handling).** Adding a duplicate topic showed `Duplicate value for subject, title`. Code0 changed `errorHandler.js` to read MongoDB's `keyPattern` and return "A topic with this title already exists in this subject" or "A subject with this name already exists", keeping the old message as a fallback for other unique keys. **Verified:** I checked that the compound index `{subject, title}` contains `title` and the subject index contains `name`, and added API tests that assert both exact messages (409). **Outcome:** clearer messages in the UI, tests pass.

3. **New UI feature: topic notes (component development).** The API already accepted `notes`, but the UI could not edit them. Code0 added a Notes column to `TopicList.jsx` with an "Edit notes" button, a textarea limited to 500 characters with a live counter, and Save/Cancel using the existing `api.updateTopic`. **Verified:** I saved a note, reloaded the page and saw it come back from MongoDB, and added an API test that 501 characters is rejected with 400. I added a little CSS so the textarea and buttons fit the table. **Outcome:** feature works end to end.

   ![Topic notes editing](docs/screenshots/topic-notes.png)

4. **Unit tests for the revision schedule (testing).** Code0 wrote `server/tests/revision.test.js` with a table test for revision counts 0, 1, 3 and 10 using a fixed start date. **Verified:** I worked out the expected values by hand from `INTERVAL_DAYS = [3, 7, 15, 30]` (3, 7, 30 and 30 days, since counts above 3 stay at 30) and they match. **Outcome:** 4 new passing unit tests; the full suite is now 22 tests.

5. **Refactoring review (refactoring).** I asked whether `Dashboard.jsx`, `TopicList.jsx` and `SessionsPage.jsx` have repeated code worth a helper or custom hook. Code0 recommended **not** extracting one: the components share a try/catch + notify pattern, but their requests, state and refresh rules differ enough that a hook would add indirection instead of simplifying. **Verified:** I compared the three `load()` functions and agree; a generic hook would need several options to cover them. **Outcome:** no refactor, a deliberate decision to keep the code simple.

![Code0 results after approval](docs/code0/03-results-approved.jpg)

## Known limitations

- Single user, no login. Anyone who can open the app can edit the data.
- The revision intervals (3, 7, 15, 30 days) are fixed and not configurable.
- Deleting a subject runs several deletes without a MongoDB transaction, so a crash in the middle could leave some orphan records (a transaction needs a replica set).
- The study log shows only the latest 50 sessions; there is no pagination yet.
- Dates are shown in the browser's time zone; "last 7 days" is calculated on the server clock.
