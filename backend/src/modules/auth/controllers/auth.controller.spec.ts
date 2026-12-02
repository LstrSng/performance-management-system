import { DocumentBuilder, SwaggerModule, type OpenAPIObject } from "@nestjs/swagger";
import { Test } from "@nestjs/testing";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { AuthService } from "../services/auth.service.js";
import { AccountRegistrationService } from "../services/account-registration.service.js";
import { AuthController } from "./auth.controller.js";
import { LoginLockedException } from "../services/login-lock.js";
import type { Request } from "express";
import { RATE_LIMIT_POLICY } from "../../../common/rate-limit/rate-limit.decorator.js";

describe("AuthController rate limits", () => {
  it.each([
    ["login", "login"],
    ["refreshToken", "refresh"],
    ["me", "session"],
  ] as const)("limits %s by the %s policy", (method, policy) => {
    expect(Reflect.getMetadata(RATE_LIMIT_POLICY, AuthController.prototype[method])).toBe(policy);
  });
});

describe("AuthController locked login", () => {
  it("sends the seconds of the lock in Retry-After", async () => {
    const setHeader = vi.fn();
    const auth = { login: vi.fn().mockRejectedValue(new LoginLockedException(900)) };
    const controller = new AuthController(auth as unknown as AuthService);
    const request = { res: { setHeader }, socket: { remoteAddress: "127.0.0.1" } } as unknown as Request;

    await expect(controller.login({ identifier: "janedoe", password: "wrong-password" }, request)).rejects.toThrow(
      LoginLockedException,
    );
    expect(setHeader).toHaveBeenCalledWith("Retry-After", "900");
  });
});

describe("Auth token response documentation", () => {
  let document: OpenAPIObject;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: {} },
        { provide: AccountRegistrationService, useValue: {} },
      ],
    }).compile();
    const app = moduleRef.createNestApplication();
    try {
      await app.init();
      document = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle("Auth").build());
    } finally {
      await app.close();
    }
  });

  it.each(["/auth/login", "/auth/refresh-token"])("documents the token fields for %s", (path) => {
    const response = document.paths[path]?.post?.responses?.["200"];
    const schema = response && "content" in response ? response.content?.["application/json"]?.schema : undefined;
    if (!schema || !("$ref" in schema)) {
      throw new Error(`Expected a response schema for ${path}`);
    }

    const schemaName = schema.$ref.split("/").at(-1) ?? "";
    const token = document.components?.schemas?.[schemaName];
    expect(token).toMatchObject({
      properties: {
        accessToken: { type: "string" },
        expiresIn: { type: "number" },
      },
    });
    expect(Object.keys(token && "properties" in token ? (token.properties ?? {}) : {}).sort()).toEqual([
      "accessToken",
      "expiresIn",
    ]);
  });
});
