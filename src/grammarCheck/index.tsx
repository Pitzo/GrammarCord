/*
 * GrammarCord — a Vencord plugin
 * Copyright (c) 2026 Pitzo
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { findGroupChildrenByChildId, NavContextMenuPatchCallback } from "@api/ContextMenu";
import { definePluginSettings } from "@api/Settings";
import { Logger } from "@utils/Logger";
import definePlugin, { OptionType, PluginNative } from "@utils/types";
import { ComponentDispatch, Menu, Toasts } from "@webpack/common";

const Native = VencordNative.pluginHelpers.GrammarCheck as PluginNative<typeof import("./native")>;

const logger = new Logger("GrammarCheck");

const DEFAULT_SYSTEM_PROMPT =
    "You are a precise grammar and spelling corrector. " +
    "Rewrite the user's text so it is grammatically correct, properly punctuated, and clearly worded. " +
    "Preserve the user's original meaning, tone, language, casing style, and any code, links, markdown, emoji, mentions (<@...>), or Discord-style formatting EXACTLY. " +
    "Do not translate. Do not add new sentences, explanations, quotes, or commentary. " +
    "Reply with ONLY the corrected text and nothing else.";

const settings = definePluginSettings({
    apiKey: {
        type: OptionType.STRING,
        description: "Groq API key — get one for free at https://console.groq.com/keys",
        default: "",
        placeholder: "gsk_..."
    },
    model: {
        type: OptionType.SELECT,
        description: "Groq model to use for grammar checking",
        options: [
            { label: "llama-3.1-8b-instant (fastest, recommended)", value: "llama-3.1-8b-instant", default: true },
            { label: "llama-3.3-70b-versatile (slower, higher quality)", value: "llama-3.3-70b-versatile" },
            { label: "openai/gpt-oss-20b", value: "openai/gpt-oss-20b" },
            { label: "openai/gpt-oss-120b", value: "openai/gpt-oss-120b" }
        ]
    },
    systemPrompt: {
        type: OptionType.STRING,
        description: "System prompt sent to the model. Leave default unless you know what you're doing.",
        default: DEFAULT_SYSTEM_PROMPT
    },
    showInMessages: {
        type: OptionType.BOOLEAN,
        description: "Also show 'Grammar Check' in the right-click menu of selected text inside messages (copies the corrected text to your clipboard).",
        default: true
    }
});

function stripSurroundingQuotes(s: string) {
    const trimmed = s.trim();
    if (
        (trimmed.startsWith("\"") && trimmed.endsWith("\"")) ||
        (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
        (trimmed.startsWith("`") && trimmed.endsWith("`"))
    ) {
        return trimmed.slice(1, -1);
    }
    return s;
}

function preserveOuterWhitespace(original: string, replacement: string) {
    const leading = original.match(/^\s*/)?.[0] ?? "";
    const trailing = original.match(/\s*$/)?.[0] ?? "";
    return leading + replacement.trim() + trailing;
}

async function callGroq(text: string): Promise<string | null> {
    const apiKey = settings.store.apiKey?.trim();
    if (!apiKey) {
        Toasts.show({
            id: Toasts.genId(),
            message: "GrammarCord: add your Groq API key in plugin settings first",
            type: Toasts.Type.FAILURE,
            options: { duration: 4000 }
        });
        return null;
    }

    const model = settings.store.model || "llama-3.1-8b-instant";
    const systemPrompt = settings.store.systemPrompt || DEFAULT_SYSTEM_PROMPT;

    const res = await Native.grammarCheck(apiKey, model, text, systemPrompt);

    if (res.error || !res.text) {
        logger.error("Groq error:", res);
        Toasts.show({
            id: Toasts.genId(),
            message: `Grammar check failed: ${res.error ?? "unknown error"}`,
            type: Toasts.Type.FAILURE
        });
        return null;
    }

    return stripSurroundingQuotes(res.text);
}

function replaceSelectionInChatInput(corrected: string) {
    ComponentDispatch.dispatch("INSERT_TEXT", {
        rawText: corrected,
        plainText: corrected
    });
}

