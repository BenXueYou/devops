import { Injectable } from "@nestjs/common";
import { LocalShellGitExecutor } from "./local-shell.executor";
import { RuntimeExecutor } from "./runtime-executor.interface";

@Injectable()
export class RuntimeExecutorFactory {
  constructor(private readonly localShellGitExecutor: LocalShellGitExecutor) {}

  create(): RuntimeExecutor {
    return this.localShellGitExecutor;
  }
}