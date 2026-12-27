// The repo folder and the (gitignored) screenshot folder, wherever the repo is checked out.
import fs from "node:fs";
import {fileURLToPath} from "node:url";
export const ROOT=fileURLToPath(new URL("../",import.meta.url));
export const SHOTS=ROOT+"shots/";
fs.mkdirSync(SHOTS,{recursive:true});
