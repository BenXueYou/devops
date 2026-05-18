import { Injectable, UnauthorizedException } from "@nestjs/common";
import jwt from "jsonwebtoken";

interface JwtPayload {
  userId: number;
  username: string;
  role: string;
}

interface LoginUser {
  userId: number;
  username: string;
  role: string;
  authSource: "local" | "gitlab";
}

@Injectable()
export class AuthService {
  private readonly jwtSecret = process.env.JWT_SECRET || "devops-studio-secret";
  private readonly jwtExpiresIn = "2h";
  private readonly adminUsername = process.env.ADMIN_USERNAME || "admin";
  private readonly adminPassword = process.env.ADMIN_PASSWORD || "admin123";
  private readonly gitlabAuthEnabled = process.env.GITLAB_AUTH_ENABLED === "true";
  private readonly gitlabBaseUrl = (process.env.GITLAB_BASE_URL || "http://192.168.1.100:8090").replace(/\/+$/, "");
  private readonly gitlabClientId = process.env.GITLAB_OAUTH_CLIENT_ID || "";
  private readonly gitlabClientSecret = process.env.GITLAB_OAUTH_CLIENT_SECRET || "";
  private readonly gitlabRedirectUri =
    process.env.GITLAB_CALLBACK_URL || "http://192.168.1.127:3000/auth/gitlab/callback";
  private readonly gitlabOauthScope = process.env.GITLAB_OAUTH_SCOPE || "read_user openid profile email";
  private readonly frontendGitlabCallbackUrl =
    process.env.FRONTEND_GITLAB_CALLBACK_URL || "http://localhost:5173/auth/gitlab/callback";

  async login(username: string, password: string) {
    const authenticatedUser = this.authenticateLocally(username, password);

    if (!authenticatedUser) {
      throw new UnauthorizedException("Username or password is incorrect");
    }

    return this.issueJwt(authenticatedUser);
  }

  getGitlabAuthorizeUrl(state?: string): string {
    this.ensureGitlabOauthConfig();

    const query = new URLSearchParams({
      client_id: this.gitlabClientId,
      redirect_uri: this.gitlabRedirectUri,
      response_type: "code",
      scope: this.gitlabOauthScope,
    });

    if (state) {
      query.set("state", state);
    }

    return `${this.gitlabBaseUrl}/oauth/authorize?${query.toString()}`;
  }

  async loginByGitlabCode(code: string): Promise<{ token: string; expiresIn: string; userInfo: LoginUser }> {
    this.ensureGitlabOauthConfig();

    const formData = new URLSearchParams();
    formData.set("grant_type", "authorization_code");
    formData.set("code", code);
    formData.set("client_id", this.gitlabClientId);
    formData.set("client_secret", this.gitlabClientSecret);
    formData.set("redirect_uri", this.gitlabRedirectUri);

    const tokenResponse = await fetch(`${this.gitlabBaseUrl}/oauth/token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData.toString(),
    });

    if (!tokenResponse.ok) {
      throw new UnauthorizedException("GitLab OAuth token exchange failed");
    }

    const tokenJson = (await tokenResponse.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      throw new UnauthorizedException("GitLab OAuth did not return access token");
    }

    const user = await this.fetchGitlabUser(tokenJson.access_token);
    if (!user) {
      throw new UnauthorizedException("Failed to fetch GitLab user profile");
    }

    return this.issueJwt(user);
  }

  getFrontendGitlabCallbackUrl(): string {
    return this.frontendGitlabCallbackUrl;
  }

  private issueJwt(authenticatedUser: LoginUser) {

    const payload: JwtPayload = {
      userId: authenticatedUser.userId,
      username: authenticatedUser.username,
      role: authenticatedUser.role,
    };

    const token = jwt.sign(payload, this.jwtSecret, {
      expiresIn: this.jwtExpiresIn,
    });

    return {
      token,
      expiresIn: this.jwtExpiresIn,
      userInfo: authenticatedUser,
    };
  }

  private authenticateLocally(username: string, password: string): LoginUser | null {
    if (username !== this.adminUsername || password !== this.adminPassword) {
      return null;
    }

    return {
      userId: 1,
      username,
      role: "admin",
      authSource: "local",
    };
  }

  private async fetchGitlabUser(accessToken: string): Promise<LoginUser | null> {
    const userResponse = await fetch(`${this.gitlabBaseUrl}/api/v4/user`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!userResponse.ok) {
      return null;
    }

    const userJson = (await userResponse.json()) as {
      id: number;
      username: string;
      is_admin?: boolean;
    };

    return {
      userId: userJson.id,
      username: userJson.username,
      role: userJson.is_admin ? "admin" : "user",
      authSource: "gitlab",
    };
  }

  private ensureGitlabOauthConfig() {
    if (!this.gitlabAuthEnabled) {
      throw new UnauthorizedException("GitLab auth is disabled");
    }

    if (!this.gitlabBaseUrl || !this.gitlabClientId || !this.gitlabClientSecret || !this.gitlabRedirectUri) {
      throw new UnauthorizedException("GitLab OAuth config is incomplete");
    }
  }

  verifyToken(token: string): JwtPayload | null {
    try {
      const payload = jwt.verify(token, this.jwtSecret);
      if (typeof payload === "string") {
        return null;
      }
      return payload as JwtPayload;
    } catch {
      return null;
    }
  }
}
