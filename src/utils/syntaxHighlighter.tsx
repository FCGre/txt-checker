import React from 'react';
import { CodeLanguage } from '../types/analyzer';

const PYTHON_KEYWORDS = new Set([
  'from',
  'import',
  'def',
  'class',
  'return',
  'if',
  'elif',
  'else',
  'for',
  'in',
  'with',
  'as',
  'try',
  'except',
  'raise',
  'None',
  'True',
  'False',
  'and',
  'or',
  'not',
]);

export function renderHighlightedLine(
  line: string,
  language: CodeLanguage | 'json'
): React.ReactNode {
  if (language === 'python') {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('#')) {
      return (
        <span className="text-[#5C7A52] dark:text-[#7BB668]">{line}</span>
      );
    }

    if (trimmed.startsWith('@')) {
      return (
        <span className="text-[#8B5A00] dark:text-[#E5C07B]">{line}</span>
      );
    }

    const tokenRegex =
      /(""".*?"""|f?"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#.*$|\b[A-Za-z_][A-Za-z0-9_]*\b|\b\d+(?:\.\d+)?\b)/g;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let key = 0;

    while ((match = tokenRegex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push(line.slice(lastIndex, match.index));
      }
      const token = match[0];

      if (token.startsWith('#')) {
        parts.push(
          <span key={key++} className="text-[#5C7A52] dark:text-[#7BB668]">
            {token}
          </span>
        );
      } else if (
        token.startsWith('"') ||
        token.startsWith("'") ||
        token.startsWith('f"')
      ) {
        parts.push(
          <span key={key++} className="text-[#A31515] dark:text-[#CE9178]">
            {token}
          </span>
        );
      } else if (PYTHON_KEYWORDS.has(token)) {
        parts.push(
          <span
            key={key++}
            className="font-medium text-[#005FB8] dark:text-[#569CD6]"
          >
            {token}
          </span>
        );
      } else if (/^\d/.test(token)) {
        parts.push(
          <span key={key++} className="text-[#098658] dark:text-[#B5CEA8]">
            {token}
          </span>
        );
      } else {
        parts.push(token);
      }

      lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < line.length) {
      parts.push(line.slice(lastIndex));
    }

    return parts;
  }

  if (language === 'json') {
    const tokenRegex =
      /("(?:\\.|[^"\\])*"\s*:|"(?:\\.|[^"\\])*"|\b\d+(?:\.\d+)?\b|\btrue\b|\bfalse\b|\bnull\b)/g;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let key = 0;

    while ((match = tokenRegex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push(line.slice(lastIndex, match.index));
      }
      const token = match[0];
      if (token.endsWith(':')) {
        parts.push(
          <span key={key++} className="text-[#0451A5] dark:text-[#9CDCFE]">
            {token.slice(0, -1)}
          </span>
        );
        parts.push(':');
      } else if (token.startsWith('"')) {
        parts.push(
          <span key={key++} className="text-[#A31515] dark:text-[#CE9178]">
            {token}
          </span>
        );
      } else if (/^\d/.test(token)) {
        parts.push(
          <span key={key++} className="text-[#098658] dark:text-[#B5CEA8]">
            {token}
          </span>
        );
      } else {
        parts.push(
          <span key={key++} className="text-[#005FB8] dark:text-[#569CD6]">
            {token}
          </span>
        );
      }
      lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < line.length) {
      parts.push(line.slice(lastIndex));
    }
    return parts;
  }

  if (language === 'xml') {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('<!--')) {
      return (
        <span className="text-[#5C7A52] dark:text-[#7BB668]">{line}</span>
      );
    }
    const tokenRegex = /(<\/?[\w:.]+|\/?>|"(?:\\.|[^"\\])*")/g;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let key = 0;

    while ((match = tokenRegex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push(line.slice(lastIndex, match.index));
      }
      const token = match[0];
      if (token.startsWith('<') || token.endsWith('>')) {
        parts.push(
          <span key={key++} className="text-[#005FB8] dark:text-[#569CD6]">
            {token}
          </span>
        );
      } else if (token.startsWith('"')) {
        parts.push(
          <span key={key++} className="text-[#A31515] dark:text-[#CE9178]">
            {token}
          </span>
        );
      } else {
        parts.push(token);
      }
      lastIndex = tokenRegex.lastIndex;
    }
    if (lastIndex < line.length) {
      parts.push(line.slice(lastIndex));
    }
    return parts;
  }

  if (language === 'batch' || language === 'powershell') {
    const trimmed = line.trimStart();
    if (
      (language === 'batch' &&
        (trimmed.startsWith('::') ||
          trimmed.toLowerCase().startsWith('rem '))) ||
      (language === 'powershell' && trimmed.startsWith('#'))
    ) {
      return (
        <span className="text-[#5C7A52] dark:text-[#7BB668]">{line}</span>
      );
    }
    const tokenRegex =
      /("(?:\\.|[^"\\])*"|\$[A-Za-z_][A-Za-z0-9_]*|--[a-z-]+|\b(?:echo|if|else|call|exit|pause|where|pip|python|pyinstaller|param|Write-Host|Test-Path|Get-ChildItem|Select-Object|not|exist|errorlevel)\b)/gi;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let key = 0;
    while ((match = tokenRegex.exec(line)) !== null) {
      if (match.index > lastIndex) {
        parts.push(line.slice(lastIndex, match.index));
      }
      const token = match[0];
      if (token.startsWith('"')) {
        parts.push(
          <span key={key++} className="text-[#A31515] dark:text-[#CE9178]">
            {token}
          </span>
        );
      } else if (token.startsWith('$') || token.startsWith('--')) {
        parts.push(
          <span key={key++} className="text-[#0451A5] dark:text-[#9CDCFE]">
            {token}
          </span>
        );
      } else {
        parts.push(
          <span
            key={key++}
            className="font-medium text-[#005FB8] dark:text-[#569CD6]"
          >
            {token}
          </span>
        );
      }
      lastIndex = tokenRegex.lastIndex;
    }
    if (lastIndex < line.length) {
      parts.push(line.slice(lastIndex));
    }
    return parts;
  }

  return line;
}
