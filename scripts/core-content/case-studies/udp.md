An enterprise big data ecosystem engineered for Walmart, abstracting infrastructure complexities via YAML-driven and low-code ETL pipelines running on Apache Beam, Spark, and managed Apache Airflow.

## The problem
Building enterprise-grade big data pipelines manually forced engineering teams to manage fragmented data infrastructure, complex scheduling systems, and custom database connectors. This lack of standardization slowed down development velocity, increased production vulnerabilities, and obscured execution visibility.

## Engineering features & direct impact

* Low-code ingestion engine: Integrated diverse database protocols, Kafka data streams, RESTful APIs, and flat-file assets into an abstracted ingestion layer, allowing self-service pipeline creation via declarative YAML workflows.
* Orchestrated job telemetry: Embedded fault-tolerant Notebook and workflow APIs directly into managed Apache Airflow instances, exposing deep, real-time metrics on executing Apache Beam and Spark big data jobs.
* Automated validation framework: Executed automated, end-to-end integration tests for high-volume ETL use cases, significantly cutting down manual validation cycles while maintaining system accuracy.
* Hardened security & CI/CD pipelines: Embedded SonarQube quality gates directly inside automated deployment pipelines, reducing P1 severity bugs and OWASP web vulnerabilities across codebases.
* Rigorous coverage optimization: Drove test suite engineering across multiple backend source repositories, expanding overall test code coverage from 10% to 80%.
* Agile engineering leadership: Directed cross-functional sprint execution pipelines under strict production SLA metrics, with no operational escalations during critical system upgrades.

## The bottom line

* The system: Delivered a centralized, secure data orchestration ecosystem for large enterprise data volumes through standardized Spark and Airflow templates.
* The business: Shifted engineering teams away from manual data infrastructure management, accelerating time-to-production while raising code coverage to 80%.

## Technical stack
* Java 8
* Spring Boot
* ReactJs
* Apache Kafka
* Apache Beam
* Apache Spark
