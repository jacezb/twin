# AI Digital Twin

A full-stack conversational AI web app that acts as your personal **Digital Twin** — grounded in your professional facts, summary, LinkedIn profile, and communication style, powered by **AWS Bedrock** and deployed to AWS with **Terraform**.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149eca?logo=react)](https://react.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python_3.13+-009688?logo=fastapi)](https://fastapi.tiangolo.com/)
[![AWS Bedrock](https://img.shields.io/badge/AWS-Bedrock_%2B_Lambda_%2B_S3_%2B_CloudFront-ff9900?logo=amazonaws)](https://aws.amazon.com/bedrock/)
[![Terraform](https://img.shields.io/badge/Terraform-IaC-844fba?logo=terraform)](https://www.terraform.io/)

[Features](#features) • [Architecture](#architecture) • [Quick Start](#quick-start) • [Configuration](#configuration) • [API Reference](#api-reference) • [Deployment](#deployment)

---

## Features

- **Persona-Grounded Responses** — Builds a dynamic system prompt from your structured facts, bio summary, communication style notes, and LinkedIn PDF.
- **AWS Bedrock Integration** — Uses the `bedrock-runtime` `converse` API (defaulting to `global.amazon.nova-2-lite-v1:0` locally, configurable per environment via `BEDROCK_MODEL_ID`).
- **Persistent Session Memory** — Keeps conversation context across turns (up to 50 messages / 25 exchanges), stored locally as JSON or in Amazon S3.
- **Static Frontend with Markdown Rendering** — Built with Next.js 16, React 19, TypeScript, Tailwind CSS v4, and `react-markdown` (`output: 'export'`) for S3 + CloudFront hosting.
- **Infrastructure as Code & Automated Deployment** — Provisioned with Terraform (`terraform/`) across `dev`, `test`, and `prod` workspaces, with PowerShell and Bash scripts, GitHub Actions CI/CD (`.github/workflows/`), and a standalone private S3 data store (`terraform-data-store/`) for persona files used in public-repo builds (plus optional Route 53 + ACM custom domain).

## Architecture

```mermaid
flowchart LR
    User["Visitor (Browser)"] --> CF["CloudFront (+ Optional Route 53 / ACM)"]
    CF --> S3Web["S3 Static Frontend\nfrontend/out"]
    User -- "POST /chat (NEXT_PUBLIC_API_URL)" --> APIGW["API Gateway HTTP API"]
    APIGW --> Lambda["AWS Lambda + Mangum\nbackend/lambda_handler.py"]
    Lambda --> API["FastAPI Backend\nbackend/server.py"]

    API --> Prompt["Prompt Builder\ncontext.py + resources.py"]
    Prompt --> Data["Persona Files\nbackend/data/*"]
    API --> Bedrock["AWS Bedrock\nbedrock-runtime converse API"]
    API --> Local["Local JSON\nMEMORY_DIR/*.json"]
    API --> S3Mem["Amazon S3\nUSE_S3=true"]
```

| Layer | Technology | Entry Point |
| --- | --- | --- |
| **Frontend** | Next.js 16, React 19, TypeScript, Tailwind CSS v4, `react-markdown` | [`frontend/components/twin.tsx`](frontend/components/twin.tsx), [`frontend/components/markdown-renderer.tsx`](frontend/components/markdown-renderer.tsx) |
| **Backend API** | FastAPI, Pydantic, `boto3` (`bedrock-runtime` `converse` API) | [`backend/server.py`](backend/server.py) |
| **Persona Loader** | `pypdf`, JSON/text loaders | [`backend/resources.py`](backend/resources.py), [`backend/context.py`](backend/context.py) |
| **Serverless** | AWS Lambda (`Mangum` adapter) + Docker packager | [`backend/lambda_handler.py`](backend/lambda_handler.py), [`backend/deploy.py`](backend/deploy.py) |
| **Memory** | Local JSON files or Amazon S3 (`boto3`) | `memory/` or `S3_BUCKET` |
| **Infrastructure** | Terraform (S3, CloudFront, API Gateway, Lambda, IAM, Route 53/ACM) + GitHub Actions OIDC | [`terraform/main.tf`](terraform/main.tf), [`terraform-data-store/main.tf`](terraform-data-store/main.tf), [`.github/workflows/`](.github/workflows/), [`scripts/deploy.ps1`](scripts/deploy.ps1), [`scripts/deploy.sh`](scripts/deploy.sh) |

## Quick Start

### Prerequisites

- **Python 3.13+** (`uv` recommended, or `pip`)
- **Node.js 20+** and `npm`
- **AWS Credentials** (AWS CLI profile, env vars, or IAM role) with `bedrock:InvokeModel` permission
- **Docker** and **Terraform >= 1.0** (required for AWS deployment)

### 1. Set up your persona data

Personal files in `backend/data/` are gitignored by [`backend/.gitignore`](backend/.gitignore). Start from the included templates:

```bash
cp backend/data/facts_example.json backend/data/facts.json
cp backend/data/summary_example.txt backend/data/summary.txt
cp backend/data/style_example.txt backend/data/style.txt
```

Edit those files with your own details, and optionally add `backend/data/linkedin.pdf`.

### 2. Configure environment variables

A root [`.env.example`](.env.example) is provided with baseline AWS/project variables (`AWS_ACCOUNT_ID`, `DEFAULT_AWS_REGION`, `PROJECT_NAME`). For running the backend locally, create a `.env` file in `backend/` (or the repository root):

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

Open `http://localhost:3000` in your browser. By default, [`frontend/components/twin.tsx`](frontend/components/twin.tsx) falls back to `http://localhost:8000` when `NEXT_PUBLIC_API_URL` is not set.

## Configuration

### Persona Files (`backend/data/`)

| File | Required | Purpose |
| --- | --- | --- |
| `facts.json` | Yes | Structured facts including `full_name` and `name` |
| `summary.txt` | Yes | Narrative overview of your background and experience |
| `style.txt` | Yes | Guidelines for tone and communication style |
| `linkedin.pdf` | No | Exported LinkedIn profile PDF (gracefully skipped if absent) |

### Environment Variables

#### Backend

| Variable | Default | Description |
| --- | --- | --- |
| `DEFAULT_AWS_REGION` | `us-east-1` | AWS region for the `bedrock-runtime` client |
| `BEDROCK_MODEL_ID` | `global.amazon.nova-2-lite-v1:0` | Bedrock model or inference profile ID passed to `converse()` |
| `CORS_ORIGINS` | `http://localhost:3000` | Comma-separated list of allowed CORS origins |
| `USE_S3` | `false` | Set to `true` to persist conversation history in S3 |
| `S3_BUCKET` | `""` | Target S3 bucket name (required when `USE_S3=true`) |
| `MEMORY_DIR` | `../memory` | Local directory for session JSON files when `USE_S3=false` |

#### Frontend

| Variable | Default | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Backend API base URL (written to `frontend/.env.production` automatically during deployment) |

## API Reference

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/` | Service metadata, memory flag, active storage (`local` or `S3`), and `ai_model` |
| `GET` | `/health` | Health check (`{"status": "healthy", "use_s3": ..., "bedrock_model": ...}`) |
| `POST` | `/chat` | Send a message and receive a reply with a `session_id` |
| `GET` | `/conversation/{session_id}` | Fetch stored message history for a session (FastAPI backend) |

> [!NOTE]
> The Terraform API Gateway configuration in [`terraform/main.tf`](terraform/main.tf) currently exposes `GET /`, `POST /chat`, and `GET /health`.

**Example request:**

```bash
curl -X POST http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Tell me about your background."}'
```

## Deployment

### Automated Deployment (Terraform + Scripts)

Deployment is automated end-to-end via [`scripts/deploy.ps1`](scripts/deploy.ps1) (Windows PowerShell) and [`scripts/deploy.sh`](scripts/deploy.sh) (Linux/macOS). Each script:

1. Packages the backend Lambda bundle (`backend/lambda-deployment.zip`) using Docker (`public.ecr.aws/lambda/python:3.12`) via [`backend/deploy.py`](backend/deploy.py).
2. Initializes and selects the Terraform workspace (`dev`, `test`, or `prod`) and applies [`terraform/main.tf`](terraform/main.tf).
3. Writes `NEXT_PUBLIC_API_URL` to `frontend/.env.production`, builds the static Next.js export (`frontend/out/`), and syncs it to the S3 frontend bucket.

**Windows (PowerShell):**

```powershell
.\scripts\deploy.ps1 -Environment dev -ProjectName twin
```

**Linux / macOS (Bash):**

```bash
./scripts/deploy.sh dev twin
```

Passing `prod` applies [`terraform/prod.tfvars`](terraform/prod.tfvars) (which configures `amazon.nova-lite-v1:0`, higher API Gateway throttle limits, and optional Route 53 + ACM custom domain settings).

### Teardown

To empty the S3 buckets and destroy the Terraform-managed infrastructure for an environment (`dev`, `test`, or `prod`):

```powershell
.\scripts\destroy.ps1 -Environment dev -ProjectName twin
```

```bash
./scripts/destroy.sh dev twin
```

### GitHub Actions CI/CD & Private Personal Data Store

When deploying from a **public** repository, personal files in `backend/data/` stay out of Git and are supplied via a standalone private S3 bucket managed in [`terraform-data-store/main.tf`](terraform-data-store/main.tf) (isolated from `terraform/` workspaces and `destroy.sh`):

1. **Create the bucket and upload persona files once per AWS account:**

   ```bash
   cd terraform-data-store
   terraform init
   terraform apply
   ```

   This provisions `twin-personal-data-store-<ACCOUNT_ID>` with public access blocked, versioning, SSE-S3 (`AES256`), `BucketOwnerEnforced` ownership, a TLS-only bucket policy (`aws:SecureTransport`), and `prevent_destroy = true`. It explicitly uploads only these 4 files under `data/`: `facts.json`, `linkedin.pdf`, `style.txt`, and `summary.txt` (excluding `*_example.*`).

2. **Automated workflows:**
   - [`.github/workflows/deploy.yaml`](.github/workflows/deploy.yaml) — Triggers on `push` to `main` and `workflow_dispatch` (`dev`, `test`, `prod`). Authenticates via AWS OIDC (`secrets.AWS_ROLE_ARN`, `secrets.AWS_ACCOUNT_ID`, `secrets.DEFAULT_AWS_REGION`), downloads the 4 exact persona files with `aws s3 cp --only-show-errors` (suppressing filenames in public logs), runs [`scripts/deploy.sh`](scripts/deploy.sh), and invalidates CloudFront.
   - [`.github/workflows/destroy.yaml`](.github/workflows/destroy.yaml) — Manual `workflow_dispatch` teardown with environment-name confirmation; runs [`scripts/destroy.sh`](scripts/destroy.sh).

3. **IAM least privilege:**
   - The deployed Lambda role in [`terraform/main.tf`](terraform/main.tf) uses an inline policy scoped solely to `aws_s3_bucket.memory` (`s3:ListBucket`, `s3:GetObject`, `s3:PutObject`) — it cannot access `twin-personal-data-store-<ACCOUNT_ID>`.
   - The GitHub Actions OIDC role only needs `s3:GetObject` on `arn:aws:s3:::twin-personal-data-store-<ACCOUNT_ID>/data/*` (no `s3:ListBucket` required when using explicit `aws s3 cp`).

### Manual Packaging

If you only need to build the artifacts without Terraform:

- **Backend Lambda zip**: `cd backend && uv run deploy.py` (outputs `backend/lambda-deployment.zip`, handler `lambda_handler.handler`)
- **Frontend static export**: `cd frontend && npm run build` (outputs `frontend/out/`)

## Project Structure

<details>
<summary>View repository tree</summary>

```text
twin/
├── .github/
│   └── workflows/
│       ├── deploy.yaml              # GitHub Actions CI/CD deploy workflow (OIDC)
│       └── destroy.yaml             # GitHub Actions manual teardown workflow
├── backend/
│   ├── data/
│   │   ├── facts_example.json       # Persona facts template
│   │   ├── style_example.txt        # Communication style template
│   │   └── summary_example.txt      # Professional summary template
│   ├── context.py                   # System prompt builder
│   ├── deploy.py                    # Docker-based AWS Lambda packager
│   ├── lambda_handler.py            # Mangum entrypoint for AWS Lambda
│   ├── pyproject.toml               # Python dependencies (Python >= 3.13)
│   ├── requirements.txt             # Pip requirements for Lambda builds
│   ├── resources.py                 # Loads persona data from backend/data/
│   └── server.py                    # FastAPI application (AWS Bedrock)
├── frontend/
│   ├── app/                         # Next.js App Router pages & layout
│   ├── components/
│   │   ├── markdown-renderer.tsx    # Markdown message renderer
│   │   └── twin.tsx                 # Chat interface component
│   ├── next.config.ts               # Static export & Turbopack config
│   └── package.json                 # Node dependencies & scripts
├── memory/                          # Local session storage (gitignored *.json)
├── scripts/
│   ├── deploy.ps1                   # Windows deployment script
│   ├── deploy.sh                    # Bash deployment script
│   ├── destroy.ps1                  # Windows teardown script
│   └── destroy.sh                   # Bash teardown script
├── terraform/
│   ├── backend.tf                   # S3 remote backend configuration placeholder
│   ├── main.tf                      # S3, CloudFront, API Gateway, Lambda, scoped IAM, Route 53/ACM
│   ├── outputs.tf                   # Deployment output URLs & bucket/function names
│   ├── prod.tfvars                  # Production Terraform variables
│   ├── variables.tf                 # Input variables & defaults
│   └── versions.tf                  # Terraform & AWS provider configuration
├── terraform-data-store/
│   └── main.tf                      # Standalone private S3 bucket & explicit persona file uploads
├── .cursorignore
├── .env.example                     # Environment variable template
├── .gitignore
├── AGENTS.md                        # Project rules (keep README.md in sync)
└── README.md
```

</details>
