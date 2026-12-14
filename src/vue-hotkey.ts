import type { ObjectDirective, ObjectPlugin } from "vue";
import { registerHotkey } from "@ramstack/hotkey";

const option_keys = ["stop", "passive", "prevent", "once", "capture", "trusted", "window", "document"];

const key = Symbol();

// A v-hotkey directive of the element: its current handler and the functions that remove its hotkeys.
interface HotkeyState {
    handler: ((e: HotkeyEvent) => void) | undefined;
    cleanups: (() => void)[];
}

// An element of the directive holds the state of each v-hotkey directive, by its argument and modifiers:
// an element can have several of them, such as v-hotkey.space and v-hotkey:keyup.space.
interface HotkeyElement extends HTMLElement {
    [key]?: Map<string, HotkeyState> | null;
}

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
    mounted(el: HotkeyElement, { arg, modifiers, value }) {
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

        const state: HotkeyState = {
            handler: value,
            cleanups: []
        };

        state.cleanups = Object.keys(modifiers)
            .filter(k => !option_keys.includes(k))
            .map(hotkey => registerHotkey(
                target,
                hotkey,
                function (this: EventTarget, e) {
                    stop && e.stopPropagation();
                    prevent && e.preventDefault();
                    (e as KeyboardEvent & { hotkey: string }).hotkey = hotkey;
                    state.handler?.call(this, e as HotkeyEvent);
                },
                arg ?? "keydown",
                {
                    capture,
                    passive,
                    once,
                    trusted
                }));

        (el[key] || (el[key] = new Map())).set(state_key(arg, modifiers), state);
    },

    updated(el: HotkeyElement, { arg, modifiers, value }) {
        const state = el[key]?.get(state_key(arg, modifiers));
        state && (state.handler = value);
    },

    unmounted(el: HotkeyElement) {
        // Vue unmounts the directives of an element only with the element,
        // so the first call removes the hotkeys of all of them.
        el[key]?.forEach(state => state.cleanups.forEach(cleanup => cleanup()));
        el[key] = null;
    }
}

export const HotkeyPlugin: ObjectPlugin = {
    install(app) {
        app.directive("hotkey", vHotkey);
    }
}

export {
    registerHotkey
}

function state_key(arg: string | undefined, modifiers: object): string {
    return [arg, ...Object.keys(modifiers)].join(".");
}
