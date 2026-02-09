import os
from io import BytesIO
from typing import Optional

import anthropic
import httpx
from bs4 import BeautifulSoup
from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from PyPDF2 import PdfReader
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer

load_dotenv()

app = FastAPI(title="Resume Tailor API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        "https://resume-tailor.vercel.app",  # Your Vercel domain
        os.getenv("FRONTEND_URL", ""),  # Configurable via env var
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_anthropic_client():
    api_key = os.getenv("ANTHROPIC_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="ANTHROPIC_API_KEY not configured. Please set it in your .env file.",
        )
    return anthropic.Anthropic(api_key=api_key)


def extract_text_from_pdf(pdf_file: bytes) -> str:
    """Extract text content from a PDF file."""
    reader = PdfReader(BytesIO(pdf_file))
    text = ""
    for page in reader.pages:
        text += page.extract_text() or ""
    return text


async def fetch_job_posting(url: str) -> str:
    """Fetch and extract text content from a job posting URL."""
    try:
        async with httpx.AsyncClient(follow_redirects=True, timeout=30.0) as client:
            response = await client.get(
                url,
                headers={
                    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"
                },
            )
            response.raise_for_status()

        soup = BeautifulSoup(response.text, "html.parser")

        for tag in soup(["script", "style", "nav", "footer", "header"]):
            tag.decompose()

        text = soup.get_text(separator="\n", strip=True)
        lines = [line.strip() for line in text.splitlines() if line.strip()]
        return "\n".join(lines[:500])
    except Exception as e:
        raise HTTPException(
            status_code=400, detail=f"Failed to fetch job posting: {str(e)}"
        )


def create_pdf(content: str, title: str) -> BytesIO:
    """Create a PDF from text content."""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=0.75 * inch,
        leftMargin=0.75 * inch,
        topMargin=0.75 * inch,
        bottomMargin=0.75 * inch,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "CustomTitle",
        parent=styles["Heading1"],
        fontSize=16,
        spaceAfter=20,
    )
    body_style = ParagraphStyle(
        "CustomBody",
        parent=styles["Normal"],
        fontSize=11,
        leading=14,
        spaceAfter=10,
    )

    story = []
    story.append(Paragraph(title, title_style))
    story.append(Spacer(1, 12))

    paragraphs = content.split("\n\n")
    for para in paragraphs:
        if para.strip():
            clean_para = para.replace("\n", "<br/>")
            clean_para = (
                clean_para.replace("&", "&amp;")
                .replace("<br/>", " <br/> ")
                .replace("  ", " ")
            )
            try:
                story.append(Paragraph(clean_para, body_style))
                story.append(Spacer(1, 6))
            except Exception:
                story.append(Paragraph(para.replace("\n", " "), body_style))
                story.append(Spacer(1, 6))

    doc.build(story)
    buffer.seek(0)
    return buffer


@app.get("/health")
async def health_check():
    return {"status": "healthy"}


@app.post("/api/tailor")
async def tailor_resume(
    resume: UploadFile = File(...),
    job_url: Optional[str] = Form(None),
    job_description: Optional[str] = Form(None),
    company_name: Optional[str] = Form(None),
    questions: Optional[str] = Form(None),
):
    """
    Generate a tailored resume, cover letter, and answers to questions.

    Args:
        resume: PDF file of the original resume
        job_url: URL of the job posting (optional if job_description provided)
        job_description: Manual job description (optional if job_url provided)
        company_name: Name of the company (used with manual description)
        questions: JSON string of questions to answer
    """
    if not resume.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Please upload a PDF file")

    resume_content = await resume.read()
    resume_text = extract_text_from_pdf(resume_content)

    if not resume_text.strip():
        raise HTTPException(
            status_code=400, detail="Could not extract text from the PDF"
        )

    if job_url:
        job_text = await fetch_job_posting(job_url)
    elif job_description:
        job_text = f"Company: {company_name or 'Not specified'}\n\n{job_description}"
    else:
        raise HTTPException(
            status_code=400,
            detail="Please provide either a job URL or job description",
        )

    import json

    questions_list = []
    if questions:
        try:
            questions_list = json.loads(questions)
        except json.JSONDecodeError:
            questions_list = [q.strip() for q in questions.split("\n") if q.strip()]

    client = get_anthropic_client()

    tailored_resume_prompt = f"""You are an expert resume writer. Your task is to tailor the following resume to match the job posting.

ORIGINAL RESUME:
{resume_text}

JOB POSTING:
{job_text}

Please rewrite the resume to:
1. Highlight relevant experience and skills that match the job requirements
2. Use keywords from the job posting where appropriate
3. Reorganize sections to emphasize the most relevant qualifications
4. Keep the same general format but optimize content for this specific role
5. Maintain honesty - don't fabricate experience, just emphasize relevant aspects

Output ONLY the tailored resume content, formatted professionally. Do not include any explanations or meta-commentary."""

    tailored_resume_response = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=4096,
        messages=[{"role": "user", "content": tailored_resume_prompt}],
    )
    tailored_resume = tailored_resume_response.content[0].text

    cover_letter_prompt = f"""You are an expert cover letter writer. Write a compelling cover letter based on:

RESUME:
{resume_text}

JOB POSTING:
{job_text}

Write a professional cover letter that:
1. Opens with a strong, engaging introduction
2. Highlights 2-3 key qualifications that match the job requirements
3. Shows enthusiasm for the specific company and role
4. Includes specific examples from the resume
5. Closes with a clear call to action

Output ONLY the cover letter content, formatted as a proper business letter. Do not include any explanations or meta-commentary."""

    cover_letter_response = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=2048,
        messages=[{"role": "user", "content": cover_letter_prompt}],
    )
    cover_letter = cover_letter_response.content[0].text

    answers = []
    if questions_list:
        for question in questions_list:
            answer_prompt = f"""Based on the following resume and job posting, provide a thoughtful answer to this interview/application question.

RESUME:
{resume_text}

JOB POSTING:
{job_text}

QUESTION: {question}

Provide a concise but comprehensive answer (2-4 paragraphs) that:
1. Directly addresses the question
2. Uses specific examples from the resume where relevant
3. Demonstrates fit for the role
4. Is professional and engaging

Output ONLY the answer, without any preamble or meta-commentary."""

            answer_response = client.messages.create(
                model="claude-sonnet-4-20250514",
                max_tokens=1024,
                messages=[{"role": "user", "content": answer_prompt}],
            )
            answers.append(
                {"question": question, "answer": answer_response.content[0].text}
            )

    return {
        "tailored_resume": tailored_resume,
        "cover_letter": cover_letter,
        "answers": answers,
    }


@app.post("/api/download/resume")
async def download_resume(content: str = Form(...)):
    """Generate a PDF download of the tailored resume."""
    pdf_buffer = create_pdf(content, "Tailored Resume")
    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=tailored_resume.pdf"},
    )


@app.post("/api/download/cover-letter")
async def download_cover_letter(content: str = Form(...)):
    """Generate a PDF download of the cover letter."""
    pdf_buffer = create_pdf(content, "Cover Letter")
    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=cover_letter.pdf"},
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
