import process from "node:process";
import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
    await page.goto(`file://${process.cwd()}/tests/assets/index.html`);
});

test("should trigger a hotkey registered on the document", async ({ page }) => {
    await page.evaluate(() => window.__hotkeyTest.mount({
        setup() {
            const count = Vue.ref(0);
            useHotkey(document, "ctrl+k", () => count.value++);
            return { count };
        },
        template: `<span id="count">{{ count }}</span>`
    }));

    await page.keyboard.press("Control+K");

    await expect(page.locator("#count")).toHaveText("1");
});

test("should remove the hotkey when the component is unmounted", async ({ page }) => {
    await page.evaluate(() => {
        const count = Vue.ref(0);

        window.__hotkeyTest.mount({
            components: {
                Child: {
                    setup() {
                        useHotkey(document, "ctrl+k", () => count.value++);
                    },
                    template: `<span id="child"></span>`
                }
            },
            setup() {
                return { count, show: Vue.ref(true) };
            },
            template: `
                <div>
                    <Child v-if="show" />
                    <button id="hide" @click="show = false">Hide</button>
                    <span id="count">{{ count }}</span>
                </div>`
        });
    });

    await page.keyboard.press("Control+K");
    await expect(page.locator("#count")).toHaveText("1");

    await page.locator("#hide").click();
    await page.locator("#child").waitFor({ state: "detached" });

    await page.keyboard.press("Control+K");
    await expect(page.locator("#count")).toHaveText("1");
});

test("should register the hotkey on a template ref", async ({ page }) => {
    await page.evaluate(() => window.__hotkeyTest.mount({
        setup() {
            const count = Vue.ref(0);
            const panel = Vue.ref(null);
            useHotkey(panel, "ctrl+k", () => count.value++);
            return { count, panel };
        },
        template: `
            <div>
                <div ref="panel">
                    <input id="inside">
                </div>
                <input id="outside">
                <span id="count">{{ count }}</span>
            </div>`
    }));

    await page.locator("#inside").focus();
    await page.keyboard.press("Control+K");
    await expect(page.locator("#count")).toHaveText("1");

    await page.locator("#outside").focus();
    await page.keyboard.press("Control+K");
    await expect(page.locator("#count")).toHaveText("1");
});

test("should resolve a selector after the component is mounted", async ({ page }) => {
    await page.evaluate(() => window.__hotkeyTest.mount({
        setup() {
            const count = Vue.ref(0);
            useHotkey("#panel", "ctrl+k", () => count.value++);
            return { count };
        },
        template: `
            <div>
                <div id="panel">
                    <input id="inside">
                </div>
                <span id="count">{{ count }}</span>
            </div>`
    }));

    await page.locator("#inside").focus();
    await page.keyboard.press("Control+K");

    await expect(page.locator("#count")).toHaveText("1");
});

test("should follow the target when it changes", async ({ page }) => {
    await page.evaluate(() => window.__hotkeyTest.mount({
        setup() {
            const count = Vue.ref(0);
            const target = Vue.ref(null);
            useHotkey(target, "ctrl+k", () => count.value++);
            return {
                count,
                set: () => target.value = document,
                clear: () => target.value = null
            };
        },
        template: `
            <div>
                <button id="set" @click="set">Set</button>
                <button id="clear" @click="clear">Clear</button>
                <span id="count">{{ count }}</span>
            </div>`
    }));

    // No target yet
    await page.keyboard.press("Control+K");
    await expect(page.locator("#count")).toHaveText("0");

    await page.locator("#set").click();
    await page.keyboard.press("Control+K");
    await expect(page.locator("#count")).toHaveText("1");

    await page.locator("#clear").click();
    await page.keyboard.press("Control+K");
    await expect(page.locator("#count")).toHaveText("1");
});

test("should pass the event name and options", async ({ page }) => {
    await page.evaluate(() => window.__hotkeyTest.mount({
        setup() {
            const count = Vue.ref(0);
            useHotkey(document, "esc", () => count.value++, "keyup", { once: true });
            return { count };
        },
        template: `<span id="count">{{ count }}</span>`
    }));

    await page.keyboard.down("Escape");
    await expect(page.locator("#count")).toHaveText("0");

    await page.keyboard.up("Escape");
    await expect(page.locator("#count")).toHaveText("1");

    await page.keyboard.press("Escape");
    await expect(page.locator("#count")).toHaveText("1");
});

test("should remove the hotkey with the returned function", async ({ page }) => {
    await page.evaluate(() => window.__hotkeyTest.mount({
        setup() {
            const count = Vue.ref(0);
            const remove = useHotkey(document, "ctrl+k", () => count.value++);
            return { count, remove };
        },
        template: `
            <div>
                <button id="remove" @click="remove()">Remove</button>
                <span id="count">{{ count }}</span>
            </div>`
    }));

    await page.keyboard.press("Control+K");
    await expect(page.locator("#count")).toHaveText("1");

    await page.locator("#remove").click();
    await page.keyboard.press("Control+K");
    await expect(page.locator("#count")).toHaveText("1");
});

test("should remove the hotkey when the effect scope is stopped", async ({ page }) => {
    await page.evaluate(() => {
        window.__count = 0;
        window.__scope = Vue.effectScope();
        window.__scope.run(() => useHotkey(document, "ctrl+k", () => window.__count++));
    });

    await page.keyboard.press("Control+K");
    expect(await page.evaluate(() => window.__count)).toBe(1);

    await page.evaluate(() => window.__scope.stop());
    await page.keyboard.press("Control+K");
    expect(await page.evaluate(() => window.__count)).toBe(1);
});
