import "jsr:@supabase/functions-js/edge-runtime.d.ts";

Deno.serve(() => {
  return new Response(
    JSON.stringify({
      ok: true,
      function: "weekly-maintenance",
      status: "placeholder",
      next_step: "Add optional weekly rollups or audit tasks if they are still needed after the first leaderboard pass."
    }),
    {
      headers: {
        "Content-Type": "application/json"
      }
    }
  );
});
