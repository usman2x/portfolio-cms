A cloud-agnostic metadata management and data lineage framework supporting 40+ enterprise data technologies, automating end-to-end data discovery, transformation tracking, and regulatory governance.

## The problem
Enterprise organizations lack central visibility into their distributed data assets across fragmented cloud and on-premise ecosystems. This opacity breaks data lineage tracking, increases vulnerability to compliance penalties, and forces reliance on expensive third-party tools to map data dependencies.

## Engineering features & direct impact

* Serverless query & ADF lineage parser: Extracted pipeline metadata from complex, parameterized Azure Data Factory instances alongside Azure Synapse serverless SQL queries to map dynamic relationships and end-to-end data journeys.
* Unified Snowflake cataloging connector: Integrated streams, security tagging, and relationship cataloging directly into a single Snowflake scanner, eliminating customer reliance on external lineage-tracking utilities.
* Cloud-agnostic Databricks scanner: Designed modular, secure Databricks metadata extractors that maintain cross-cloud compatibility across both AWS and Azure environments.
* External lineage cross-cataloger: Led the core integration layer for dbt, Databricks, and Azure Synapse, standardizing distinct metadata schemas into a unified, normalized governance format.
* Optimized memory ETL pipelines: Restructured embedded H2 database query indexes and refactored Groovy/Python scripts, slashing operational memory consumption while accelerating scanner execution speeds by 10% to 20%.
* System-wide vulnerability hardening: Identified and fixed SQL injection vulnerabilities across 25+ data platform scanners.
* High-availability GitOps migration: Migrated legacy Jenkins pipelines over to automated GitLab CI/CD workflows, cutting developer maintenance overhead.


## The bottom line

* The system: Automated data discovery across a plug-and-play matrix of 40+ modern enterprise technologies, incorporating automated vulnerability patching and optimized stream processing.
* The business: Minimized client churn by accelerating product delivery timelines, reducing data management costs, and mapping complete, compliance-ready impact analysis maps.

## Technical stack
* Java11
* Akka Stream
* Apache Kafka
* Databricks
* Python and Groovy

## Links
1. https://alexsolutions.com
