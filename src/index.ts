import { sdk } from "@aerostack/sdk";

export default {
  async fetch(request: Request, env: any, ctx: any): Promise<Response> {
    sdk.init(env);
    const url = new URL(request.url);

    // ┌─────────────────────────────────────────────────────────┐
    // │  Aerostack Feature Examples (Neon Postgres Edition)      │
    // └─────────────────────────────────────────────────────────┘

    // 1. Postgres Query (via Aerostack SDK / Hyperdrive)
    if (url.pathname === "/test/db") {
      try {
        const { results } = await sdk.db.query("SELECT NOW() as time");
        return Response.json({ success: true, time: results[0].time });
      } catch (err: any) {
        return Response.json(
          { success: false, error: err.message, stack: err.stack },
          { status: 500 },
        );
      }
    }

    // 1b. Direct Neon Query (Bypass Hyperdrive)
    if (url.pathname === "/test/db/direct") {
      try {
        const { Pool } = await import("@neondatabase/serverless");
        const connectionString =
          "postgresql://neondb_owner:npg_gS2ocduyI9we@ep-silent-voice-a1xu4qpj-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require";
        const pool = new Pool({ connectionString });
        const { rows } = await pool.query("SELECT NOW() as time");
        await pool.end();
        return Response.json({
          success: true,
          mode: "direct",
          time: rows[0].time,
        });
      } catch (err: any) {
        return Response.json(
          { success: false, error: err.message, stack: err.stack },
          { status: 500 },
        );
      }
    }

    // 2. Cache (KV)
    if (url.pathname === "/test/cache") {
      await sdk.cache.set("last_neon_hit", Date.now());
      return Response.json({
        success: true,
        lastHit: await sdk.cache.get("last_neon_hit"),
      });
    }

    // 3. AI
    if (url.pathname === "/test/ai") {
      const { text } = await sdk.ai.generate("Explain serverless in 10 words");
      return Response.json({ success: true, explanation: text });
    }

    // 2. CRUD: Setup Table
    if (url.pathname === "/test/crud/setup") {
      try {
        const { Pool } = await import("@neondatabase/serverless");
        const connectionString =
          "postgresql://neondb_owner:npg_gS2ocduyI9we@ep-silent-voice-a1xu4qpj-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require";
        const pool = new Pool({ connectionString });
        await pool.query(
          "CREATE TABLE IF NOT EXISTS todos (id SERIAL PRIMARY KEY, title TEXT, completed BOOLEAN)",
        );
        await pool.end();
        return Response.json({ success: true, message: "Table created" });
      } catch (err: any) {
        return Response.json(
          { success: false, error: err.message },
          { status: 500 },
        );
      }
    }

    // 3. CRUD: Create
    if (url.pathname === "/test/crud" && request.method === "POST") {
      try {
        const { title } = (await request.json()) as any;
        const { Pool } = await import("@neondatabase/serverless");
        const connectionString =
          "postgresql://neondb_owner:npg_gS2ocduyI9we@ep-silent-voice-a1xu4qpj-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require";
        const pool = new Pool({ connectionString });
        const { rows } = await pool.query(
          "INSERT INTO todos (title, completed) VALUES ($1, $2) RETURNING *",
          [title, false],
        );
        await pool.end();
        return Response.json({ success: true, item: rows[0] });
      } catch (err: any) {
        return Response.json(
          { success: false, error: err.message },
          { status: 500 },
        );
      }
    }

    // 4. CRUD: Read
    if (url.pathname === "/test/crud" && request.method === "GET") {
      try {
        const { Pool } = await import("@neondatabase/serverless");
        const connectionString =
          "postgresql://neondb_owner:npg_gS2ocduyI9we@ep-silent-voice-a1xu4qpj-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require";
        const pool = new Pool({ connectionString });
        const { rows } = await pool.query("SELECT * FROM todos");
        await pool.end();
        return Response.json({ success: true, items: rows });
      } catch (err: any) {
        return Response.json(
          { success: false, error: err.message },
          { status: 500 },
        );
      }
    }

    // 5. CRUD: Update
    if (url.pathname.startsWith("/test/crud/") && request.method === "PUT") {
      try {
        const id = url.pathname.split("/").pop();
        const { completed } = (await request.json()) as any;
        const { Pool } = await import("@neondatabase/serverless");
        const connectionString =
          "postgresql://neondb_owner:npg_gS2ocduyI9we@ep-silent-voice-a1xu4qpj-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require";
        const pool = new Pool({ connectionString });
        const { rows } = await pool.query(
          "UPDATE todos SET completed = $1 WHERE id = $2 RETURNING *",
          [completed, id],
        );
        await pool.end();
        return Response.json({ success: true, item: rows[0] });
      } catch (err: any) {
        return Response.json(
          { success: false, error: err.message },
          { status: 500 },
        );
      }
    }

    // 6. CRUD: Delete
    if (url.pathname.startsWith("/test/crud/") && request.method === "DELETE") {
      try {
        const id = url.pathname.split("/").pop();
        const { Pool } = await import("@neondatabase/serverless");
        const connectionString =
          "postgresql://neondb_owner:npg_gS2ocduyI9we@ep-silent-voice-a1xu4qpj-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require";
        const pool = new Pool({ connectionString });
        await pool.query("DELETE FROM todos WHERE id = $1", [id]);
        await pool.end();
        return Response.json({ success: true, message: "Item deleted" });
      } catch (err: any) {
        return Response.json(
          { success: false, error: err.message },
          { status: 500 },
        );
      }
    }

    if (url.pathname === "/test/socket") {
      try {
        const data = await sdk.socket.emit("test_event", { message: "Hello from Socket!" });
        console.log('data', data)
        return Response.json({
          success: true,
          message: "Event emitted via Socket",
        });
      } catch (err: any) {
        return Response.json(
          { success: false, error: err.message, stack: err.stack },
          { status: 500 },
        );
      }
    }

    return new Response(
      "Hello from a blank Neon worker! Try /test/db, /test/db/direct, /test/crud/setup, or /test/crud",
    );
  },

  async queue(batch: any, env: any) {
    sdk.init(env);
    for (const msg of batch.messages) msg.ack();
  },
};
