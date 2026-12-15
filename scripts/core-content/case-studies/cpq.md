An end-to-end Product Configurator (CPQ) engine integrated directly into a German manufacturer's CRM, cutting quotation processing time from days to hours.

## The problem
Quoting complex industrial, domestic, and sewerage pumping systems required days of manual configuration, stalling the sales cycle. The existing infrastructure lacked native multi-quote capabilities, forcing reliance on third-party tools to group and manage massive, multi-level product quotes.

## Engineering features & direct impact

* Integrated CRM configurator engine: Embedded a complete Configure, Price, Quote (CPQ) system into the native CRM portal, enabling sales teams to configure complex pumps for household, industrial, and sewerage applications in hours instead of days.
* In-memory pub-sub engine: Processed simultaneous quotation requests through a custom in-memory Pub-Sub model, allowing users to create, update, and manage multiple complex quotes concurrently without system lag.
* Native quote grouping framework: Implemented structural quotation grouping and subgrouping capabilities directly into the core application layer, eliminating dependencies on expensive third-party tools.
* Persistent JSON data layer: Powered a custom, multi-level expanding frontend interface using a lightweight Java 8 JSON storage backend, optimizing the speed at which clients view and manipulate identical pump configurations.
* Technical team leadership: Scaled delivery capabilities by vetting over 20 candidates, onboarding 5+ engineers, and establishing knowledge-sharing pipelines that drastically cut team onboarding cycles.

## Technical stack
* Java
* Spring MVC
* JavaScript

## Links
* https://www.tacton.com/buyer-centric-smart-factory
* https://wilousa.portal-center.intelliquip.com/
