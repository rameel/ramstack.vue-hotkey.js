import type { ObjectDirective, ObjectPlugin } from "vue";
import { registerHotkey } from "@ramstack/hotkey";

const option_keys = ["stop", "passive", "prevent", "once", "capture", "trusted", "window", "document"];

// The element keeps the functions that unregister the hotkeys of a directive until it is unmounted.
type HotkeyHost = Record<string, (() => void)[] | null>;

/**
 * Represents an event triggered by a hotkey.
 * Extends the standard {@link KeyboardEvent} to include additional {@link hotkey} property.
 */
export interface HotkeyEvent extends KeyboardEvent {
    /**
     * Gets the hotkey that triggered this event.
     */
    readonly hotkey: string;
}

export const vHotkey: ObjectDirective<HTMLElement, (e: HotkeyEvent) => void> = {
    mounted(el, { arg, modifiers, value }) {
        const {
            stop,
            passive,
            prevent,
            once,
            capture,
            trusted
        } = modifiers;

        const target = modifiers.window   ? window :
                       modifiers.document ? document : el;

        (el as unknown as HotkeyHost)[create_key(modifiers)] = Object.keys(modifiers)
            .filter(k => !option_keys.includes(k))
            .map(hotkey => registerHotkey(
                target,
                hotkey,
                function (this: EventTarget, e) {
                    stop && e.stopPropagation();
                    prevent && e.preventDefault();
                    (e as KeyboardEvent & { hotkey: string }).hotkey = hotkey;
                    value?.call(this, e as HotkeyEvent);
                },
                arg ?? "keydown",
                {
                    capture,
                    passive,
                    once,
                    trusted
                }));
    },

    unmounted(el, binding) {
        const host = el as unknown as HotkeyHost;
        const key = create_key(binding.modifiers);
        host[key]?.forEach(r => r());
        host[key] = null;
    }
}

export const HotkeyPlugin : ObjectPlugin = {
    install(app) {
        app.directive("hotkey", vHotkey);
    },
};

export {
    registerHotkey
}

function create_key(modifiers: object): string {
    return `__hotkey[${ Object.keys(modifiers).join("+") }]`;
}
