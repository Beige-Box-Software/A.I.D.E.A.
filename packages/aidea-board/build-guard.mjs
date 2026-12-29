// What the skill's key-free script must not contain. build.mjs refuses to write the script when
// skillBuildLeaks() returns anything; test/review3.test.ts feeds it code directly.

import { parse } from "acorn";

// The skill build must not reach the network, run commands or read a key. These checks are a tripwire
// for a change that brings such code in by accident, not a sandbox: node:fs alone can read and write
// anywhere, and code written to get past a static check will get past this one. Review still matters.
// 1. It is not built from the model client, the key lookup, the reader of the user's config file or the SDK.
const forbiddenInputs = [
  /@anthropic-ai/,
  /providers\/anthropic\.ts$/,
  /storage\/credentials\.ts$/,
  /storage\/config-file\.ts$/,
  /cli\/client\.ts$/,
  /cli\/commands-api\.ts$/,
  /cli\/commands-config\.ts$/,
];
// 2. It loads only these Node modules. An allowlist, so a module nobody thought of (http2, dgram,
//    worker_threads, a bare "https") fails the build instead of slipping past a list of bad names.
const allowedModules = new Set(["node:crypto", "node:fs", "node:os", "node:path", "node:util"]);
// 3. Its text does not name the API host or the config file.
const forbiddenText = [/api\.anthropic\.com/, /config\.json/];
// 4. Its code does not use the names that load a module at run time, evaluate text or open a connection.
//    Checked on the parsed program, so the words may appear in a prompt or a message but not as code:
//    as an identifier (fetch, globalThis.fetch, const { fetch: f } = ..., [url].map(fetch)), as a
//    property (process.getBuiltinModule), as process[...] or as import().
const forbiddenNames = new Set([
  "fetch", "globalThis", "eval", "Function", "require", "createRequire", "importScripts",
  "WebSocket", "EventSource", "XMLHttpRequest", "sendBeacon", "navigator",
  "getBuiltinModule", "binding", "_linkedBinding", "dlopen", "execve",
  "Deno", "Bun",
]);

function forbiddenCode(code) {
  // Throws on text that is not a valid module: a script the guard cannot read is not one to ship.
  const program = parse(code, { ecmaVersion: "latest", sourceType: "module" });
  const found = new Set();
  const visit = (node) => {
    if (node.type === "Identifier" && forbiddenNames.has(node.name)) found.add(node.name);
    else if (node.type === "ImportExpression") found.add("import()");
    else if (node.type === "MemberExpression" && node.computed && node.object.type === "Identifier" && node.object.name === "process") found.add("process[...]");
    for (const child of Object.values(node).flat()) if (child && typeof child.type === "string") visit(child);
  };
  visit(program);
  return [...found].sort();
}

/**
 * @param {{ inputs: string[], external: string[], code: string }} build the source files bundled in, the modules still loaded at run time, and the bundle's text
 * @returns {string[]} what the build must not have; empty when it is clean
 */
export function skillBuildLeaks(build) {
  return [
    ...build.inputs.filter((f) => forbiddenInputs.some((re) => re.test(f))).map((f) => `source file ${f}`),
    ...build.external.filter((m) => !allowedModules.has(m)).map((m) => `module ${m}`),
    ...forbiddenText.filter((re) => re.test(build.code)).map((re) => `text matching ${re}`),
    ...forbiddenCode(build.code).map((name) => `code that uses ${name}`),
  ];
}
