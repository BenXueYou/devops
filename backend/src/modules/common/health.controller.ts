import { Controller, Get } from "@nestjs/common";
import { ok } from "../../shared/response";
import { Public } from "../auth/decorators/public.decorator";

@Controller("health")
export class HealthController {
  @Public()
  @Get()
  health() {
    return ok({ status: "up" });
  }
}
