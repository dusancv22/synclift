import "jsr:@supabase/functions-js/edge-runtime.d.ts";

Deno.serve(() => {
  return new Response(
    JSON.stringify({
      ok: true,
      function: "ocr-sync",
      status: "placeholder",
      next_step: "Fetch OCR source, persist import runs, and create workout drafts."
    }),
    {
      headers: {
        "Content-Type": "application/json"
      }
    }
  );
});
