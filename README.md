# AI Digital Twin

A full-stack conversational AI web app that acts as your personal **Digital Twin** — grounded in your professional facts, summary, LinkedIn profile, and communication style.

The repository supports two LLM backend variants by branch:
- **`main`** — OpenAI (`gpt-4o-mini`)
- **`AWS-Bedrock-adjustment-w2d3`** — AWS Bedrock (`converse` API, defaulting to Amazon Nova 2 Lite)

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149eca?logo=react)](https://react.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python_3.13+-009688?logo=fastapi)](https://fastapi.tiangolo.com/)
[![OpenAI](https://img.shields.io/badge/OpenAI-main-412991?logo=openai)](https://platform.openai.com/)
[![AWS Bedrock](https://img.shields.io/badge/AWS-Bedrock_%2B_Lambda_%2B_S3-ff9900?logo=amazonaws)](https://aws.amazon.com/bedrock/)

[Features](#features) • [Architecture](#architecture) • [Quick Start](#quick-start) • [Configuration](#configuration) • [API Reference](#api-reference) • [Deployment](#deployment)

---

## Features

- **Persona-Grounded Responses** — Builds a dynamic system prompt from your structured facts, bio summary, communication style notes, and LinkedIn PDF.
- **Dual LLM Support** — Runs against OpenAI (`main`) or AWS Bedrock (`AWS-Bedrock-adjustment-w2d3`) behind the same FastAPI endpoints.
- **Persistent Session Memory** — Keeps conversation context across turns (`10` messages on `main`; `50` messages / 25 exchanges on `AWS-Bedrock-adjustment-w2d3`), stored locally as JSON or in Amazon S3.
- **Static Frontend** — Built with Next.js 16, React 19, and Tailwind CSS v4 with static export (`output: 'export'`) for simple CDN/S3 hosting.
- **Serverless-Ready Backend** — FastAPI app wrapped with `Mangum` and packaged via Docker for one-step AWS Lambda deployment.

## Architecture

```mermaid
flowchart LR
    User["Visitor (Browser)"] --> FE["Next.js Static UI\nfrontend/components/twin.tsx"]
    FE -- "POST /chat" --> API["FastAPI Backend\nbackend/server.py"]

    subgraph AWS["Optional Serverless Runtime"]
        Lambda["AWS Lambda + Mangum\nbackend/lambda_handler.py"]
    end

    Lambda -. wraps .-> API

    API --> Prompt["Prompt Builder\ncontext.py + resources.py"]
    Prompt --> Data["Persona Files\nbackend/data/*"]
    API --> OpenAI["OpenAI (main)\ngpt-4o-mini"]
    API --> Bedrock["AWS Bedrock (AWS-Bedrock-adjustment-w2d3)\nbedrock-runtime converse API"]
    API --> Local["Local JSON\nMEMORY_DIR/*.json"]
    API --> S3["Amazon S3\nUSE_S3=true"]
```

| Layer | Technology | Entry Point |
| --- | --- | --- |
| **Frontend** | Next.js 16, React 19, TypeScript, Tailwind CSS v4 | [`frontend/components/twin.tsx`](frontend/components/twin.tsx) |
| **Backend API** | FastAPI, Pydantic, OpenAI SDK (`main`) / `boto3` Bedrock (`AWS-Bedrock-adjustment-w2d3`) | [`backend/server.py`](backend/server.py) |
| **Persona Loader** | `pypdf`, JSON/text loaders | [`backend/resources.py`](backend/resources.py), [`backend/context.py`](backend/context.py) |
| **Serverless** | AWS Lambda (`Mangum` adapter) + Docker packager | [`backend/lambda_handler.py`](backend/lambda_handler.py), [`backend/deploy.py`](backend/deploy.py) |
| **Memory** | Local JSON files or Amazon S3 (`boto3`) | `memory/` or `S3_BUCKET` |

## Quick Start

### Prerequisites

- **Python 3.13+** (`uv` recommended, or `pip`)
- **Node.js 20+** and `npm`
- **LLM Access**:
  - `main`: OpenAI API key
  - `AWS-Bedrock-adjustment-w2d3`: AWS credentials (env vars, AWS CLI profile, or Lambda IAM role) with `bedrock:InvokeModel` permission

### 1. Set up your persona data

Personal files in `backend/data/` are gitignored by [`backend/.gitignore`](backend/.gitignore). Start from the included templates:

```bash
cp backend/data/facts_example.json backend/data/facts.json
cp backend/data/summary_example.txt backend/data/summary.txt
cp backend/data/style_example.txt backend/data/style.txt
```

Edit those files with your own details, and optionally add `backend/data/linkedin.pdf`.

### 2. Configure environment variables

Create a `.env` file in the repository root matching your branch:

**`main` (OpenAI):**

```env
OPENAI_API_KEY=sk-your-api-key
CORS_ORIGINS=http://localhost:3000
USE_S3=false
MEMORY_DIR=../memory
```

**`AWS-Bedrock-adjustment-w2d3` (AWS Bedrock):**

```env
DEFAULT_AWS_REGION=us-east-1
BEDROCK_MODEL_ID=global.amazon.nova-2-lite-v1:0
CORS_ORIGINS=http://localhost:3000
USE_S3=false
MEMORY_DIR=../memory
```

### 3. Run the backend

Using `uv`:

```bash
cd backend
uv sync
uv run uvicorn server:app --reload --host 0.0.0.0 --port 8000
```

Or with `pip`:

```bash
cd backend
pip install -r requirements.txt
python server.py
```

The API runs at `http://localhost:8000`.

### 4. Run the frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

> [!NOTE]
> [`frontend/components/twin.tsx`](frontend/components/twin.tsx) currently posts to the deployed AWS API Gateway `/chat` URL. Update the `fetch` URL in `twin.tsx` to `http://localhost:8000/chat` when testing against your local backend.

## Configuration

### Persona Files (`backend/data/`)

| File | Required | Purpose |
| --- | --- | --- |
| `facts.json` | Yes | Structured facts including `full_name` and `name` |
| `summary.txt` | Yes | Narrative overview of your background and experience |
| `style.txt` | Yes | Guidelines for tone and communication style |
| `linkedin.pdf` | No | Exported LinkedIn profile PDF (gracefully skipped if absent) |

### Environment Variables

#### Shared

| Variable | Default | Description |
| --- | --- | --- |
| `CORS_ORIGINS` | `http://localhost:3000` | Comma-separated list of allowed CORS origins |
| `USE_S3` | `false` | Set to `true` to persist conversation history in S3 |
| `S3_BUCKET` | `""` | Target S3 bucket name (required when `USE_S3=true`) |
| `MEMORY_DIR` | `../memory` | Local directory for session JSON files when `USE_S3=false` |

#### `main` Branch (OpenAI)

| Variable | Default | Description |
| --- | --- | --- |
| `OPENAI_API_KEY` | — | **Required.** OpenAI API key |

#### `AWS-Bedrock-adjustment-w2d3` Branch (AWS Bedrock)

| Variable | Default | Description |
| --- | --- | --- |
| `DEFAULT_AWS_REGION` | `us-east-1` | AWS region for the `bedrock-runtime` client |
| `BEDROCK_MODEL_ID` | `global.amazon.nova-2-lite-v1:0` | Bedrock model or inference profile ID passed to `converse()` |

## API Reference

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/` | Service metadata, memory flag, and active storage (`local` or `S3`); also returns `ai_model` on the Bedrock branch |
| `GET` | `/health` | Health check (`{"status": "healthy", "use_s3": ...}`, plus `bedrock_model` on the Bedrock branch) |
| `POST` | `/chat` | Send a message and receive a reply with a `session_id` |
| `GET` | `/conversation/{session_id}` | Fetch stored message history for a session |

**Example request:**

```bash
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Tell me about your background."}'
```

## Deployment

### Backend → AWS Lambda

Requires Docker. Package the app, dependencies, and `backend/data/` for `linux/amd64` (`public.ecr.aws/lambda/python:3.12`):

```bash
cd backend
python deploy.py
```

Upload `backend/lambda-deployment.zip` to AWS Lambda and set the handler to `lambda_handler.handler`. On the Bedrock branch, ensure the Lambda execution role has `bedrock:InvokeModel` permission (and S3 permissions if `USE_S3=true`).

### Frontend → Static Hosting

```bash
cd frontend
npm run build
```

Upload the generated `frontend/out/` directory to S3, CloudFront, or any static host.

## Project Structure

<details>
<summary>View repository tree</summary>

```text
twin/
├── backend/
│   ├── data/
│   │   ├── facts_example.json     # Persona facts template
│   │   ├── style_example.txt      # Communication style template
│   │   └── summary_example.txt    # Professional summary template
│   ├── context.py                 # System prompt builder
│   ├── deploy.py                  # Docker-based AWS Lambda packager
│   ├── lambda_handler.py          # Mangum entrypoint for AWS Lambda
│   ├── pyproject.toml             # Python dependencies (Python >= 3.13)
│   ├── requirements.txt           # Pip requirements for Lambda builds
│   ├── resources.py               # Loads persona data from backend/data/
│   └── server.py                  # FastAPI application
├── frontend/
│   ├── app/                       # Next.js App Router pages & layout
│   ├── components/
│   │   └── twin.tsx               # Chat interface component
│   ├── next.config.ts             # Static export & Turbopack config
│   └── package.json               # Node dependencies & scripts
├── memory/                        # Local session storage (gitignored *.json)
├── .cursorignore
└── .gitignore
```

</details>
