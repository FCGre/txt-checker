import React from 'react';
import { GUIDE_STEPS } from '../data/pythonProject';
import { CodeBlock } from './CodeBlock';

interface GuideViewProps {
  onOpenCodeTab: () => void;
}

export const GuideView: React.FC<GuideViewProps> = ({ onOpenCodeTab }) => {
  return (
    <div className="winui-enter space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-normal leading-tight text-[#1A1A1A] dark:text-[#F5F5F5]">
            توضیح ساده و گام‌به‌گام کدها
          </h1>
          <p className="mt-1 text-sm leading-7 text-[#565A62] dark:text-[#B8BDC7]">
            هر بخش از سیستم به زبان ساده و با قطعه کد کوتاه توضیح داده شده است.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCodeTab}
          className="winui-btn-subtle inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-medium"
        >
          مشاهده کل سورس‌کد
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {GUIDE_STEPS.map((step) => (
          <article
            key={step.number}
            className="winui-card winui-card-hover guide-card-cv flex flex-col gap-3 rounded-lg p-5"
          >
            <div className="flex items-center gap-2 text-xs text-[#565A62] dark:text-[#B4BAC4]">
              <span className="font-mono font-semibold text-[#0067C0] dark:text-[#4CC2FF]">
                {step.number}.
              </span>
              <span>{step.requirement}</span>
              <span aria-hidden="true">·</span>
              <bdi dir="ltr" className="font-mono">
                {step.concept}
              </bdi>
            </div>

            <h2 className="font-display text-xl font-normal leading-snug text-[#1A1A1A] dark:text-[#F5F5F5]">
              {step.title}
            </h2>

            <p className="text-sm leading-7 text-[#40444C] dark:text-[#CDD2DC]">
              {step.explanation}
            </p>

            <CodeBlock
              code={step.snippet}
              language={step.snippetLang}
              showLineNumbers={false}
              maxHeightClass="max-h-60"
            />

            <p className="text-xs leading-6 text-[#565A62] dark:text-[#B4BAC4]">
              <strong className="font-semibold text-[#1A1A1A] dark:text-[#EFEFEF]">
                نکته:
              </strong>{' '}
              {step.tip}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
};
