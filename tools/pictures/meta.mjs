import { register } from "node:module";import fs from "fs";
register("data:text/javascript,"+encodeURIComponent(`export async function resolve(s,c,n){try{return await n(s,c)}catch(e){if(s.startsWith("."))return n(s+".ts",c);throw e}}`));
const {LESSONS}=await import(new URL("../../bams-anatomy-lab/src/lesson/lessons/index.ts", import.meta.url).href);
fs.writeFileSync(process.argv[2],JSON.stringify(LESSONS));
