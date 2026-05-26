# 🤖 VANESSA — Voice AI Acquisition System

Vanessa was an **AI-driven voice acquisition agent** that autonomously engaged and qualified leads through real-time phone conversations.  
It integrated **Twilio** or **Vapi** telephony, performed **speech-to-text**, and applied **NLP-based intent and sentiment analysis** to understand and act on each caller’s responses.

---

## ✨ Key Features

- 🎙️ **Autonomous Lead Qualification:**  
  Managed live conversations through an adaptive **XState** state machine, dynamically steering the dialogue based on caller intent and confidence.

- ☎️ **Multi-Provider Telephony:**  
  Supported both **Twilio** and **Vapi** through a modular provider interface, allowing seamless switching between telephony backends.

- 🧠 **Intent & Sentiment Analysis:**  
  Used lightweight NLP models to classify intent (`SELLING`, `NOT_SELLING`, `LATER`, `DNC`) and extract contextual slots such as **price**, **location**, **condition**, and **timing**.

- 🗓️ **Call-Later Scheduling:**  
  Implemented a “Call Later” workflow that automatically scheduled follow-up calls for interested but unavailable leads, stored in PostgreSQL and queued for next-day execution.

- 📍 **Google Maps Integration:**  
  Extracted and validated locations mentioned by callers using **Google Maps Geocoding API**, ensuring accurate mapping of property addresses and service regions.

- 📊 **Scalable Campaign Management:**  
  Supported **10 concurrent campaigns** through Kafka-streamed microservices coordinating call events, transfers, and live dashboards.

- 🖥️ **Operator Dashboard:**  
  Provided a **React + Next.js** web dashboard for campaign orchestration, call monitoring, and dynamic question-flow design.

- 🚫 **Do-Not-Call (DNC) Enforcement:**  
  Enforced DNC compliance through both **pre-dial checks** and **runtime phrase detection**, preventing calls to restricted numbers.

- ⚡ **Realtime Monitoring:**  
  Used **socket.io** for instant call updates and **PostgreSQL + Prisma** for persistent event logging.

---

## 🏗️ Architecture Overview

```
apps/
  api/       → Express backend (Twilio/Vapi webhooks, Kafka, Prisma, socket.io)
  web/       → React/Next.js operator dashboard
packages/
  dialog/    → XState call-flow machine
  nlp/       → Intent detection & slot extraction
  core/      → Shared provider definitions
prisma/     → Database schema & migrations
```

---

## 🧰 Tech Stack

| Category | Technologies |
|-----------|---------------|
| **Languages** | TypeScript, JavaScript |
| **Frameworks** | Node.js (Express), React (Next.js), XState |
| **Database** | PostgreSQL via Prisma ORM |
| **Messaging** | Kafka |
| **Telephony** | Twilio / Vapi |
| **APIs** | Google Maps Geocoding |
| **Realtime** | socket.io |
| **Caching** | Redis |
| **Containerization** | Docker + docker-compose |

---

## 🚀 Deployment

Vanessa’s services were containerized using **Docker** and deployed as distributed microservices communicating via **Kafka**.  
Twilio webhooks were securely exposed through HTTPS, and the platform’s configuration allowed provider toggling (`mock`, `twilio`, or `vapi`) using environment variables.

---

## 🔁 Workflow Summary

1. 📞 **Call Initiation:**  
   Inbound or outbound calls were handled through Twilio or Vapi.

2. 🗣️ **Speech Processing:**  
   Caller speech was transcribed, analyzed for sentiment, and passed through the NLP pipeline for intent classification.

3. 🧩 **Decision Flow:**  
   - If the user was selling → Vanessa collected price, condition, and location (validated via Google Maps).  
   - If the user wanted a callback → scheduled a follow-up using the Call-Later module.  
   - Otherwise → logged the intent and gracefully ended the call.

4. 🔄 **Realtime Updates:**  
   Every state transition was broadcast via **socket.io** to the dashboard, showing live call status and metadata.

---

## 📈 Impact

- Automated the **entire lead-qualification process**, reducing manual screening time by over 70%.  
- Enabled **10+ concurrent campaigns** without operator bottlenecks.  
- Improved lead accuracy with verified location data and structured NLP-driven qualification.  
- Delivered a **centralized dashboard** for operators to visualize live campaign progress.
