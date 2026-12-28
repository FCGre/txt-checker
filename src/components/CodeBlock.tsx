import React, { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { CodeLanguage } from '../types/analyzer';
import { triggerTextDownload } from '../utils/parallelAnalyzer';

interface CodeBlockProps {
  code: string;
  language: CodeLanguage | 'json';
  fileName?: string;
  showLineNumbers?: boolean;
  maxHeightClass?: string;
}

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

function renderHighlightedLine(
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
      (language === 'batch' && (trimmed.startsWith('::') || trimmed.toLowerCase().startsWith('rem '))) ||
      (language === 'powershell' && trimmed.startsWith('#'))
    ) {
      return (
        <span className="text-[#5C7A52] dark:text-[#7BB668]">{line}</span>
      );
    }
    const tokenRegex = /("(?:\\.|[^"\\])*"|\$[A-Za-z_][A-Za-z0-9_]*|--[a-z-]+|\b(?:echo|if|else|call|exit|pause|where|pip|python|pyinstaller|param|Write-Host|Test-Path|Get-ChildItem|Select-Object|not|exist|errorlevel)\b)/gi;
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
          <span key={key++} className="font-medium text-[#005FB8] dark:text-[#569CD6]">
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

export const CodeBlock: React.FC<CodeBlockProps> = ({
  code,
  language,
  fileName,
  showLineNumbers = true,
  maxHeightClass = 'max-h-[540px]',
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    if (!fileName) return;
    const mime =
      language === 'json'
        ? 'application/json;charset=utf-8'
        : 'text/plain;charset=utf-8';
    triggerTextDownload(code, fileName, mime);
  };

  const lines = code.replace(/\n$/, '').split('\n');

  return (
    <div className="winui-card overflow-hidden rounded-lg">
      <div className="flex items-center justify-between gap-4 border-b border-black/[0.06] bg-black/[0.025] px-4 py-2 dark:border-white/[0.07] dark:bg-white/[0.03]">
          <div className="flex min-w-0 items-center gap-2 text-xs text-[#555555] dark:text-[#BDBDBD]">
            <bdi
              dir="ltr"
              className="truncate font-mono font-medium text-[#1A1A1A] dark:text-[#F2F2F2]"
            >
              {fileName ?? language}
            </bdi>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums whitespace-nowrap">
              {lines.length} خط
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {fileName && (
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#DCDCDC] bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#1F1F1F] transition-colors hover:bg-[#F0F0F0] focus-visible:outline-2 focus-visible:outline-[#0067C0] dark:border-[#424242] dark:bg-[#2E2E2E] dark:text-[#F2F2F2] dark:hover:bg-[#383838]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>دانلود</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-[#DCDCDC] bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#1F1F1F] transition-colors hover:bg-[#F0F0F0] focus-visible:outline-2 focus-visible:outline-[#0067C0] dark:border-[#424242] dark:bg-[#2E2E2E] dark:text-[#F2F2F2] dark:hover:bg-[#383838]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#0F7B0F] dark:text-[#6CCB5F]" aria-hidden="true" />
                  <span>کپی شد</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>کپی</span>
                </>
              )}
            </button>
          </div>
      </div>

      <div
        dir="ltr"
        className={`overflow-auto text-left font-mono text-[13px] leading-6 ${maxHeightClass}`}
      >
        <pre className="m-0 py-3">
          <code>
            {lines.map((line, index) => (
              <div
                key={index}
                className="flex px-4 hover:bg-[#F5F7FA] dark:hover:bg-[#242424]"
              >
                {showLineNumbers && (
                  <span className="mr-4 inline-block w-8 shrink-0 select-none text-right tabular-nums text-[#9A9A9A] dark:text-[#6E6E6E]">
                    {index + 1}
                  </span>
                )}
                <span className="whitespace-pre text-[#1F1F1F] dark:text-[#E6E6E6]">
                  {line.length === 0 ? ' ' : renderHighlightedLine(line, language)}
                </span>
              </div>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
};
