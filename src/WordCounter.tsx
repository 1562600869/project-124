import { useState, useMemo, useCallback, useRef, type ClipboardEvent, type ChangeEvent } from 'react'

const MAX_LENGTH = 100_000

interface Stats {
  charsWithSpaces: number
  charsWithoutSpaces: number
  words: number
  lines: number
  readingTimeMinutes: number
}

function computeStats(text: string): Stats {
  if (text.length === 0) {
    return { charsWithSpaces: 0, charsWithoutSpaces: 0, words: 0, lines: 0, readingTimeMinutes: 0 }
  }

  const charsWithSpaces = text.length
  const charsWithoutSpaces = text.replace(/\s/g, '').length

  // Count CJK characters (Chinese/Japanese/Korean)
  const cjkMatches = text.match(/[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff\u3040-\u309f\u30a0-\u30ff\uac00-\ud7af]/g)
  const cjkCount = cjkMatches ? cjkMatches.length : 0

  // Count non-CJK words (split by whitespace, filter empty)
  const strippedOfCjk = text.replace(/[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff\u3040-\u309f\u30a0-\u30ff\uac00-\ud7af]/g, ' ')
  const nonCjkWords = strippedOfCjk.split(/\s+/).filter(Boolean).length

  const words = nonCjkWords + cjkCount
  const lines = text.split('\n').length

  // Reading time: ~200 words/min for English, ~500 chars/min for CJK
  const readingTimeMinutes = nonCjkWords / 200 + cjkCount / 500

  return { charsWithSpaces, charsWithoutSpaces, words, lines, readingTimeMinutes }
}

function formatReadingTime(minutes: number): string {
  if (minutes === 0) return '0 秒'
  if (minutes < 1) return `${Math.ceil(minutes * 60)} 秒`
  const m = Math.floor(minutes)
  const s = Math.ceil((minutes - m) * 60)
  if (s === 0) return `${m} 分钟`
  return `${m} 分 ${s} 秒`
}

export default function WordCounter() {
  const [text, setText] = useState('')
  const [truncated, setTruncated] = useState(false)
  const truncateTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const stats = useMemo(() => computeStats(text), [text])

  const showTruncateWarning = useCallback(() => {
    setTruncated(true)
    if (truncateTimer.current) clearTimeout(truncateTimer.current)
    truncateTimer.current = setTimeout(() => setTruncated(false), 3000)
  }, [])

  const handleChange = useCallback((e: ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value
    if (value.length > MAX_LENGTH) {
      setText(value.slice(0, MAX_LENGTH))
      showTruncateWarning()
    } else {
      setText(value)
    }
  }, [showTruncateWarning])

  const handlePaste = useCallback((e: ClipboardEvent<HTMLTextAreaElement>) => {
    const paste = e.clipboardData.getData('text')
    const textarea = e.currentTarget
    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const before = text.slice(0, start)
    const after = text.slice(end)
    const combined = before + paste + after

    if (combined.length > MAX_LENGTH) {
      e.preventDefault()
      const allowed = MAX_LENGTH - before.length - after.length
      const truncatedPaste = paste.slice(0, Math.max(0, allowed))
      setText(before + truncatedPaste + after)
      showTruncateWarning()
    }
  }, [text, showTruncateWarning])

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>Word Counter</h2>

      <div style={styles.textareaWrapper}>
        <textarea
          value={text}
          onChange={handleChange}
          onPaste={handlePaste}
          placeholder="在此输入或粘贴文本..."
          style={styles.textarea}
          spellCheck={false}
        />
        {truncated && (
          <div style={styles.warning}>
            文本已截断至 {MAX_LENGTH.toLocaleString()} 字符上限
          </div>
        )}
      </div>

      <div style={styles.statsGrid}>
        <StatCard label="字符数（含空格）" value={stats.charsWithSpaces} />
        <StatCard label="字符数（不含空格）" value={stats.charsWithoutSpaces} />
        <StatCard label="单词数" value={stats.words} />
        <StatCard label="行数" value={stats.lines} />
        <StatCard label="估算阅读时间" value={formatReadingTime(stats.readingTimeMinutes)} wide />
      </div>
    </div>
  )
}

function StatCard({ label, value, wide }: { label: string; value: string | number; wide?: boolean }) {
  return (
    <div style={{ ...styles.statCard, ...(wide ? styles.statCardWide : {}) }}>
      <div style={styles.statValue}>{typeof value === 'number' ? value.toLocaleString() : value}</div>
      <div style={styles.statLabel}>{label}</div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: 680,
    margin: '40px auto',
    padding: '0 20px',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  title: {
    textAlign: 'center',
    marginBottom: 20,
    fontSize: 24,
    fontWeight: 600,
    color: '#1a1a1a',
  },
  textareaWrapper: {
    position: 'relative',
    marginBottom: 20,
  },
  textarea: {
    width: '100%',
    minHeight: 220,
    padding: 16,
    fontSize: 15,
    lineHeight: 1.6,
    border: '2px solid #e0e0e0',
    borderRadius: 10,
    resize: 'vertical',
    outline: 'none',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
    transition: 'border-color 0.2s',
  },
  warning: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    background: '#fff3cd',
    color: '#856404',
    padding: '6px 14px',
    borderRadius: 6,
    fontSize: 13,
    fontWeight: 500,
    boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: 12,
  },
  statCard: {
    background: '#f7f8fa',
    borderRadius: 10,
    padding: '16px 20px',
    textAlign: 'center',
  },
  statCardWide: {
    gridColumn: '1 / -1',
  },
  statValue: {
    fontSize: 28,
    fontWeight: 700,
    color: '#2563eb',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
    color: '#666',
    fontWeight: 500,
  },
}
