import { Body, Controller, Get, Post, Query, Res } from "@nestjs/common";
import { Response } from "express";
import { AuthService } from "./auth.service";
import { ok } from "../../shared/response";
import { LoginDto } from "./dto/login.dto";
import { Public } from "./decorators/public.decorator";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post("login")
  async login(@Body() body: LoginDto) {
    return ok(await this.authService.login(body.username, body.password));
  }

  @Public()
  @Get("gitlab/authorize")
  gitlabAuthorize(@Res() res: Response, @Query("state") state?: string) {
    const authorizeUrl = this.authService.getGitlabAuthorizeUrl(state);
    return res.redirect(authorizeUrl);
  }

  @Public()
  @Get("gitlab/callback")
  async gitlabCallback(
    @Res() res: Response,
    @Query("code") code?: string,
    @Query("state") state?: string,
    @Query("error") error?: string,
  ) {
    const frontendCallbackUrl = new URL(this.authService.getFrontendGitlabCallbackUrl());

    if (error) {
      frontendCallbackUrl.searchParams.set("error", error);
      return res.redirect(frontendCallbackUrl.toString());
    }

    if (!code) {
      frontendCallbackUrl.searchParams.set("error", "missing_code");
      return res.redirect(frontendCallbackUrl.toString());
    }

    try {
      const loginResult = await this.authService.loginByGitlabCode(code);
      frontendCallbackUrl.searchParams.set("token", loginResult.token);
      frontendCallbackUrl.searchParams.set("username", loginResult.userInfo.username);
      frontendCallbackUrl.searchParams.set("role", loginResult.userInfo.role);
      frontendCallbackUrl.searchParams.set("userId", String(loginResult.userInfo.userId));
      frontendCallbackUrl.searchParams.set("authSource", loginResult.userInfo.authSource);
      if (state) {
        frontendCallbackUrl.searchParams.set("state", state);
      }
      return res.redirect(frontendCallbackUrl.toString());
    } catch {
      frontendCallbackUrl.searchParams.set("error", "oauth_login_failed");
      return res.redirect(frontendCallbackUrl.toString());
    }
  }
}
