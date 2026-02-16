const DISCORD_API = 'https://discord.com/api/v10';

export async function createSingleUseInvite(
  botToken: string,
  channelId: string
): Promise<string | null> {
  try {
    const res = await fetch(`${DISCORD_API}/channels/${channelId}/invites`, {
      method: 'POST',
      headers: {
        Authorization: `Bot ${botToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        max_uses: 1,
        max_age: 1800, // 30 minutes
        unique: true,
      }),
    });

    if (!res.ok) return null;

    const data = await res.json();
    return data.code ? `https://discord.gg/${data.code}` : null;
  } catch {
    return null;
  }
}
