import "jsr:@supabase/functions-js/edge-runtime.d.ts";

Deno.serve(() => {
  return new Response(
    JSON.stringify({
      ok: true,
      function: "review-notify",
      status: "placeholder",
      next_step: "Notify admins when OCR drafts contain unmapped exercises."
    }),
    {
      headers: {
        "Content-Type": "application/json"
      }
    }
  );
});