async function runGrammarCheckOnChatInput(selectedText: string) {
    Toasts.show({
        id: Toasts.genId(),
        message: "Grammar checking...",
        type: Toasts.Type.MESSAGE,
        options: { duration: 1500 }
    });

    const corrected = await callGroq(selectedText);
    if (corrected == null) return;

    const finalText = preserveOuterWhitespace(selectedText, corrected);
    replaceSelectionInChatInput(finalText);

    Toasts.show({
        id: Toasts.genId(),
        message: "Grammar checked!",
        type: Toasts.Type.SUCCESS,
        options: { duration: 1500 }
    });
}

async function runGrammarCheckToClipboard(selectedText: string) {
    Toasts.show({
        id: Toasts.genId(),
        message: "Grammar checking...",
        type: Toasts.Type.MESSAGE,
        options: { duration: 1500 }
    });

    const corrected = await callGroq(selectedText);
    if (corrected == null) return;

    try {
        await navigator.clipboard.writeText(corrected);
        Toasts.show({
            id: Toasts.genId(),
            message: "Corrected text copied to clipboard",
            type: Toasts.Type.SUCCESS,
            options: { duration: 2000 }
        });
    } catch (e) {
        logger.error("Clipboard write failed", e);
        Toasts.show({
            id: Toasts.genId(),
            message: "Could not copy to clipboard",
            type: Toasts.Type.FAILURE
        });
    }
}

function getSelectionText(): string {
    return window.getSelection()?.toString() ?? "";
}

const GrammarCheckIcon = () => (
    <svg
        aria-hidden="true"
        role="img"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
    >
        <path
            fill="currentColor"
            d="M12 2a1 1 0 0 1 .92.606l3.5 8.394h4.08a1 1 0 0 1 .65 1.76l-3.3 2.85 1.27 4.96a1 1 0 0 1-1.52 1.08L12 18.9l-5.6 2.75a1 1 0 0 1-1.42-1.13l1.3-4.96L3 12.76A1 1 0 0 1 3.65 11h4.08l3.35-8.39A1 1 0 0 1 12 2Z"
            opacity=".15"
        />
        <path
            fill="currentColor"
            d="M5 4h9v2H7v4h6v2H7v4h7v2H5V4Zm12.5 8.5 1.4 1.4 2.6-2.6L20.1 9.9 17.5 12.5Zm-1.06 1.06-5.94 5.94V21h2.5l5.94-5.94-2.5-2.5Z"
        />
    </svg>
);

const textareaPatch: NavContextMenuPatchCallback = (children, _props) => {
    const selected = getSelectionText();
    if (!selected.trim() || selected.length > 4000) return;

    const item = (
        <Menu.MenuItem
            id="vc-grammar-check"
            label="Grammar Check"
            icon={GrammarCheckIcon}
            action={() => runGrammarCheckOnChatInput(selected)}
        />
    );

    const copyGroup =
        findGroupChildrenByChildId("copy", children) ??
        findGroupChildrenByChildId(["copy", "paste"], children);

    if (copyGroup) {
        copyGroup.push(item);
    } else {
        children.push(<Menu.MenuGroup>{item}</Menu.MenuGroup>);
    }
};

const messagePatch: NavContextMenuPatchCallback = (children, _props) => {
    if (!settings.store.showInMessages) return;

    const selected = getSelectionText();
    if (!selected.trim() || selected.length > 4000) return;

    const item = (
        <Menu.MenuItem
            id="vc-grammar-check-copy"
            label="Grammar Check (copy)"
            icon={GrammarCheckIcon}
            action={() => runGrammarCheckToClipboard(selected)}
        />
    );

    const group =
        findGroupChildrenByChildId("copy-text", children) ??
        findGroupChildrenByChildId("copy", children);

    if (group) {
        group.push(item);
    } else {
        children.push(<Menu.MenuGroup>{item}</Menu.MenuGroup>);
    }
};

export default definePlugin({
    name: "GrammarCheck",
    description:
        "GrammarCord — adds a 'Grammar Check' option to the right-click menu when you highlight text. " +
        "In the chat input it instantly replaces the selection with an AI-corrected version (via Groq). " +
        "On messages, it copies the corrected text to your clipboard.",
    authors: [
        {
            name: "Pitzo",
            id: 0n
        }
    ],
    settings,

    contextMenus: {
        "textarea-context": textareaPatch,
        "message": messagePatch
    }
});
