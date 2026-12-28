import { AnalysisReport } from '../types/analyzer';
import {
  ExportFormat,
  serializeGlobalWordsCsv,
  serializeReportForPythonJson,
  serializeReportToCsv,
  serializeReportToMarkdown,
} from './reportSerializers';

interface ExportWorkerRequest {
  report: AnalysisReport;
  format: ExportFormat;
  pretty: boolean;
}

self.onmessage = (event: MessageEvent<ExportWorkerRequest>) => {
  const { report, format, pretty } = event.data;
  if (format === 'json') {
    self.postMessage({
      content: serializeReportForPythonJson(report, pretty),
      mime: 'application/json;charset=utf-8',
    });
  } else if (format === 'words-csv') {
    self.postMessage({
      content: serializeGlobalWordsCsv(report),
      mime: 'text/csv;charset=utf-8',
    });
  } else if (format === 'markdown') {
    self.postMessage({
      content: serializeReportToMarkdown(report),
      mime: 'text/markdown;charset=utf-8',
    });
  } else {
    self.postMessage({
      content: serializeReportToCsv(report),
      mime: 'text/csv;charset=utf-8',
    });
  }
};
