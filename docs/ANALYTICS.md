# Analytics

meanwhile.aidenjang.com reports aggregate traffic and a small closed set of actions to Cloudflare
Analytics Engine's existing `aidenjang_events` dataset. No additional provider is used.

The public globe keeps Cloudflare Web Analytics for traffic and performance.
Its URL fragments are not sent by that beacon. The first-party endpoint below
receives only the selected usage events, so page views are not double-counted.
Private apps elsewhere block Cloudflare's automatic URL beacon through their Content Security Policy. Their browser calls only
`/api/analytics`, with credentials omitted and no referrer. Payloads contain fixed page
categories or named actions, never URLs, query strings, fragments, room/share codes,
record/account IDs, notes, names, location or form values. GPC and Do Not Track suppress
browser events. Local development and preview hosts do not report.

The Worker checks the origin, allows at most 256 bytes, rejects extra fields and unknown
categories, and uses a separate 60/minute per-IP edge limiter. IPs are used for abuse
control, never written to the analytics dataset. Missing bindings and telemetry failures
do not break product operations. Browser counters are best effort, not unique-user or
account counts; do not present them as retention or exact billing data.

- Page categories: globe, other.
- Bare actions: event_opened, source_filter_changed, replay_started, share_created, archive_opened,
  explore_opened, clip_created.
- Live discovery counts shortcut_opened for the three direct links, suggestion_opened for
  the suggested activity and local_report_opened for the full city report.
- favorite_added and favorite_removed count city star changes in My Earth. view_saved counts
  persisted Live shelf additions, excluding undo and temporary entries. view_reopened counts
  a request to open a Live shelf item from Saved.
- briefing_returned counts the first My Earth opening per document with an existing local
  report time at least 30 minutes old. The time stays on the device. Reloads can qualify
  again. A visitor who has never opened a report cannot qualify.
- Other Live actions include pair_opened, pair_compared, highlights_opened, reminder_created,
  week_opened, week_completed, history_opened, history_selected, postcard_opened,
  postcard_created, tour_controls_opened and tour_completed.
- scene_selected: the fixed live/depth/night category, from an explicit scene choice.
- story_opened, playback_started, story_left_early: a public story catalogue id. Playback counts the
  first explicit Play/Replay action per visit, not autoplay or pauses. Early leaving means under five
  visible seconds before switching or closing the view; it does not establish why someone left.
- journey_started, journey_completed: a fixed guided-path id. Completion requires Finish journey.

No visitor identifier or individual event trail is stored. These totals support comparisons of
entries and actions, not per-person funnels or a measured retention rate. Saved cities, searches,
coordinates, timestamps, bookmarks and files are never event fields.

Dataset columns: `index1/blob1` app, `blob2` event, `blob3` fixed page category for
`page_view` or the fixed scene/story/journey category, `blob4` empty, `double1` count. Existing app-specific product events keep
their established columns. Use `SUM(_sample_interval * double1)` for sampled totals.

```sql
SELECT 'meanwhile' AS app, blob2 AS event, blob3 AS category,
       SUM(_sample_interval * double1) AS events
FROM aidenjang_events
WHERE timestamp >= NOW() - INTERVAL '7' DAY
  AND blob1 IN ('meanwhile', 'everythingisfine')
GROUP BY event, category
ORDER BY app, events DESC
```

Cloudflare dashboard → Storage & databases → Analytics Engine → `aidenjang_events`
→ Studio. Filter `blob1` to `meanwhile` for new events. The query above also includes
records from before the rename. Browser-only events remain affected by blockers
and offline use. Ordinary operational request logs remain separate; this change does
not erase historical analytics URLs.

Verify before release: schema rejects IDs/prose/unknown fields, body limits and cross-origin
requests are enforced, offline reporting does not affect the app, and a built-browser
request contains only the fixed event and no Referer or Cookie headers. Check each private app's deployed Content Security Policy blocks the external Cloudflare
beacon. The free Cloudflare plan does not offer hostname-specific injection rules;
the injected script may still appear in HTML but must not execute on private apps.
Keep automatic public-site measurements set to exclude EU visitors.

## Private activity report

Export the aggregate query above as CSV with the header row. Set INPUT to the path of the CSV
and OUTPUT to a new HTML file in a private folder. From the repository root, run
`node tools/activity.mjs < "$INPUT" > "$OUTPUT"` and open the resulting HTML file locally. Keep both files outside the repository and deployed
assets. The report sums categories by action over the exported period. It includes no scripts,
network requests, credentials or individual event records.
