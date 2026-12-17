// 테스트 설정: '@/...' 경로를 프로젝트 폴더로 연결하고, lib 폴더의 테스트만 돌린다.
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./", import.meta.url)) } },
  test: { include: ["lib/**/*.test.ts"], environment: "node" },
});
