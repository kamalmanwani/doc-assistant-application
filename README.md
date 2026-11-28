# Document Assistant

<p align="center">
  <strong>AI-powered document question answering using Retrieval-Augmented Generation (RAG)</strong>
</p>

A full-stack AI application that allows users to upload PDF documents and ask questions about their content. The application extracts text from documents, generates embeddings, retrieves relevant information and uses AI to provide context-aware answers.

Built using Java, Spring Boot, Spring AI, React, PostgreSQL, PGVector and Docker.

---
## Application Screenshots

### Home Screen

![Document Assistant Home Screen](doc-assistant/screenshots/home.png)

### Uploaded Document

![Uploaded Document](doc-assistant/screenshots/documentUpload.png)

### AI Chat Response

![AI Chat Response](doc-assistant/screenshots/chatResponse.png)

---

## Features

- **PDF Upload** – Upload PDF documents through an interactive web interface.
- **OCR Support** – Extract text from scanned documents using Tesseract OCR.
- **AI-powered Q&A** – Ask questions in natural language about uploaded documents.
- **Retrieval-Augmented Generation (RAG)** – Generate answers using relevant content retrieved from uploaded documents.
- **Vector Embeddings** – Convert document chunks into embeddings for semantic search.
- **Vector Database** – Store and retrieve embeddings using PostgreSQL and PGVector.
- **Interactive Chat Interface** – Ask follow-up questions about document content.
- **Dockerized Architecture** – Run the frontend, backend and database using Docker Compose.

---

## Architecture

```text
                   User
                    |
                    v
              React Frontend
                    |
                    v
                  Nginx
                    |
                    v
            Spring Boot Backend
                    |
          +---------+---------+
          |         |         |
          v         v         v
       PDFBox    Tesseract  Spring AI
          |         |         |
          +---------+---------+
                    |
                    v
             Text Processing
                    |
                    v
               Embeddings
                    |
                    v
           PostgreSQL + PGVector
                    |
                    v
             Vector Retrieval
                    |
                    v
                OpenAI
                    |
                    v
              AI Response
```

---

## Technology Stack

| Category | Technologies |
|---|---|
| Backend | Java, Spring Boot |
| AI Integration | Spring AI, OpenAI |
| AI Concepts | LLMs, RAG, Embeddings, Semantic Search |
| PDF Processing | Apache PDFBox |
| OCR | Tesseract OCR |
| Database | PostgreSQL, PGVector |
| Frontend | React, TypeScript, Vite |
| Web Server | Nginx |
| Containerization | Docker, Docker Compose |
| Build Tool | Maven |

---

## How It Works

1. The user uploads a PDF document through the frontend.
2. The backend extracts text using Apache PDFBox.
3. Scanned pages are processed using Tesseract OCR when text extraction is insufficient.
4. The extracted content is processed into smaller chunks.
5. The chunks are converted into vector embeddings.
6. Embeddings are stored in PostgreSQL using PGVector.
7. When a user asks a question, the application retrieves semantically relevant document chunks.
8. Retrieved content is provided as context to the AI model.
9. The AI generates a response based on the retrieved document content.

---

## Running Locally with Docker

### Prerequisites

- Docker Desktop
- OpenAI API key

### 1. Clone the repository

```bash
git clone https://github.com/kamalmanwani/doc-assistant-application.git
cd doc-assistant-application
```

### 2. Create an environment file

Create a `.env` file in the project root.

```env
DB_PASSWORD=your_database_password
OPENAI_API_KEY=your_openai_api_key
```

Replace the values with your own credentials.

### 3. Start the application

```bash
docker compose up --build
```

Docker Compose builds and starts the frontend, backend and database.

### 4. Access the application

Open:

**http://localhost**

---

## Docker Services

| Service | Description | Port |
|---|---|---|
| Frontend | React application served through Nginx | 80 |
| Backend | Spring Boot REST API | 8080 |
| PostgreSQL | PostgreSQL with PGVector extension | 5435 (host) |

The services communicate over the Docker Compose network.

---

## Project Structure

```text
doc-assistant-application/
│
├── compose.yaml
├── .gitignore
├── .env
│
├── doc-assistant/
│   └── doc-assistant/
│       ├── Dockerfile
│       ├── pom.xml
│       └── src/
│
└── document-assistant-frontend/
    └── document-assistant-frontend/
        ├── Dockerfile
        ├── nginx.conf
        ├── package.json
        └── src/
```

---

## Security

- API keys and database credentials are managed through environment variables.
- Sensitive configuration files should not be committed to GitHub.

---

## Future Improvements

- Public cloud deployment
- CI/CD pipeline integration
- Improved document lifecycle management
- Persistent document management
- Enhanced error handling and monitoring

---

## Purpose

This project was built to explore and implement practical concepts in Java backend development, AI integration, Retrieval-Augmented Generation, vector databases, OCR and containerization.

