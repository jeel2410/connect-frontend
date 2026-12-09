import React from 'react';

const INLINE_TOKEN_RE = /(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|\*\*[^*\n]+?\*\*|\*[^*\n]+?\*)/g;

/**
 * Strip markdown syntax (#, **, *, [label](url)) into clean plain text
 * for headings and compact single-line previews.
 */
export const stripMarkdownText = (text) => {
  if (!text || typeof text !== 'string') return text || '';
  return text
    .replace(/\r\n/g, '\n')
    .replace(/^(\s*)\*\s+/gm, '$1• ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '$1')
    .replace(/\*\*([^*\n]+?)\*\*/g, '$1')
    .replace(/\*([^*\n]+?)\*/g, '$1')
    .replace(/^\*+|\*+$/g, '')
    .trim();
};

const renderInlineTokens = (text, keyPrefix, insideBold = false) => {
  if (!text) return null;
  const parts = String(text).split(INLINE_TOKEN_RE);

  return parts.map((part, idx) => {
    if (!part) return null;
    const key = `${keyPrefix}-${idx}`;

    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={key}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          style={{
            color: '#0066FF',
            textDecoration: 'underline',
            fontWeight: insideBold ? '700' : '500',
          }}
        >
          {stripMarkdownText(linkMatch[1])}
        </a>
      );
    }

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={key} style={{ fontWeight: '700', color: '#09122E' }}>
          {renderInlineTokens(part.slice(2, -2), key, true)}
        </strong>
      );
    }

    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }

    return part;
  });
};

/**
 * Render post body text with Markdown headings, **bold** titles/phrases,
 * bullet lists, and clickable source links cleanly (no raw asterisks shown).
 */
export const renderFormattedPostText = (text) => {
  if (!text || typeof text !== 'string') return text;

  const lines = text.replace(/\r\n/g, '\n').split('\n');
  return lines.map((rawLine, lineIdx) => {
    const line = rawLine.replace(/^(\s*)\*\s+/, '$1• ');
    const headingMatch = line.match(/^\s*#{1,6}\s+(.*)$/);
    const linePrefix = lineIdx > 0 ? '\n' : '';

    if (headingMatch) {
      return (
        <React.Fragment key={`line-${lineIdx}`}>
          {linePrefix}
          <strong style={{ fontWeight: '700', color: '#09122E' }}>
            {renderInlineTokens(headingMatch[1], `h-${lineIdx}`, true)}
          </strong>
        </React.Fragment>
      );
    }

    return (
      <React.Fragment key={`line-${lineIdx}`}>
        {linePrefix}
        {renderInlineTokens(line, `p-${lineIdx}`, false)}
      </React.Fragment>
    );
  });
};
