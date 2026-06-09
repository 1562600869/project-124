import { useState, useMemo, useCallback, useRef } from 'react';
import './WordCounter.css';

/** Maximum number of characters allowed */
const MAX_CHARS = 500_000;

/** Average reading speed (words per minute) */
const READING_SPEED_WPM = 200;

interface TextStats {
  chars: number;
  charsNoSpaces: number;
  words: number;
  lines: number;
  readingTime: string;
}

function computeStats(text: string): TextStats {
  const chars = text.length;
  const charsNoSpaces = text.replace(/\s/g, '').length;

  // Word count: split by whitespace, filter empty segments
  const wordMatches = text.trim() === '' ? [] : text.trim().split(/\s+/);
  const words = wordMatches.length;

  // Line count: split by newline, at least 1 line if text exists
  const lines = text === '' ? 0 : text.split(/\n/).length;

  // Reading time estimation
  let readingTime: string;
  if (words === 0) {
    readingTime = '0 秒';
  } else {
    const minutes = words / READING_SPEED_WPM;
    if (minutes < 1) {
      const seconds = Math.ceil(minutes * 60);
      readingTime = `${seconds} 秒`;
    } else {
      const mins = Math.floor(minutes);
      const secs = Math.round((minutes - mins) * 60);
      readingTime = secs > 0 ? `${mins} 分 ${secs} 秒` : `${mins} 分`;
    }
  }

  return { chars, charsNoSpaces, words, lines, readingTime };
}

export default function WordCounter() {
  const [text, setText] = useState('');
  const [isTruncated, setIsTruncated] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Memoize stats to avoid recomputing on every render
  const stats = useMemo(() => computeStats(text), [text]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    if (value.length > MAX_CHARS) {
      setText(value.slice(0, MAX_CHARS));
      setIsTruncated(true);
    } else {
      setText(value);
      setIsTruncated(false);
    }
  }, []);

  const handlePaste = useCallback((e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const pastedText = e.clipboardData.getData('text');
    const currentText = textareaRef.current?.value ?? '';
    const selectionStart = textareaRef.current?.selectionStart ?? 0;
    const selectionEnd = textareaRef.current?.selectionEnd ?? 0;

    const newText =
      currentText.slice(0, selectionStart) +
      pastedText +
      currentText.slice(selectionEnd);

    if (newText.length > MAX_CHARS) {
      e.preventDefault();
      const allowedLength = MAX_CHARS - currentText.length + (selectionEnd - selectionStart);
      if (allowedLength > 0) {
        const truncatedPaste = pastedText.slice(0, allowedLength);
        const finalText =
          currentText.slice(0, selectionStart) +
          truncatedPaste +
          currentText.slice(selectionEnd);
        setText(finalText);
      }
      setIsTruncated(true);
    }
  }, []);

  const handleClear = useCallback(() => {
    setText('');
    setIsTruncated(false);
    textareaRef.current?.focus();
  }, []);

  const progressPercent = Math.min((text.length / MAX_CHARS) * 100, 100);

  return (
    <div className="word-counter">
      <h1>📝 Word Counter</h1>

      <div className="textarea-wrapper">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={handleChange}
          onPaste={handlePaste}
          placeholder="在此输入或粘贴文本..."
          rows={10}
          spellCheck={false}
        />
        {text.length > 0 && (
          <button className="clear-btn" onClick={handleClear} title="清空">
            ✕
          </button>
        )}
      </div>

      <div className="progress-bar">
        <div
          className="progress-fill"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
      <div className="char-limit-info">
        {text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} 字符
      </div>

      {isTruncated && (
        <div className="truncation-warning">
          ⚠️ 文本已达到 {MAX_CHARS.toLocaleString()} 字符上限，超出部分已被截断。
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-value">{stats.chars.toLocaleString()}</span>
          <span className="stat-label">字符数（含空格）</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{stats.charsNoSpaces.toLocaleString()}</span>
          <span className="stat-label">字符数（不含空格）</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{stats.words.toLocaleString()}</span>
          <span className="stat-label">单词数</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{stats.lines.toLocaleString()}</span>
          <span className="stat-label">行数</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{stats.readingTime}</span>
          <span className="stat-label">预计阅读时间</span>
        </div>
      </div>
    </div>
  );
}
