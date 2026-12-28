import { AnalysisOptions, InputTextFile } from '../types/analyzer';
import { analyzeSingleText } from './analyzerCore';

interface WorkerRequest {
  file: InputTextFile;
  workerId: number;
  options: AnalysisOptions;
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const { file, workerId, options } = event.data;
  const result = analyzeSingleText(file, workerId, options);
  self.postMessage(result);
};
