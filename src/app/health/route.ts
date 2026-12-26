import { execSync } from "node:child_process";
import { NextResponse } from "next/server";
import { HEALTH_CONFIG } from "@/lib/config";

function resolveGitCommit(): string {
  // 1. Standard CI/CD & Vercel deployment environment variables
  const envCommit =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GIT_COMMIT_SHA ||
    process.env.COMMIT_SHA;
  if (envCommit && envCommit.trim().length > 0) {
    return envCommit.trim();
  }

  // 2. Fallback to actual local Git repository HEAD when available
  try {
    const sha = execSync("git rev-parse HEAD", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    if (sha) return sha;
  } catch {
    // Git binary or .git directory unavailable in minimal runtime
  }

  return "unknown";
}

/**
 * GET /health
 * Lightweight stateless health check endpoint returning service status,
 * roll number, problem number, and actual deployed Git commit SHA.
 */
export async function GET() {
  const rollNo = process.env.CLOUDWISE_ROLL_NO?.trim() || HEALTH_CONFIG.defaultRollNo;

  return NextResponse.json(
    {
      status: "ok",
      roll_no: rollNo,
      problem: HEALTH_CONFIG.problemNumber,
      commit: resolveGitCommit(),
    },
    { status: 200 }
  );
}
