exports.handler = async (event) => {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS"
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers, body: "" };
  }
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers, body: JSON.stringify({ error: "Niedozwolona metoda." }) };
  }

  const webhook = process.env.DISCORD_WEBHOOK_URL;
  if (!webhook) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: "Brak konfiguracji Discorda na serwerze." }) };
  }

  try {
    const data = JSON.parse(event.body || "{}");
    if (!Array.isArray(data.answers) || data.answers.length !== 12 ||
        data.answers.some(a => typeof a !== "string" || !a.trim() || a.length > 3000)) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: "Uzupełnij wszystkie pola. Odpowiedzi są za długie lub nieprawidłowe." }) };
    }

    const labels = [
      "Ile masz lat?", "Czy posiadasz Minecraft Premium?",
      "Sytuacja na czacie: Gracz1 / Gracz2", "Sytuacja na czacie: Gracz / Admin",
      "Co wniesiesz do naszej administracji?",
      "Dlaczego mamy wybrać ciebie?",
      "Nick Minecraft", "Nick Discord", "Czego oczekujesz od nas?",
      "Dlaczego chcesz zostać administratorem?",
      "Ile czasu możesz poświęcić na serwer?",
      "Czy byłeś kiedyś w administracji?"
    ];

    const safe = (s) => s.replace(/@/g, "@\u200b").slice(0, 1000);
    const fields = labels.map((name, i) => ({
      name: safe(name),
      value: safe(data.answers[i].trim()) || "—",
      inline: false
    }));

    const discordResponse = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "KILLMC.PL — Rekrutacja",
        allowed_mentions: { parse: [] },
        embeds: [{
          title: "📩 Nowe podanie do administracji KILLMC.PL",
          color: 15680553,
          fields,
          footer: { text: "KILLMC.PL • System rekrutacyjny" },
          timestamp: new Date().toISOString()
        }]
      })
    });

    if (!discordResponse.ok) {
      return { statusCode: 502, headers, body: JSON.stringify({ error: "Discord nie przyjął podania. Spróbuj ponownie później." }) };
    }

    return { statusCode: 200, headers, body: JSON.stringify({ ok: true }) };
  } catch (error) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: "Nieprawidłowe dane podania." }) };
  }
};
