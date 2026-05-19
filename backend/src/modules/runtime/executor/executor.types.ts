export interface RuntimeExecutorContext {
  taskId: number;
}

export interface RuntimeExecutorResult {
  taskId: number;
  status: string;
}