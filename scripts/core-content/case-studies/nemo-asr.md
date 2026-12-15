An end-to-end, full-stack streaming pipeline integrating an Angular frontend with an NVIDIA NeMo ASR server via Java Spring Boot WebSockets for real-time speech recognition.

## The problem
Processing live audio data requires low-latency, bi-directional communication channels. Standard HTTP protocols introduce too much delay for streaming voice data, causing lag between user speech and live text transcriptions while complicating the pipeline between frontend UIs and hardware-accelerated AI models.

## Engineering features & direct impact

* Low-latency WebSocket middleware: Deployed a full-duplex Java Spring Boot WebSocket server to handle concurrent, bi-directional audio binary streaming and immediate text transcription returns.
* Hardware-accelerated AI bridge: Connected the core enterprise Java middleware layer to a standalone, Python-based NVIDIA NeMo Automatic Speech Recognition (ASR) engine for high-throughput voice processing.
* Reactive streaming frontend: Architected an asynchronous Angular application that captures live user audio inputs, streaming chunked binary packets across the tech stack without blocking the UI thread.
* Cross-stack event coordination: Standardized internal data models between the TypeScript frontend, Java orchestration engine, and Python AI service to maintain cross-stack message order and structural consistency.


## The bottom line

* The system: Connected an Angular client interface directly to deep learning hardware nodes using a scalable, reactive WebSocket framework.
* The business: Delivered a responsive, real-time speech-to-text platform tailored to client requirements, transcribing speech as it is spoken.

## Technical stack
* NVIDIA NeMo Automatic Speech Recognition (ASR)
* Python
* Angular
* Java and Spring Boot

## Links
1. https://github.com/usman2x/nemo_asr_websocket
2. https://github.com/usman2x/websocket-poc
3. https://github.com/usman2x/audio-transcription-app
