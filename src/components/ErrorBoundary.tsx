import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { getMessages, loadSavedLang } from '../i18n';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const t = getMessages(loadSavedLang());
    return {
      hasError: true,
      message: error?.message || t.errorBoundaryFallback,
    };
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      const lang = loadSavedLang();
      const t = getMessages(lang);
      return (
        <div
          dir={lang === 'en' ? 'ltr' : 'rtl'}
          className="flex min-h-[60vh] items-center justify-center p-6"
        >
          <div className="winui-card max-w-md space-y-4 rounded-xl p-6 text-center">
            <AlertTriangle
              className="mx-auto h-10 w-10 text-[#C42B1C] dark:text-[#FF99A4]"
              aria-hidden="true"
            />
            <h1 className="font-display text-2xl font-normal text-[#1A1A1A] dark:text-[#F5F5F5]">
              {t.errorBoundaryTitle}
            </h1>
            <p className="text-sm leading-6 text-[#565A62] dark:text-[#B8BDC7]">
              {this.state.message}
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={this.handleReset}
                className="winui-btn-accent inline-flex cursor-pointer items-center gap-1.5 rounded-md px-4 py-2 text-xs font-medium"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.tryAgain}</span>
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="winui-btn-subtle cursor-pointer rounded-md px-4 py-2 text-xs font-medium"
              >
                {t.reloadPage}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
