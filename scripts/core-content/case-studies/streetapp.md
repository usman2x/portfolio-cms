Transformed an unoptimized, "vibe-coded" P2P marketplace into a data-backed AI product, with 80% of users retained, and launched the platform's first subscription model.

## The problem
The early-stage platform suffered from slow feature delivery, low team morale, and an inconsistent FastAPI codebase. Memory leaks, data duplication, and a lack of telemetry left management without the user journey or AI consumption data needed to build monetization engines.

## Engineering features & direct impact

* FastAPI standardization & refactoring: Restructured fragmented FastAPI repositories into a uniform architecture with strict directory organization, eliminating technical debt and resolving persistent database session leaks.
* Data consistency & integrity layer: Fixed data reflection and duplication bugs within the database layer, implementing automated QA checks to validate queries and keep records reliable.
* User journey telemetry: Built an end-to-end event-tracking pipeline that maps funnel friction points, giving management the user behavior data behind the retention work.
* AI observability & monitoring: Deployed a dedicated AI observability layer to track runtime prompts, system performance, and consumption metrics for optimal platform governance.
* Monetization engine & premium plans: Engineered a subscription billing infrastructure and premium feature gates, allowing high-tier users to buy plans without overloading core services.
* High-level ad lifecycle systems: Re-architected the ad publishing and delivery workflow to increase item visibility while controlling free-tier system resource consumption.
* Agile velocity & AI tooling: Streamlined sprint rituals and introduced AI-assisted coding through structured Cursor guidelines, accelerating engineering velocity with the exact same team size.

## The bottom line

* The system: Upgraded an unstable codebase into a structured, observable AI platform with built-in telemetry and a zero-downtime refactoring deployment cycle.
* The business: Shifted operations from guesswork to data-backed execution, keeping 80% of users retained and launching premium subscriptions.

## Technical stack
* FastAPI
* PostgreSQL (pgvector)
* OpenAI
* LangChain
* Flutter

## Links
1. https://streetapp.com
