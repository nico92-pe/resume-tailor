import { useState } from 'react'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || '';

function App() {
  const [inputMode, setInputMode] = useState('url')
  const [jobUrl, setJobUrl] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [resume, setResume] = useState(null)
  const [questions, setQuestions] = useState([''])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [results, setResults] = useState(null)

  const addQuestion = () => {
    setQuestions([...questions, ''])
  }

  const removeQuestion = (index) => {
    setQuestions(questions.filter((_, i) => i !== index))
  }

  const updateQuestion = (index, value) => {
    const updated = [...questions]
    updated[index] = value
    setQuestions(updated)
  }

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (file && file.type === 'application/pdf') {
      setResume(file)
      setError('')
    } else {
      setError('Please upload a PDF file')
      setResume(null)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setResults(null)

    if (!resume) {
      setError('Please upload your resume')
      return
    }

    if (inputMode === 'url' && !jobUrl) {
      setError('Please enter a job posting URL')
      return
    }

    if (inputMode === 'manual' && !jobDescription) {
      setError('Please enter a job description')
      return
    }

    setLoading(true)

    try {
      const formData = new FormData()
      formData.append('resume', resume)

      if (inputMode === 'url') {
        formData.append('job_url', jobUrl)
      } else {
        formData.append('job_description', jobDescription)
        formData.append('company_name', companyName)
      }

      const filteredQuestions = questions.filter(q => q.trim())
      if (filteredQuestions.length > 0) {
        formData.append('questions', JSON.stringify(filteredQuestions))
      }

      const response = await axios.post(`${API_URL}/api/tailor`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })

      setResults(response.data)
    } catch (err) {
      setError(err.response?.data?.detail || 'An error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const downloadPdf = async (content, type) => {
    try {
      const formData = new FormData()
      formData.append('content', content)

      const endpoint = type === 'resume' ? `${API_URL}/api/download/resume` : `${API_URL}/api/download/cover-letter`

      const response = await axios.post(endpoint, formData, {
        responseType: 'blob',
      })

      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', type === 'resume' ? 'tailored_resume.pdf' : 'cover_letter.pdf')
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (err) {
      setError('Failed to download PDF')
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <header className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-800 mb-3">
            Resume Tailor
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            AI-powered resume customization. Upload your resume and a job posting to get a tailored resume, cover letter, and personalized answers.
          </p>
        </header>

        <div className="max-w-4xl mx-auto">
          {/* Input Form */}
          {!results && (
            <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-xl p-8">
              {/* Job Input Mode Toggle */}
              <div className="mb-8">
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  Job Posting Source
                </label>
                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={() => setInputMode('url')}
                    className={`flex-1 py-3 px-4 rounded-lg font-medium transition-all ${
                      inputMode === 'url'
                        ? 'bg-blue-600 text-white shadow-md'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    URL
                  </button>
                  <button
                    type="button"
                    onClick={() => setInputMode('manual')}
                    className={`flex-1 py-3 px-4 rounded-lg font-medium transition-all ${
                      inputMode === 'manual'
                        ? 'bg-blue-600 text-white shadow-md'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    Manual Entry
                  </button>
                </div>
              </div>

              {/* Job URL Input */}
              {inputMode === 'url' && (
                <div className="mb-6">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Job Posting URL
                  </label>
                  <input
                    type="url"
                    value={jobUrl}
                    onChange={(e) => setJobUrl(e.target.value)}
                    placeholder="https://example.com/job-posting"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  />
                </div>
              )}

              {/* Manual Entry Inputs */}
              {inputMode === 'manual' && (
                <>
                  <div className="mb-4">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Company Name
                    </label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g., Google, Microsoft, Startup Inc."
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    />
                  </div>
                  <div className="mb-6">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Job Description
                    </label>
                    <textarea
                      value={jobDescription}
                      onChange={(e) => setJobDescription(e.target.value)}
                      placeholder="Paste the job description here..."
                      rows={6}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-y"
                    />
                  </div>
                </>
              )}

              {/* Resume Upload */}
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Upload Resume (PDF)
                </label>
                <div className="relative">
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={handleFileChange}
                    className="hidden"
                    id="resume-upload"
                  />
                  <label
                    htmlFor="resume-upload"
                    className="flex items-center justify-center w-full px-4 py-8 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-all"
                  >
                    {resume ? (
                      <div className="text-center">
                        <svg className="w-8 h-8 mx-auto text-green-500 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="text-gray-700 font-medium">{resume.name}</span>
                        <p className="text-sm text-gray-500 mt-1">Click to change file</p>
                      </div>
                    ) : (
                      <div className="text-center">
                        <svg className="w-10 h-10 mx-auto text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                        </svg>
                        <span className="text-gray-600">Click to upload your resume</span>
                        <p className="text-sm text-gray-400 mt-1">PDF files only</p>
                      </div>
                    )}
                  </label>
                </div>
              </div>

              {/* Questions Section */}
              <div className="mb-8">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-sm font-semibold text-gray-700">
                    Custom Questions (Optional)
                  </label>
                  <button
                    type="button"
                    onClick={addQuestion}
                    className="text-blue-600 hover:text-blue-700 text-sm font-medium flex items-center gap-1"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Add Question
                  </button>
                </div>
                <div className="space-y-3">
                  {questions.map((question, index) => (
                    <div key={index} className="flex gap-2">
                      <input
                        type="text"
                        value={question}
                        onChange={(e) => updateQuestion(index, e.target.value)}
                        placeholder={`e.g., Why do you want to work at ${companyName || 'this company'}?`}
                        className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                      />
                      {questions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeQuestion(index)}
                          className="p-3 text-red-500 hover:bg-red-50 rounded-lg transition-all"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
                  {error}
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 focus:ring-4 focus:ring-blue-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="loading-spinner"></div>
                    <span>Generating your tailored content...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    <span>Generate Tailored Content</span>
                  </>
                )}
              </button>
            </form>
          )}

          {/* Results Section */}
          {results && (
            <div className="space-y-6">
              {/* Back Button */}
              <button
                onClick={() => setResults(null)}
                className="flex items-center gap-2 text-gray-600 hover:text-gray-800 font-medium"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                Start Over
              </button>

              {/* Tailored Resume */}
              <div className="bg-white rounded-2xl shadow-xl p-8">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-2xl font-bold text-gray-800">Tailored Resume</h2>
                  <button
                    onClick={() => downloadPdf(results.tailored_resume, 'resume')}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    Download PDF
                  </button>
                </div>
                <div className="bg-gray-50 rounded-lg p-6 whitespace-pre-wrap text-gray-700 max-h-96 overflow-y-auto">
                  {results.tailored_resume}
                </div>
              </div>

              {/* Cover Letter */}
              <div className="bg-white rounded-2xl shadow-xl p-8">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-2xl font-bold text-gray-800">Cover Letter</h2>
                  <button
                    onClick={() => downloadPdf(results.cover_letter, 'cover-letter')}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    Download PDF
                  </button>
                </div>
                <div className="bg-gray-50 rounded-lg p-6 whitespace-pre-wrap text-gray-700 max-h-96 overflow-y-auto">
                  {results.cover_letter}
                </div>
              </div>

              {/* Answers */}
              {results.answers && results.answers.length > 0 && (
                <div className="bg-white rounded-2xl shadow-xl p-8">
                  <h2 className="text-2xl font-bold text-gray-800 mb-6">Question Answers</h2>
                  <div className="space-y-6">
                    {results.answers.map((item, index) => (
                      <div key={index} className="border-b border-gray-200 pb-6 last:border-0 last:pb-0">
                        <h3 className="font-semibold text-gray-800 mb-3 flex items-start gap-2">
                          <span className="bg-blue-100 text-blue-700 text-sm font-bold px-2 py-1 rounded">
                            Q{index + 1}
                          </span>
                          {item.question}
                        </h3>
                        <div className="bg-gray-50 rounded-lg p-4 text-gray-700 whitespace-pre-wrap">
                          {item.answer}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="text-center mt-12 text-gray-500 text-sm">
          Powered by Claude AI
        </footer>
      </div>
    </div>
  )
}

export default App
