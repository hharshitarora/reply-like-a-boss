# Reply Like a Boss

As a Founding Engineer, I built Reply Like a Boss—a productivity tool that transforms messages into confident, workplace-safe communication. This project showcases the application of AI to solve everyday professional communication challenges with precision.

## Technical Stack

- **Frontier LLM Orchestration**: OpenAI GPT-4o-mini via Vercel Edge Functions.
- **Frontend**: Chrome Extension (Manifest v3) built with React and Vite.
- **Auth**: Firebase Authentication (Google Sign-In).
- **Database**: Firestore for usage tracking.

## Impact

A high-utility side project that empowers professionals to communicate more assertively, reducing the time spent on editing emails and Slack messages by providing instant, context-aware rewrites.

## Infrastructure

The infrastructure for this project is managed using Terraform.
See the [terraform/](./terraform/) directory for configuration details.

## Installation

```bash
# Clone the repo and install dependencies
npm install
# Build the extension
npm run build
```

## Usage

Load the `dist` folder into Chrome as an unpacked extension. Select any text in your browser, choose a confidence mode, and receive two professional rewrite suggestions instantly.
