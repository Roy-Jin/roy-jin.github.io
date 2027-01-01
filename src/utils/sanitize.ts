const PHP_DIAGNOSTIC_LINE = /<b>\s*(Deprecated|Warning|Notice|Fatal error|Parse error)<\/b>/i

/**
 * 清理响应体里的 PHP 诊断输出。
 * 部分上游 meting API（PHP 8.1+）会把弃用警告以 HTML 片段形式混进返回内容，
 * 例如：<br /><b>Deprecated</b>: Function utf8_encode() is deprecated ...<br />
 */
export function stripPhpDiagnostics(text: string): string {
  const cleaned = text.replace(/^\uFEFF/, '')
  return cleaned
    .split(/\r?\n/)
    .filter((line) => {
      const trimmed = line.trim()
      if (!trimmed) return true
      if (/^<br\s*\/?>$/i.test(trimmed)) return false
      if (PHP_DIAGNOSTIC_LINE.test(trimmed)) return false
      return true
    })
    .join('\n')
    .trim()
}

/**
 * 从可能混有 HTML 警告/前后杂质的响应文本中提取并解析 JSON。
 */
export function extractJson<T = unknown>(text: string): T {
  const cleaned = text.replace(/^\uFEFF/, '').trim()

  try {
    return JSON.parse(cleaned) as T
  } catch {
    // 响应前后可能混入 PHP 警告等 HTML 片段，继续尝试截取 JSON 主体
  }

  const candidates = [cleaned.indexOf('['), cleaned.indexOf('{')].filter((index) => index >= 0)
  if (candidates.length === 0) {
    throw new Error('No JSON payload found in response')
  }

  const start = Math.min(...candidates)
  let depth = 0
  let inString = false
  let escaped = false

  for (let i = start; i < cleaned.length; i++) {
    const ch = cleaned[i]
    if (inString) {
      if (escaped) escaped = false
      else if (ch === '\\') escaped = true
      else if (ch === '"') inString = false
      continue
    }
    if (ch === '"') {
      inString = true
      continue
    }
    if (ch === '[' || ch === '{') {
      depth++
    } else if (ch === ']' || ch === '}') {
      depth--
      if (depth === 0) {
        return JSON.parse(cleaned.slice(start, i + 1)) as T
      }
    }
  }

  throw new Error('Unterminated JSON payload in response')
}
