import { dts } from "rolldown-plugin-dts";

const input = "src/vue-hotkey.ts";

// Vue is a peer dependency, while @ramstack/hotkey is bundled, its declarations included:
// the package doesn't depend on it at runtime.
const external = ["vue"];

const iife = {
    name: "window",
    format: "iife",
    extend: true,
    // The global build of Vue defines it as Vue.
    globals: {
        vue: "Vue"
    },
    // The source is an ES module, so the code needs "use strict". It goes inside the wrapper:
    // "strict: true" puts it at the top of the file, where it turns the assignment to window.window,
    // which "extend" emits and which has only a getter, into a TypeError.
    strict: false,
    intro: "\"use strict\";",
    // With "extend", the exports object is the window itself:
    // Symbol.toStringTag would turn it into "[object Module]".
    generatedCode: {
        symbols: false
    },
    comments: false
};

export default [{
    input,
    external,
    experimental: {
        // Don't mark where the code of the bundled @ramstack/hotkey starts with its path in node_modules.
        attachDebugInfo: "none"
    },
    output: [{
        file: "dist/vue-hotkey.esm.js",
        format: "esm",
        comments: false
    }, {
        file: "dist/vue-hotkey.esm.min.js",
        format: "esm",
        minify: true,
        comments: false
    }, {
        ...iife,
        file: "dist/vue-hotkey.js"
    }, {
        ...iife,
        file: "dist/vue-hotkey.min.js",
        minify: true
    }]
}, {
    input,
    external,
    output: {
        dir: "dist/types"
    },
    plugins: [
        dts({ dtsOnly: true })
    ]
}];
