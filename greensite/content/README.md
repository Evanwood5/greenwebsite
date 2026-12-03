# content/

Hand-edited copy that ships with the app. No code changes needed: edit the JSON and redeploy.

## updates.json

Feeds the **Current updates** and **Future goals** cards on the dashboard's Updates page (`/updates`).
Items render in the order written, so put the newest first.

```jsonc
{
  "currentUpdates": [
    {
      "title": "Saved jobs page",                // short feature name
      "description": "One sentence on what it does.",
      "date": "2026-12-01"                       // YYYY-MM-DD, shown as "Dec 1"
    }
  ],
  "futureGoals": [
    {
      "title": "Salary insights",
      "description": "One sentence on what it will do.",
      "status": "exploring"                      // "in-progress" | "planned" | "exploring"
    }
  ]
}
```

When a future goal ships, delete it from `futureGoals` and add it to the top of `currentUpdates`.
Items missing a `title` are skipped. An unknown `status` falls back to "planned" and logs a warning in the browser console.
