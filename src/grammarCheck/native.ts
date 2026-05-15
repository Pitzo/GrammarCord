/*
 * GrammarCord — a Vencord plugin
 * Copyright (c) 2026 Pitzo
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { IpcMainInvokeEvent } from "electron";

interface GroqResponse {
    status: number;
    text?: string;
    error?: string;
}

export async function grammarCheck(
    _: IpcMainInvokeEvent,
    apiKey: string,
    model: string,
    text: string,
    systemPrompt: string
): Promise<GroqResponse> {
    if (!apiKey) return { status: 0, error: "No Groq API key configured" };
    if (!text?.trim()) return { status: 0, error: "No text provided" };

    try {
        const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model,
                temperature: 0.2,
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: text }
                ]
            })
        });

        if (!res.ok) {
            const body = await res.text();
            return { status: res.status, error: `Groq error ${res.status}: ${body.slice(0, 300)}` };
        }

        const data = await res.json() as {
            choices?: Array<{ message?: { content?: string; }; }>;
        };
        const out = data.choices?.[0]?.message?.content;
        if (typeof out !== "string") return { status: res.status, error: "Empty response from Groq" };

        return { status: res.status, text: out };
    } catch (e) {
        return { status: -1, error: String(e) };
    }
}
