import { AnalysisReport } from '../types/analyzer';
import {
  serializeReportForPythonJson,
  serializeReportToCsv,
} from './reportSerializers';

interface ExportWorkerRequest {
  report: AnalysisReport;
  format: 'json' | 'csv';
  pretty: boolean;
}

self.onmessage = (event: MessageEvent<ExportWorkerRequest>) => {
  const { report, format, pretty } = event.data;
  if (format === 'json') {
    self.postMessage({
      content: serializeReportForPythonJson(report, pretty),
      mime: 'application/json;charset=utf-8',
    });
  } else {
    self.postMessage({
      content: serializeReportToCsv(report),
      mime: 'text/csv;charset=utf-8',
    });
  }
};
