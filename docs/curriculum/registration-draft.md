# Registration draft for the new lessons (not applied)

42 lessons would be added to data/curriculum.json. Nothing here has been written to curriculum.json, pathways.json or the database.

Per track: ai-engineering 4, behavioral 4, dsa 3, system-design 31.

Stars come from each lesson's own "Priority" line (the lesson marks them as proposed). The stars decide the pathways: Crash is 5 stars, Standard is 4 or more, Deep is everything.

Tags and companies are left empty on purpose: nothing in the lessons says which companies ask them, and I will not invent that.

## Entries

| Id | Title | Stars | Time | Level | Block (after) | Prereqs |
|---|---|---|---|---|---|---|
| ai28 | Autodiff and Gradient Descent, with Optimizers | ★★★★★ | 75 min | core | block 0 (after ai00) | - |
| ai29 | A Language Model from Scratch, and Training Hygiene | ★★★★★ | 75 min | core | block 0 (after ai28) | ai28 |
| ai30 | Attention and the Transformer Block | ★★★★★ | 90 min | core | block 0 (after ai29) | ai29 |
| ai31 | Pretraining Data and Scaling Laws | ★★★ | 60 min | extended | block 0 (after ai30) | ai29, ai30 |
| be09 | What Staff Engineers Do: Scope and Archetypes | ★★★ | 60 min | advanced | staff (first) | be07, be02 |
| be10 | Writing Engineering Strategy and Design Docs | ★★★ | 70 min | advanced | staff (after be09) | be09, be07 |
| be11 | Operating at Staff: Quality, Alignment and Presenting to Executives | ★★★ | 75 min | advanced | staff (after be10) | be09, be10 |
| be12 | Career Growth: Promotion Packets, Sponsors and Visibility | ★★ | 60 min | advanced | staff (after be11) | be09, be10, be11 |
| ds26 | Sorting and Selection: Merge Sort, Quicksort, Quickselect and Linear Sorts | ★★★★ | 60 min | core | block i (after ds05) | ds05 |
| ds27 | Matrix and Grid Problems: Traversal, Transforms, In-Place Tricks and Grid DP | ★★★★ | 60 min | core | block ii (after ds11) | ds11, ds05 |
| ds28 | Recursion Fundamentals: Base Cases, the Recursion Tree, Stack Depth and the Explicit Stack | ★★★★ | 40 min | core | block iii (first) | ds10 |
| sy45 | Caching Patterns and Consistent Hashing | ★★★★★ | 60 min | core | week 1 (after sy06) | sy01, sy06 |
| sy46 | Time, Clocks and Ordering | ★★★★ | 60 min | core | week 2 (after sy08) | sy07, sy08 |
| sy48 | SLOs, SLIs and Error Budgets | ★★★★★ | 60 min | core | reliability (first) | sy19, sy18 |
| sy49 | Overload, Load Shedding and Cascading Failures | ★★★★★ | 60 min | core | reliability (after sy48) | sy18, sy48 |
| sy50 | Incident Response and Blameless Postmortems | ★★★ | 55 min | extended | reliability (after sy49) | sy48, sy49 |
| sy51 | Scaling Patterns I: Reads, Writes and Contention | ★★★★★ | 70 min | core | scaling (first) | sy07, sy45 |
| sy52 | Scaling Patterns II: Large Blobs, Long-Running Tasks and Real-Time Updates | ★★★★★ | 75 min | core | scaling (after sy51) | sy51, sy10 |
| sy54 | Case Study: Web Crawler | ★★★★ | 75 min | core | case-studies-2 (first) | sy45, sy36 |
| sy55 | Case Study: File Sync and Storage (Dropbox / Google Drive) | ★★★★ | 75 min | core | case-studies-2 (after sy54) | sy35, sy52 |
| sy56 | Case Study: Top-K and Trending (YouTube top videos, hashtags) | ★★★★ | 70 min | core | case-studies-2 (after sy55) | sy39, sy27, sy51 |
| sy57 | Case Study: Maps Routing and ETA (Google Maps) | ★★★★ | 80 min | extended | case-studies-2 (after sy56) | sy43, sy51 |
| sy58 | Case Study: Hotel and Flight Booking (Airbnb / Booking.com) | ★★★★ | 80 min | extended | case-studies-2 (after sy57) | sy42, sy10, sy51 |
| sy59 | Case Study: Online Auction (eBay) | ★★★ | 75 min | extended | case-studies-2 (after sy58) | sy42, sy46, sy52 |
| sy60 | Case Study: Online Judge with Sandboxed Code Execution (LeetCode) | ★★★ | 80 min | extended | case-studies-2 (after sy59) | sy36, sy30, sy13, sy49, sy39 |
| sy61 | Case Study: Video Conferencing (Zoom / Meet, WebRTC) | ★★★ | 85 min | extended | case-studies-2 (after sy60) | sy23, sy16, sy52, sy49 |
| sy62 | Case Study: Music Streaming (Spotify) | ★★★ | 80 min | extended | case-studies-2 (after sy61) | sy25, sy45, sy38, sy35 |
| sy63 | Case Study: Email Service (Gmail) | ★★★ | 85 min | extended | case-studies-2 (after sy62) | sy51, sy52, sy37, sy49 |
| sy64 | Case Study: Food Delivery Dispatch (DoorDash / Swiggy) | ★★★ | 85 min | extended | case-studies-2 (after sy63) | sy43, sy42, sy52 |
| sy65 | Case Study: Live Streaming with Live Comments (Twitch) | ★★★ | 85 min | extended | case-studies-2 (after sy64) | sy52, sy45, sy51, sy49, sy39 |
| sy66 | Case Study: Log Aggregation and Search (ELK / Splunk) | ★★★ | 75 min | extended | case-studies-2 (after sy65) | sy37, sy49, sy07 |
| sy67 | Case Study: Content Delivery Network | ★★★★ | 85 min | extended | case-studies-2 (after sy66) | sy45, sy16, sy34, sy49 |
| sy68 | Case Study: Distributed Lock Service (Chubby, ZooKeeper) | ★★★ | 80 min | extended | case-studies-2 (after sy67) | sy46, sy09, sy49, sy42, sy52 |
| sy69 | Case Study: Dynamo-style Key-Value Store | ★★★★ | 85 min | extended | case-studies-2 (after sy68) | sy45, sy46, sy07, sy08 |
| sy70 | Case Study: Dating App Matching and Swipe Feed (Tinder) | ★★ | 60 min | extended | case-studies-3 (first) | sy43, sy51, sy42 |
| sy71 | Case Study: Fitness Activity Tracking (Strava) | ★★ | 65 min | extended | case-studies-3 (after sy70) | sy43, sy52, sy56 |
| sy72 | Case Study: Multiplayer Game Backend and Matchmaking (online chess) | ★★ | 70 min | extended | case-studies-3 (after sy71) | sy39, sy52, sy45, sy46, sy68 |
| sy73 | Case Study: Price Tracker and Alerts | ★★ | 60 min | extended | case-studies-3 (after sy72) | sy54, sy30, sy33, sy51 |
| sy74 | Case Study: News Aggregator | ★★★ | 55 min | extended | case-studies-3 (after sy73) | sy54, sy56 |
| sy75 | Case Study: Feature Flags and Config Service | ★★★ | 55 min | extended | case-studies-3 (after sy74) | sy45, sy49, sy51 |
| sy76 | Case Study: Social Graph and "People You May Know" | ★★★ | 55 min | extended | case-studies-3 (after sy75) | ds11, sy45, sy56 |
| sy77 | Case Study: DNS at Scale | ★★★ | 55 min | extended | case-studies-3 (after sy76) | sy45, sy67, sy49 |

## New blocks

- Reliability Engineering (system-design), placed after block "week 3"
- Scaling Patterns (system-design), placed after block "reliability"
- Case Study Library: Core and Real-Product Designs (system-design), placed after block "creator-hld"
- Case Study Library: Lower-Frequency Designs (system-design), placed after block "case-studies-2"
- Staff Scope (behavioral), placed after block "block 4"

## Checks

No problems found.
