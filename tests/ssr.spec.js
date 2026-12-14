import { test, expect } from "@playwright/test";
import { createSSRApp, ref } from "vue";
import { renderToString } from "vue/server-renderer";
import { HotkeyPlugin, useHotkey } from "../dist/vue-hotkey.esm.js";

test("should render on the server", async () => {
    const app = createSSRApp({
        setup() {
            const panel = ref(null);
            useHotkey(panel, "esc", () => {});
            useHotkey(() => document, "ctrl+k", () => {});
            return { panel };
        },
        template: `<div ref="panel" v-hotkey.ctrl+s.window.prevent="() => {}">Text</div>`
    });

    app.use(HotkeyPlugin);

    expect(await renderToString(app)).toBe("<div>Text</div>");
});
