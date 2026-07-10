import { decryptToken, encryptToken } from "@/lib/crypto/tokens";

type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
};

function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

export function getMicrosoftAuthUrl(state: string) {
  const clientId = requireEnv("MICROSOFT_CLIENT_ID");
  const redirectUri = requireEnv("MICROSOFT_REDIRECT_URI");
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    redirect_uri: redirectUri,
    response_mode: "query",
    scope: "offline_access Files.ReadWrite User.Read",
    state,
  });
  return `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?${params}`;
}

export async function exchangeMicrosoftCode(code: string): Promise<TokenResponse> {
  const clientId = requireEnv("MICROSOFT_CLIENT_ID");
  const clientSecret = requireEnv("MICROSOFT_CLIENT_SECRET");
  const redirectUri = requireEnv("MICROSOFT_REDIRECT_URI");

  const response = await fetch(
    "https://login.microsoftonline.com/common/oauth2/v2.0/token",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    },
  );

  if (!response.ok) {
    throw new Error("Failed to exchange Microsoft authorization code");
  }

  return response.json() as Promise<TokenResponse>;
}

export async function refreshMicrosoftToken(
  encryptedRefreshToken: string,
): Promise<TokenResponse> {
  const clientId = requireEnv("MICROSOFT_CLIENT_ID");
  const clientSecret = requireEnv("MICROSOFT_CLIENT_SECRET");
  const refreshToken = decryptToken(encryptedRefreshToken);

  const response = await fetch(
    "https://login.microsoftonline.com/common/oauth2/v2.0/token",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
    },
  );

  if (!response.ok) {
    throw new Error("Failed to refresh Microsoft token");
  }

  return response.json() as Promise<TokenResponse>;
}

export async function getValidAccessToken(connection: {
  accessTokenEncrypted: string | null;
  refreshTokenEncrypted: string | null;
  tokenExpiresAt: Date | null;
}) {
  if (
    connection.accessTokenEncrypted &&
    connection.tokenExpiresAt &&
    connection.tokenExpiresAt.getTime() > Date.now() + 60_000
  ) {
    return decryptToken(connection.accessTokenEncrypted);
  }

  if (!connection.refreshTokenEncrypted) {
    throw new Error("Excel connection is not authenticated. Reconnect in Settings.");
  }

  const tokens = await refreshMicrosoftToken(connection.refreshTokenEncrypted);
  return tokens.access_token;
}

export function storeTokens(tokens: TokenResponse) {
  return {
    accessTokenEncrypted: encryptToken(tokens.access_token),
    refreshTokenEncrypted: tokens.refresh_token
      ? encryptToken(tokens.refresh_token)
      : null,
    tokenExpiresAt: new Date(Date.now() + tokens.expires_in * 1000),
  };
}

export async function readExcelRange(
  accessToken: string,
  itemId: string,
  worksheetName: string,
  address = "A1:Z2000",
) {
  const url = `https://graph.microsoft.com/v1.0/me/drive/items/${itemId}/workbook/worksheets/${encodeURIComponent(worksheetName)}/range(address='${address}')`;

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Graph API read failed: ${body.slice(0, 200)}`);
  }

  const json = (await response.json()) as { values?: (string | number | null)[][] };
  return json.values ?? [];
}

export function extractDriveItemId(workbookUrl: string) {
  const idMatch = workbookUrl.match(/[?&]id=([^&]+)/i);
  if (idMatch) return decodeURIComponent(idMatch[1]);

  const pathMatch = workbookUrl.match(/items\/([^/?]+)/i);
  if (pathMatch) return pathMatch[1];

  throw new Error(
    "Could not parse workbook URL. Paste a OneDrive/SharePoint sharing link.",
  );
}
