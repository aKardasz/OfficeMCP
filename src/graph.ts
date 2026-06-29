import mammoth from "mammoth";

import { config } from "./config.js";

const graphBaseUrl = "https://graph.microsoft.com/v1.0";

export class GraphClient {
  constructor(private readonly accessToken: string) {}

  async get<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${graphBaseUrl}${path}`, {
      ...init,
      method: "GET",
      headers: this.headers(init?.headers)
    });

    return this.handleJson<T>(response);
  }

  async post<T>(path: string, body: unknown, init?: RequestInit): Promise<T> {
    const response = await fetch(`${graphBaseUrl}${path}`, {
      ...init,
      method: "POST",
      headers: this.headers(init?.headers),
      body: JSON.stringify(body)
    });

    return this.handleJson<T>(response);
  }

  async postNoContent(path: string, body: unknown, init?: RequestInit): Promise<void> {
    const response = await fetch(`${graphBaseUrl}${path}`, {
      ...init,
      method: "POST",
      headers: this.headers(init?.headers),
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Graph request failed: ${response.status} ${response.statusText} ${text}`);
    }
  }

  async patch<T>(path: string, body: unknown, init?: RequestInit): Promise<T> {
    const response = await fetch(`${graphBaseUrl}${path}`, {
      ...init,
      method: "PATCH",
      headers: this.headers(init?.headers),
      body: JSON.stringify(body)
    });

    return this.handleJson<T>(response);
  }

  async delete(path: string, init?: RequestInit): Promise<void> {
    const response = await fetch(`${graphBaseUrl}${path}`, {
      ...init,
      method: "DELETE",
      headers: this.headers(init?.headers)
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Graph request failed: ${response.status} ${response.statusText} ${text}`);
    }
  }

  async download(path: string): Promise<Buffer> {
    const response = await fetch(`${graphBaseUrl}${path}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${this.accessToken}`
      }
    });

    if (!response.ok) {
      throw new Error(`Graph download failed: ${response.status} ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }

  async extractWordText(driveId: string, itemId: string): Promise<{ text: string; truncated: boolean }> {
    const metadata = await this.get<{ size?: number }>(`/drives/${driveId}/items/${itemId}?$select=id,name,size`);
    const size = metadata.size ?? 0;
    if (size > config.MAX_FILE_SIZE_BYTES) {
      throw new Error(`File exceeds max size of ${config.MAX_FILE_SIZE_BYTES} bytes.`);
    }

    const buffer = await this.download(`/drives/${driveId}/items/${itemId}/content`);
    const result = await mammoth.extractRawText({ buffer });
    return {
      text: result.value.trim(),
      truncated: false
    };
  }

  private headers(existing?: HeadersInit): HeadersInit {
    return {
      Authorization: `Bearer ${this.accessToken}`,
      "Content-Type": "application/json",
      ...(existing ?? {})
    };
  }

  private async handleJson<T>(response: Response): Promise<T> {
    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Graph request failed: ${response.status} ${response.statusText} ${text}`);
    }

    return (await response.json()) as T;
  }
}
