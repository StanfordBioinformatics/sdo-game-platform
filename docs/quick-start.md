# Quick start

## Start locally
Use Node.js 22 or newer. From this generated game directory:

```bash
npm run verify
npm run check
npm start
```

Open the exact printed address, normally `http://127.0.0.1:4175`. Do not double-click the HTML file. Keep the Terminal open. Stop with Control+C. There is no npm install step for runtime or Node tests.

Port already busy? Stop a previous demo, or use:

```bash
PORT=4176 npm start
```

Use the same protocol, hostname, port and browser profile to resume the same local saved game. Changing the port or switching between localhost and 127.0.0.1 creates a different browser storage origin. An empty session on a different origin does not mean the earlier one was deleted.

## What happens
The original hero/story selection screen opens without a login. Select Sinbad or Leila, then start. The original pre-survey appears before gameplay. Walk through the route, meet teachers, study the slides and life examples, play optional mini-games, and answer the quizzes. The Grand Hall challenge and post-survey finish Story 1.

## Results
The small **Local save** menu exports the current browser's results or resets only this edition's storage. Exported files belong outside the source repository. Clearing site data or using private browsing can remove local progress. Browser storage is not a backup.
