// Secure proxy — your API key never leaves the server
export async function POST(req) {
  try {
    const { messages, system } = await req.json();

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        system,
        messages,
      }),
    });

    const data = await res.json();
    const content = data.content?.map((b) => b.text || "").join("") || "";
    return Response.json({ content });
  } catch (err) {
    return Response.json({ content: "⚠️ Server error. Try again." }, { status: 500 });
  }
}
