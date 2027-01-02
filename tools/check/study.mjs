import pw from "/opt/npm-tools/node_modules/playwright/index.mjs";
const b=await pw.chromium.launch({executablePath:process.env.CH,args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
for(const id of process.argv.slice(2)){const p=await b.newPage({viewport:{width:1300,height:760}});p.on("pageerror",e=>console.log("ERR",e.message));p.on("console",m=>m.type()==="error"&&console.log(id,m.text().slice(0,700)));
await p.goto("http://127.0.0.1:5211/?lesson="+id);await p.getByRole("button",{name:"Study tools",exact:true}).first().click();await p.waitForTimeout(1200);console.log(id,/went wrong/.test(await p.locator("body").innerText())?"CRASH":"ok");await p.close();}
await b.close();
