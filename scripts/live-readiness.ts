const baseUrl = process.env.SMOKE_BASE_URL ?? "http://localhost:3000";

async function main(): Promise<void> {
  const urls = [
    `${stripTrailingSlash(baseUrl)}/healthz`,
    `${stripTrailingSlash(baseUrl)}/diagnostics/auth`,
    `${stripTrailingSlash(baseUrl)}/.well-known/oauth-protected-resource/mcp`,
    `${stripTrailingSlash(baseUrl)}/.well-known/oauth-authorization-server`
  ];

  for (const url of urls) {
    const response = await fetch(url);
    const text = await response.text();
    console.log(`\n[${response.status}] ${url}`);
    console.log(text);
  }
}

function stripTrailingSlash(value: string): string {
  return value.endsWith("/") ? value.slice(0, -1) : value;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
