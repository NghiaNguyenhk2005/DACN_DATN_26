import { randomUUID } from "node:crypto";
import type { OpenAPIObject } from "@nestjs/swagger";
import type { RoleCode } from "@farmery/contract";
import request from "supertest";
import { CONTRACT_DOCUMENT } from "../src/core/contract-document";
import { TokenService } from "../src/core/token.service";
import { createTestApp, type TestApp } from "./support";

const ALL_ROLES: RoleCode[] = [
  "buyer_retail",
  "buyer_wholesale",
  "seller",
  "staff_moderation",
  "staff_operations",
  "staff_sourcing",
  "staff_warehouse",
  "staff_support",
  "platform_owner",
];

type SchemaLike = Record<string, unknown>;

function resolveSchema(doc: OpenAPIObject, schema: SchemaLike | undefined, depth = 0): SchemaLike {
  if (!schema || depth > 8) return {};
  if (typeof schema.$ref === "string") {
    const name = schema.$ref.split("/").pop() ?? "";
    const target = (doc.components?.schemas as Record<string, SchemaLike> | undefined)?.[name];
    return resolveSchema(doc, target, depth + 1);
  }
  if (Array.isArray(schema.allOf)) {
    const merged: SchemaLike = { type: "object", properties: {}, required: [] };
    for (const part of schema.allOf as SchemaLike[]) {
      const resolved = resolveSchema(doc, part, depth + 1);
      Object.assign(merged.properties as Record<string, unknown>, (resolved.properties as Record<string, unknown>) ?? {});
      if (Array.isArray(resolved.required)) {
        (merged.required as string[]).push(...(resolved.required as string[]));
      }
    }
    return merged;
  }
  return schema;
}

function buildMinimalValue(doc: OpenAPIObject, rawSchema: SchemaLike | undefined, propName = "", depth = 0): unknown {
  const schema = resolveSchema(doc, rawSchema, depth);
  if (Array.isArray(schema.oneOf) && schema.oneOf.length > 0) {
    return buildMinimalValue(doc, schema.oneOf[0] as SchemaLike, propName, depth + 1);
  }
  if (Array.isArray(schema.enum) && schema.enum.length > 0) return schema.enum[0];
  if (schema.default !== undefined) return schema.default;

  const t = Array.isArray(schema.type) ? schema.type.find((x) => x !== "null") : schema.type;
  if (t === "boolean") return true;
  if (t === "integer" || t === "number") {
    if (typeof schema.minimum === "number") return schema.minimum;
    if (typeof schema.exclusiveMinimum === "number") return t === "integer" ? schema.exclusiveMinimum + 1 : schema.exclusiveMinimum + 1;
    return 1;
  }
  if (t === "array") {
    const min = typeof schema.minItems === "number" ? schema.minItems : 1;
    return Array.from({ length: Math.max(1, min) }, () =>
      buildMinimalValue(doc, schema.items as SchemaLike | undefined, propName, depth + 1),
    );
  }
  if (t === "object" || schema.properties) {
    const props = (schema.properties as Record<string, SchemaLike> | undefined) ?? {};
    const required = new Set<string>(Array.isArray(schema.required) ? (schema.required as string[]) : []);
    const obj: Record<string, unknown> = {};
    const keys = required.size > 0 ? [...required] : Object.keys(props).slice(0, 1);
    for (const key of keys) {
      if (props[key]) {
        obj[key] = buildMinimalValue(doc, props[key], key, depth + 1);
      }
    }
    return obj;
  }

  // String formats & patterns
  if (schema.format === "uuid") return "550e8400-e29b-41d4-a716-446655440000";
  if (schema.format === "date") return "2026-12-20";
  if (schema.format === "date-time") return "2026-12-20T09:00:00.000Z";
  if (schema.format === "email") return "test@example.com";
  if (schema.format === "uri") return "https://example.com/file.webp";
  if (typeof schema.pattern === "string") {
    if (schema.pattern === "^[0-9]+$") return "1";
    if (schema.pattern.includes("+84")) return "0912345678";
    if (schema.pattern === "^https://") return "https://example.com/photo.jpg";
    if (schema.pattern.includes("0[0-9]|1[0-9]|2[0-3]")) {
      return propName.toLowerCase().includes("slot") ? "08:00-11:00" : "16:00";
    }
    if (schema.pattern.includes("[0-9]{6}")) return "123456";
  }
  if (propName.toLowerCase().includes("phone")) return "0912345678";
  if (propName.toLowerCase().includes("id") || propName.toLowerCase().includes("batch")) return "1";
  const minLen = typeof schema.minLength === "number" ? schema.minLength : 1;
  return "x".repeat(Math.max(5, minLen));
}

