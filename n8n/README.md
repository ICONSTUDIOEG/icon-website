# n8n workflows

`icon-website-stats.json` counts views of each exploration and downloads of each PDF.

- The site posts one event per view or download to `/webhook/icon-track`; the workflow appends a row to the **Events** tab of a Google Sheet (time, event, item, page, referrer). No names, IP addresses or cookies are stored.
- The site reads `/webhook/icon-stats`, which returns only the totals that have reached 100. Smaller numbers stay in the sheet.

To install: create a Google Sheet with a tab named `Events` and the header row `time | event | item | page | referrer`, import the JSON in n8n, paste the sheet link into both Google Sheets nodes, connect your Google account, and activate the workflow.

This folder is not published on the website.
