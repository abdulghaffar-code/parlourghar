import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../../prisma/prisma.service";
import type { LoginDto } from "./dto/login.dto";
import type { RegisterDto } from "./dto/register.dto";

@Injectable()
export class AuthService {
  // One-time exchange tokens already redeemed. In-memory is fine for a
  // single-instance deployment; tokens expire in 2 minutes regardless.
  private usedExchangeTokens = new Set<string>();

  constructor(
    private prisma: PrismaService,
    private jwt: JwtService
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) throw new ConflictException("Email already registered");

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.prisma.user.create({
      data: {
        name: dto.name,
        email: dto.email,
        phone: dto.phone,
        area: dto.area,
        passwordHash,
        role: (dto.role as "CLIENT" | "SALON_OWNER") ?? "CLIENT",
      },
      select: { id: true, name: true, email: true, phone: true, role: true, area: true, avatarUrl: true, createdAt: true },
    });

    return this.buildAuthResult(user);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user) throw new UnauthorizedException("Invalid credentials");

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException("Invalid credentials");

    const { passwordHash: _, ...safeUser } = user;
    return this.buildAuthResult(safeUser);
  }

  /** Redeems a one-time exchange token (minted at login/register) for a real session. */
  async exchange(token: string) {
    let payload: { sub: string; type?: string };
    try {
      payload = this.jwt.verify(token, {
        secret: process.env.JWT_EXCHANGE_SECRET ?? process.env.JWT_ACCESS_SECRET,
      });
    } catch {
      throw new UnauthorizedException("Invalid or expired exchange token");
    }
    if (payload.type !== "exchange") {
      throw new UnauthorizedException("Invalid token type");
    }
    if (this.usedExchangeTokens.has(token)) {
      throw new UnauthorizedException("Exchange token already used");
    }
    this.usedExchangeTokens.add(token);

    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) throw new UnauthorizedException();

    const { passwordHash: _, ...safeUser } = user;
    const tokens = await this.generateTokens(user.id, user.email, user.role);
    const enrichedUser = await this.withOnboardingStatus(safeUser);
    return { user: enrichedUser, tokens };
  }

  private async buildAuthResult(user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    role: string;
    area: string | null;
    avatarUrl: string | null;
    createdAt: Date;
  }) {
    const tokens = await this.generateTokens(user.id, user.email, user.role);
    const exchangeToken = await this.createExchangeToken(user.id);
    const enrichedUser = await this.withOnboardingStatus(user);
    return { user: enrichedUser, tokens, exchangeToken };
  }

  private async createExchangeToken(userId: string) {
    return this.jwt.signAsync(
      { sub: userId, type: "exchange" },
      {
        secret: process.env.JWT_EXCHANGE_SECRET ?? process.env.JWT_ACCESS_SECRET,
        expiresIn: "2m",
      }
    );
  }

  /** SALON_OWNER accounts need onboardingStatus so auth-web knows whether to send them to onboarding or the dashboard. */
  private async withOnboardingStatus<T extends { id: string; role: string }>(user: T) {
    if (user.role !== "SALON_OWNER") return user;
    const salon = await this.prisma.salon.findUnique({
      where: { ownerId: user.id },
      select: { onboardingStatus: true },
    });
    return { ...user, onboardingStatus: salon?.onboardingStatus ?? "DRAFT" };
  }

  async refresh(refreshToken: string) {
    try {
      const payload = this.jwt.verify(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET,
      });
      const tokens = await this.generateTokens(
        payload.sub,
        payload.email,
        payload.role
      );
      return tokens;
    } catch {
      throw new UnauthorizedException("Invalid refresh token");
    }
  }

  async me(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, phone: true, role: true, area: true, avatarUrl: true, createdAt: true },
    });
  }

  private async generateTokens(
    userId: string,
    email: string,
    role: string
  ) {
    const payload = { sub: userId, email, role };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(payload, {
        secret: process.env.JWT_ACCESS_SECRET,
        expiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? "15m",
      }),
      this.jwt.signAsync(payload, {
        secret: process.env.JWT_REFRESH_SECRET,
        expiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? "7d",
      }),
    ]);
    return { accessToken, refreshToken };
  }
}
