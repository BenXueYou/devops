import { RuntimeExecutorContext, RuntimeExecutorResult } from "./executor.types";

export interface RuntimeExecutor {
  execute(context: RuntimeExecutorContext): Promise<RuntimeExecutorResult>;
}