import { describe, expect, it } from 'vitest';
import { getMessages, localizeWorkerReason } from '../../i18n';

describe('i18n messages', () => {
  it('provides distinct Persian and English UI copy', () => {
    const fa = getMessages('fa');
    const en = getMessages('en');

    expect(fa.appTitle).toBe('تحلیلگر موازی متن');
    expect(en.appTitle).toBe('Parallel Text Analyzer');
    expect(fa.switchLangShort).toBe('EN');
    expect(en.switchLangShort).toBe('FA');
    expect(en.filesCount(1)).toBe('1 file');
    expect(en.filesCount(3)).toBe('3 files');
    expect(fa.filesCount(3)).toBe('3 فایل');
  });

  it('localizes worker allocation reasons cleanly', () => {
    const fa = getMessages('fa');
    const en = getMessages('en');

    expect(localizeWorkerReason(fa.workerReasons.single, 'fa')).toBe(
      fa.workerReasons.single
    );
    expect(localizeWorkerReason(fa.workerReasons.single, 'en')).toBe(
      en.workerReasons.single
    );
    expect(localizeWorkerReason(fa.workerReasons.heavy, 'en')).toBe(
      en.workerReasons.heavy
    );
    expect(localizeWorkerReason('custom-reason', 'en')).toBe('custom-reason');
  });
});
