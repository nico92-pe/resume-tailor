# Resume Tailor

AI-powered resume customization tool that helps you tailor your resume to specific job postings.

## Features

- **URL or Manual Input**: Paste a job posting URL or manually enter the job description
- **Resume Upload**: Upload your resume as a PDF
- **Custom Questions**: Add interview/application questions to get AI-generated answers
- **Tailored Resume**: Get a resume optimized for the specific job
- **Cover Letter**: Automatically generated cover letter
- **PDF Downloads**: Download tailored resume and cover letter as PDFs

## Setup

### Prerequisites

- Python 3.9+
- Node.js 18+
- Anthropic API key

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Create a virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Create a `.env` file with your Anthropic API key:
   ```bash
   cp .env.example .env
   # Edit .env and add your ANTHROPIC_API_KEY
   ```

5. Run the backend:
   ```bash
   python main.py
   ```
   The API will be available at http://localhost:8000

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```
   The app will be available at http://localhost:3000

## Usage

1. Open http://localhost:3000 in your browser
2. Choose to enter a job posting URL or manually enter the job description
3. Upload your resume (PDF format)
4. Optionally add custom questions you want answered
5. Click "Generate Tailored Content"
6. Review and download your tailored resume and cover letter

## Tech Stack

- **Backend**: Python, FastAPI, Anthropic Claude API
- **Frontend**: React, Vite, Tailwind CSS
- **PDF Processing**: PyPDF2, ReportLab
