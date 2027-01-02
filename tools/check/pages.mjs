import pw from "/opt/npm-tools/node_modules/playwright/index.mjs";import fs from "fs";
const b=await pw.chromium.launch({executablePath:process.env.CH,args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const p=await b.newPage({viewport:{width:1100,height:640}});p.setDefaultTimeout(60000);await p.emulateMedia({reducedMotion:"reduce"});fs.mkdirSync("/tmp/aud",{recursive:true});
for(const id of process.argv.slice(2)){try{await p.goto("http://127.0.0.1:5211/?lesson="+id);await p.waitForFunction(()=>document.querySelector(".viewer canvas")&&!document.querySelector(".stage .status"),null,{timeout:120000});
const n=await p.locator(".rows .row-head").count();for(let i=0;i<n;i++){const r=p.locator(".rows .row-head").nth(i);if(await r.getAttribute("aria-expanded")!=="true")await r.click();await p.waitForTimeout(1500);await p.screenshot({path:`/tmp/aud/${id}-${String(i).padStart(2,"0")}.png`,clip:{x:400,y:0,width:700,height:640}});}console.log(id,n);}catch(e){console.log(id,"ERR",e.message.slice(0,120));}}
await b.close();