describe("Ma trận phân quyền RBAC trên toàn bộ hợp đồng OpenAPI (NFR3.1)", () => {
  let t: TestApp;
  let doc: OpenAPIObject;
  const roleTokens = new Map<RoleCode, string>();

  beforeAll(async () => {
    t = await createTestApp();
    doc = t.app.get<OpenAPIObject>(CONTRACT_DOCUMENT);
    const tokens = t.app.get(TokenService);
    for (const role of ALL_ROLES) {
      const uid = role === "seller" ? "201" : role.startsWith("staff_") || role === "platform_owner" ? "301" : "202";
      roleTokens.set(
        role,
        await tokens.sign({
          id: uid,
          roles: [role],
        }),
      );
    }
  });

  afterAll(() => t.app.close());

  it("chặn đúng 403 FORBIDDEN_ROLE cho mọi cặp (endpoint có x-roles × vai trò không đủ quyền)", async () => {
    const methods = ["get", "post", "put", "patch", "delete"] as const;
    let endpointCount = 0;
    let totalChecks = 0;
    let blocked403 = 0;
    const failures: string[] = [];

    for (const [rawPath, pathItem] of Object.entries(doc.paths ?? {})) {
      if (!pathItem) continue;
      for (const method of methods) {
        const op = (pathItem as Record<string, unknown>)[method] as
          | {
              "x-roles"?: RoleCode[];
              parameters?: Array<{ in: string; name: string; required?: boolean; schema?: SchemaLike }>;
              requestBody?: { required?: boolean; content?: Record<string, { schema?: SchemaLike }> };
            }
          | undefined;
        if (!op || !op["x-roles"] || op["x-roles"].length === 0) continue;

        endpointCount++;
        const allowed = op["x-roles"];
        const disallowed = ALL_ROLES.filter((r) => !allowed.includes(r));

        // Tạo URL hợp lệ theo OpenAPI path & required query params
        let urlPath = `/api${rawPath.replace(/\{[^}]+\}/g, "1")}`;
        const queryPairs: string[] = [];
        for (const p of op.parameters ?? []) {
          if (p.in === "query" && p.required) {
            const val = buildMinimalValue(doc, p.schema, p.name);
            queryPairs.push(`${encodeURIComponent(p.name)}=${encodeURIComponent(String(val))}`);
          }
        }
        if (queryPairs.length > 0) urlPath += `?${queryPairs.join("&")}`;

        const jsonSchema = op.requestBody?.content?.["application/json"]?.schema;
        const body = jsonSchema ? (buildMinimalValue(doc, jsonSchema) as object) : undefined;

        for (const role of disallowed) {
          totalChecks++;
          const token = roleTokens.get(role)!;
          let req = request(t.http())[method](urlPath).auth(token, { type: "bearer" });
          if (method === "post" || method === "put" || method === "patch") {
            req = req.set("Idempotency-Key", randomUUID());
          }
          if (body !== undefined) {
            req = req.send(body);
          } else if (op.requestBody) {
            req = req.send({});
          }

          const res = await req;
          if (res.status === 403) {
            blocked403++;
          } else {
            failures.push(`${method.toUpperCase()} ${rawPath} [role=${role}] -> ${res.status} (${JSON.stringify(res.body)})`);
          }
        }
      }
    }

    const rate = totalChecks > 0 ? ((blocked403 / totalChecks) * 100).toFixed(2) : "0.00";
    console.log(
      `Ma trận RBAC: ${endpointCount} endpoint có x-roles | ${totalChecks} phép thử không đủ quyền | Chặn đúng 403: ${blocked403}/${totalChecks} (${rate}%)`,
    );

    expect(failures).toEqual([]);
    expect(endpointCount).toBeGreaterThan(25);
    expect(blocked403).toBe(totalChecks);
  }, 60_000);
});
