// Set by build.mjs from package.json; "dev" when run from source.
declare const __AIDEA_BOARD_VERSION__: string | undefined;
export const VERSION: string = typeof __AIDEA_BOARD_VERSION__ === "string" ? __AIDEA_BOARD_VERSION__ : "0.0.0-dev";
