/**
 * CommandParser — Tokenizes and parses Linux shell command lines into an AST.
 * Supports quoting ('...', "..."), escaping (\), env vars ($VAR), pipes (|),
 * logical chaining (&&, ||, ;), redirections (>, >>, 2>, <), and background (&).
 */

export class ParseError extends Error {
  constructor(message) {
    super(message)
    this.name = 'ParseError'
  }
}

export function expandEnvVars(str, env = {}, lastExitCode = 0) {
  return str.replace(/\$(\?|[A-Za-z_][A-Za-z0-9_]*|\{[A-Za-z_][A-Za-z0-9_]*\})/g, (_, name) => {
    if (name === '?') return String(lastExitCode)
    const clean = name.startsWith('{') && name.endsWith('}') ? name.slice(1, -1) : name
    return env[clean] !== undefined ? String(env[clean]) : ''
  })
}

export function tokenize(input, env = {}, lastExitCode = 0) {
  const tokens = []
  let i = 0
  const len = input.length

  while (i < len) {
    const ch = input[i]

    // Skip whitespace
    if (/\s/.test(ch)) {
      i++
      continue
    }

    // Comment
    if (ch === '#') {
      break
    }

    // Two-character operators
    const two = input.slice(i, i + 2)
    if (two === '&&' || two === '||' || two === '>>' || two === '2>') {
      tokens.push({ type: 'OP', value: two })
      i += 2
      continue
    }

    // Single-character operators
    if (ch === '|' || ch === ';' || ch === '>' || ch === '<' || ch === '&') {
      tokens.push({ type: 'OP', value: ch })
      i++
      continue
    }

    // Word token (may combine quoted and unquoted segments)
    let word = ''
    let hasWord = false

    while (i < len) {
      const c = input[i]
      if (/\s/.test(c) || c === '|' || c === ';' || c === '>' || c === '<' || c === '&') {
        break
      }
      if (c === '2' && input[i + 1] === '>' && !hasWord) {
        break
      }

      hasWord = true
      if (c === "'") {
        i++
        let closed = false
        while (i < len) {
          if (input[i] === "'") {
            closed = true
            i++
            break
          }
          word += input[i++]
        }
        if (!closed) throw new ParseError("Syntax error: unterminated single quote '")
      } else if (c === '"') {
        i++
        let closed = false
        let inner = ''
        while (i < len) {
          if (input[i] === '\\' && i + 1 < len && (input[i + 1] === '"' || input[i + 1] === '\\' || input[i + 1] === '$')) {
            inner += input[i + 1]
            i += 2
            continue
          }
          if (input[i] === '"') {
            closed = true
            i++
            break
          }
          inner += input[i++]
        }
        if (!closed) throw new ParseError('Syntax error: unterminated double quote "')
        word += expandEnvVars(inner, env, lastExitCode)
      } else if (c === '\\') {
        if (i + 1 < len) {
          word += input[i + 1]
          i += 2
        } else {
          i++
        }
      } else {
        let raw = ''
        while (
          i < len &&
          !/\s/.test(input[i]) &&
          !['|', ';', '>', '<', '&', "'", '"', '\\'].includes(input[i])
        ) {
          raw += input[i++]
        }
        word += expandEnvVars(raw, env, lastExitCode)
      }
    }

    if (hasWord) {
      tokens.push({ type: 'WORD', value: word })
    }
  }

  return tokens
}

export function parseCommandLine(input, env = {}, lastExitCode = 0) {
  const trimmed = input.trim()
  if (!trimmed) return []

  const tokens = tokenize(trimmed, env, lastExitCode)
  if (tokens.length === 0) return []

  // Split by ';' or '&' into top-level statements
  const statements = []
  let currentTokens = []

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i]
    if (tok.type === 'OP' && (tok.value === ';' || tok.value === '&')) {
      if (currentTokens.length > 0) {
        statements.push({ tokens: currentTokens, background: tok.value === '&' })
        currentTokens = []
      }
    } else {
      currentTokens.push(tok)
    }
  }
  if (currentTokens.length > 0) {
    statements.push({ tokens: currentTokens, background: false })
  }

  return statements.map((stmt) => _parseLogicalChain(stmt.tokens, stmt.background))
}

function _parseLogicalChain(tokens, background) {
  const chain = []
  let current = []
  let nextOp = null

  for (const tok of tokens) {
    if (tok.type === 'OP' && (tok.value === '&&' || tok.value === '||')) {
      if (current.length === 0) {
        throw new ParseError(`bash: syntax error near unexpected token '${tok.value}'`)
      }
      chain.push({ op: nextOp, pipeline: _parsePipeline(current) })
      nextOp = tok.value
      current = []
    } else {
      current.push(tok)
    }
  }

  if (current.length === 0) {
    throw new ParseError(`bash: syntax error near unexpected token '${nextOp}'`)
  }
  chain.push({ op: nextOp, pipeline: _parsePipeline(current) })

  return { type: 'chain', background, entries: chain }
}

function _parsePipeline(tokens) {
  const commands = []
  let current = []

  for (const tok of tokens) {
    if (tok.type === 'OP' && tok.value === '|') {
      if (current.length === 0) {
        throw new ParseError("bash: syntax error near unexpected token '|'")
      }
      commands.push(_parseSimpleCommand(current))
      current = []
    } else {
      current.push(tok)
    }
  }

  if (current.length === 0) {
    throw new ParseError("bash: syntax error near unexpected token '|'")
  }
  commands.push(_parseSimpleCommand(current))
  return commands
}

function _parseSimpleCommand(tokens) {
  const args = []
  const redirects = []

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i]
    if (tok.type === 'OP' && ['>', '>>', '2>', '<'].includes(tok.value)) {
      const target = tokens[i + 1]
      if (!target || target.type !== 'WORD') {
        throw new ParseError(`bash: syntax error near unexpected token 'newline'`)
      }
      redirects.push({ op: tok.value, target: target.value })
      i++
    } else if (tok.type === 'WORD') {
      args.push(tok.value)
    }
  }

  return { args, redirects }
}
