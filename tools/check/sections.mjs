import pw from "/opt/npm-tools/node_modules/playwright/index.mjs";
const b=await pw.chromium.launch({executablePath:process.env.CH,args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const p=await b.newPage({viewport:{width:1300,height:720}});p.setDefaultTimeout(120000);p.on("pageerror",e=>console.log("ERR",e.message));await p.emulateMedia({reducedMotion:"reduce"});
let k=0;for(const a of process.argv.slice(2)){const [id,...secs]=a.split("|");await p.goto("http://127.0.0.1:5211/?lesson="+id);await p.waitForFunction(()=>document.querySelector(".viewer canvas")&&!document.querySelector(".stage .status"),null,{timeout:180000});
for(const s of secs){await p.getByRole("button",{name:new RegExp("^"+s)}).first().click();await p.waitForTimeout(2500);await p.screenshot({path:`/tmp/v${k++}.png`});await p.getByRole("button",{name:new RegExp("^"+s)}).first().click();}}
await b.close();console.log(k)
