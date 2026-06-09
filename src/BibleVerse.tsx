import { useState, type FormEvent } from 'react'

interface VerseData {
  reference: string
  text: string
  translation_name: string
}

type Status = 'idle' | 'loading' | 'success' | 'error'

interface ErrorInfo {
  type: 'invalid' | 'network' | 'rate_limit' | 'unknown'
  message: string
}

const ERROR_MESSAGES: Record<ErrorInfo['type'], string> = {
  invalid: 'Invalid verse reference. Please use a format like "John 3:16" or "Genesis 1:1-3".',
  network: 'Network error. Please check your internet connection and try again.',
  rate_limit: 'Too many requests. Please wait a moment and try again.',
  unknown: 'An unexpected error occurred. Please try again later.',
}

async function fetchVerse(reference: string): Promise<VerseData> {
  const encoded = encodeURIComponent(reference.trim())
  const url = `https://bible-api.com/${encoded}`

  let response: Response
  try {
    response = await fetch(url)
  } catch {
    throw { type: 'network' } as ErrorInfo
  }

  if (response.status === 404) {
    throw { type: 'invalid' } as ErrorInfo
  }
  if (response.status === 429) {
    throw { type: 'rate_limit' } as ErrorInfo
  }
  if (!response.ok) {
    throw { type: 'unknown' } as ErrorInfo
  }

  const data = await response.json()

  if (data.error) {
    throw { type: 'invalid' } as ErrorInfo
  }

  return {
    reference: data.reference,
    text: data.text,
    translation_name: data.translation_name ?? 'KJV',
  }
}

function BibleVerse() {
  const [input, setInput] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [verse, setVerse] = useState<VerseData | null>(null)
  const [error, setError] = useState<ErrorInfo | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const trimmed = input.trim()
    if (!trimmed) return

    setStatus('loading')
    setError(null)
    setVerse(null)

    try {
      const data = await fetchVerse(trimmed)
      setVerse(data)
      setStatus('success')
    } catch (err) {
      const errorInfo = (err as ErrorInfo).type
        ? (err as ErrorInfo)
        : { type: 'unknown' as const, message: '' }
      errorInfo.message = ERROR_MESSAGES[errorInfo.type]
      setError(errorInfo)
      setStatus('error')
    }
  }

  return (
    <div>
      <form onSubmit={handleSubmit} style={styles.form}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='Enter a verse, e.g. "John 3:16"'
          style={styles.input}
          disabled={status === 'loading'}
        />
        <button type="submit" disabled={status === 'loading' || !input.trim()} style={styles.button}>
          {status === 'loading' ? 'Loading...' : 'Search'}
        </button>
      </form>

      {status === 'loading' && (
        <div style={styles.loadingBox}>
          <span style={styles.spinner} />
          Fetching verse...
        </div>
      )}

      {status === 'error' && error && (
        <div style={styles.errorBox}>
          {error.message}
        </div>
      )}

      {status === 'success' && verse && (
        <div style={styles.verseBox}>
          <blockquote style={styles.verseText}>{verse.text.trim()}</blockquote>
          <p style={styles.reference}>
            &mdash; {verse.reference} ({verse.translation_name})
          </p>
        </div>
      )}
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  form: {
    display: 'flex',
    gap: 8,
  },
  input: {
    flex: 1,
    padding: '10px 14px',
    fontSize: 16,
    border: '1px solid #ccc',
    borderRadius: 6,
    outline: 'none',
  },
  button: {
    padding: '10px 20px',
    fontSize: 16,
    backgroundColor: '#4a6cf7',
    color: '#fff',
    border: 'none',
    borderRadius: 6,
    cursor: 'pointer',
  },
  loadingBox: {
    marginTop: 20,
    padding: 16,
    textAlign: 'center' as const,
    color: '#555',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  spinner: {
    display: 'inline-block',
    width: 18,
    height: 18,
    border: '3px solid #ddd',
    borderTopColor: '#4a6cf7',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  errorBox: {
    marginTop: 20,
    padding: 16,
    backgroundColor: '#fef2f2',
    color: '#b91c1c',
    borderRadius: 8,
    border: '1px solid #fecaca',
  },
  verseBox: {
    marginTop: 20,
    padding: 20,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    border: '1px solid #e2e8f0',
  },
  verseText: {
    margin: 0,
    fontSize: 18,
    lineHeight: 1.7,
    fontStyle: 'italic',
    color: '#1e293b',
    borderLeft: '3px solid #4a6cf7',
    paddingLeft: 16,
  },
  reference: {
    marginTop: 12,
    marginBottom: 0,
    textAlign: 'right' as const,
    color: '#64748b',
    fontSize: 14,
    fontWeight: 600,
  },
}

export default BibleVerse
