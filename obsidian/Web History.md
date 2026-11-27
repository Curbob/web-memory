# Web History

Dashboard for notes written by Web Memory. Needs the **Dataview** community plugin.
Copy this file anywhere in your vault. If you changed `notes_folder`, replace `"Web"` below.

## Last 7 days
```dataview
TABLE WITHOUT ID file.link AS Page, domain AS Site, type AS Type, last_visited AS "Last visit"
FROM "Web"
WHERE url AND date(last_visited) >= date(today) - dur(7 days)
SORT last_visited DESC
```

## Tools I've looked at
```dataview
TABLE WITHOUT ID file.link AS Tool, tags AS Tags, first_visited AS "First seen"
FROM "Web"
WHERE type = "tool"
SORT first_visited DESC
LIMIT 50
```

## Most visited
```dataview
TABLE WITHOUT ID file.link AS Page, visits AS Visits, domain AS Site
FROM "Web"
WHERE visits > 1
SORT visits DESC
LIMIT 25
```

## Top tags
*Needs "Enable JavaScript queries" turned on in Dataview settings.*
```dataviewjs
const counts = {};
for (const p of dv.pages('"Web"').where(p => p.url)) {
  for (const t of (p.tags ?? [])) counts[t] = (counts[t] ?? 0) + 1;
}
dv.table(["Tag", "Pages"],
  Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([t, n]) => ["#" + t, n]));
```

## Waiting for a summary
```dataview
LIST
FROM "Web"
WHERE summary_status = "pending"
```
