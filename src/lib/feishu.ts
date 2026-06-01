import { readFile, writeFile, mkdir } from "fs/promises";
import path from "path";
import fs from "fs";

const FEISHU_BASE = "https://open.feishu.cn/open-apis";
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2000;

async function withRetry<T>(fn: () => Promise<T>, label: string): Promise<T> {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt === MAX_RETRIES) throw err;
      const msg = err instanceof Error ? err.message : "Unknown error";
      console.log(`[Feishu] ${label} attempt ${attempt} failed: ${msg}, retrying in ${RETRY_DELAY_MS}ms...`);
      await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
    }
  }
  throw new Error("Unreachable");
}

// ─── Token Management ───

let cachedToken: { token: string; expiresAt: number } | null = null;

export async function getTenantToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.token;
  }

  const res = await fetch(`${FEISHU_BASE}/auth/v3/tenant_access_token/internal`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      app_id: process.env.FEISHU_APP_ID,
      app_secret: process.env.FEISHU_APP_SECRET,
    }),
  });

  const data = (await res.json()) as {
    code: number;
    msg: string;
    tenant_access_token: string;
    expire: number;
  };

  if (data.code !== 0) {
    throw new Error(`Feishu token error: ${data.msg}`);
  }

  cachedToken = {
    token: data.tenant_access_token,
    expiresAt: Date.now() + (data.expire - 300) * 1000,
  };

  return cachedToken.token;
}

// ─── Image Upload ───

export async function uploadImage(filePath: string): Promise<string> {
  return withRetry(async () => {
    const token = await getTenantToken();
    const fileBuffer = await readFile(filePath);
    const fileName = path.basename(filePath);

    const form = new FormData();
    form.append("image_type", "message");
    form.append("image", new Blob([fileBuffer], { type: "image/png" }), fileName);

    const res = await fetch(`${FEISHU_BASE}/im/v1/images`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });

    const data = (await res.json()) as {
      code: number;
      msg: string;
      data?: { image_key: string };
    };

    if (data.code !== 0 || !data.data?.image_key) {
      throw new Error(`Feishu upload error: ${data.msg}`);
    }

    return data.data.image_key;
  }, "uploadImage");
}

// ─── Card Data Store (in-memory, keyed by messageId) ───

export interface CardCountry {
  code: string;
  name: string;
  nameEn: string;
  imageKey: string;
}

export interface CardMeta {
  items: CardCountry[];
  gender: string;
  batchIndex: number;
  totalBatches: number;
}

const STORE_DIR = path.join(process.cwd(), ".card-store");
const STORE_FILE = path.join(STORE_DIR, "cards.json");

function readStore(): Record<string, CardMeta> {
  try {
    const raw = fs.readFileSync(STORE_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function writeStore(store: Record<string, CardMeta>) {
  fs.mkdirSync(STORE_DIR, { recursive: true });
  fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2));
}

export function saveCardData(messageId: string, meta: CardMeta) {
  const store = readStore();
  store[messageId] = meta;
  writeStore(store);
}

export function getCardData(messageId: string): CardMeta | undefined {
  const store = readStore();
  return store[messageId];
}

// ─── Card JSON Builder (with Regenerate buttons) ───

function buildCardJson(
  batch: CardCountry[],
  gender: string,
  batchIndex: number,
  totalBatches: number
): Record<string, unknown> {
  const genderLabel = gender === "male" ? "Male" : "Female";
  const rows: Record<string, unknown>[] = [];

  for (let i = 0; i < batch.length; i += 3) {
    const chunk = batch.slice(i, i + 3);

    const columns = chunk.map((item) => ({
      tag: "column",
      width: "weighted",
      weight: 1,
      vertical_align: "top",
      elements: [
        {
          tag: "img",
          img_key: item.imageKey,
          alt: { tag: "plain_text", content: item.nameEn },
          mode: "crop_center",
          preview: true,
        },
        {
          tag: "markdown",
          content: `**${item.name}**\n${item.nameEn}`,
          text_align: "center",
        },
        {
          tag: "button",
          text: { tag: "plain_text", content: `🔄 Redo` },
          type: "default",
          behaviors: [
            {
              type: "callback",
              value: {
                action: "regenerate",
                code: item.code,
                gender,
              },
            },
          ],
        },
      ],
    }));

    rows.push({
      tag: "column_set",
      flex_mode: "none",
      background_style: "default",
      columns,
    });
  }

  return {
    config: { wide_screen_mode: true },
    header: {
      template: "turquoise",
      title: {
        tag: "plain_text",
        content: `🎨 Batch ${batchIndex}/${totalBatches} — ${genderLabel}`,
      },
    },
    elements: [
      ...rows,
      {
        tag: "note",
        elements: [
          {
            tag: "plain_text",
            content: `Generated by Global Muse · ${new Date().toLocaleString("zh-CN")}`,
          },
        ],
      },
    ],
  };
}

// ─── Send Card & Return messageId ───

export async function sendBatchCard(
  batch: CardCountry[],
  gender: string,
  batchIndex: number,
  totalBatches: number
): Promise<string> {
  return withRetry(async () => {
    const token = await getTenantToken();
    const card = buildCardJson(batch, gender, batchIndex, totalBatches);

    const res = await fetch(
      `${FEISHU_BASE}/im/v1/messages?receive_id_type=open_id`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          receive_id: process.env.FEISHU_RECEIVE_ID,
          msg_type: "interactive",
          content: JSON.stringify(card),
        }),
      }
    );

    const data = (await res.json()) as {
      code: number;
      msg: string;
      data?: { message_id: string };
    };

    if (data.code !== 0) {
      throw new Error(`Feishu send error: ${data.msg}`);
    }

    const messageId = data.data?.message_id ?? "";

    if (messageId) {
      saveCardData(messageId, { items: batch, gender, batchIndex, totalBatches });
    }

    return messageId;
  }, "sendBatchCard");
}

// ─── Update Existing Card ───

export async function updateMessageCard(
  messageId: string,
  batch: CardCountry[],
  gender: string,
  batchIndex: number,
  totalBatches: number
): Promise<void> {
  return withRetry(async () => {
    const token = await getTenantToken();
    const card = buildCardJson(batch, gender, batchIndex, totalBatches);

    const res = await fetch(`${FEISHU_BASE}/im/v1/messages/${messageId}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        msg_type: "interactive",
        content: JSON.stringify(card),
      }),
    });

    const data = (await res.json()) as { code: number; msg: string };

    if (data.code !== 0) {
      throw new Error(`Feishu update card error: ${data.msg}`);
    }

    saveCardData(messageId, { items: batch, gender, batchIndex, totalBatches });
  }, "updateMessageCard");
}
