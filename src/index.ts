import { d1Db } from "./db";

export interface Env {
  DB: D1Database;
  OPENAI_API_KEY?: string;
  XAI_API_KEY?: string;
  DEEPSEEK_API_KEY?: string;
  ANTHROPIC_API_KEY?: string;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === "/health") {
      const row = await d1Db(env.DB).first<{ n: number }>("SELECT COUNT(*) n FROM client");
      return Response.json({ ok: true, clients: row?.n ?? 0 });
    }
    return new Response("growth-engine", { status: 200 });
  },
  // Rotinas diárias entram aqui nas próximas fases, sempre via runOnce().
  async scheduled(_event: ScheduledController, _env: Env): Promise<void> {},
} satisfies ExportedHandler<Env>;
