# content/

Hand-edited copy that ships with the app. No code changes needed: edit the JSON and redeploy.

## updates.json

Feeds the dashboard's Updates page (`/updates`): `currentUpdates` fill the **Just shipped** cards, and `futureGoals` fill the **Short term** and **Long term** roadmap cards.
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
      "status": "exploring",                     // "in-progress" | "planned" | "exploring" | "later"
      "term": "long"                             // "short" | "long"
    }
  ]
}
```

When a future goal ships, delete it from `futureGoals` and add it to the top of `currentUpdates`.
Items missing a `title` are skipped. An unknown `status` falls back to "planned" and logs a warning in the browser console. A missing or unknown `term` puts "in-progress" and "planned" goals in Short term and the rest in Long term.
