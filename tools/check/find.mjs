import pw from "/opt/npm-tools/node_modules/playwright/index.mjs";
const b=await pw.chromium.launch({executablePath:process.env.CH,args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const page=await b.newPage({viewport:{width:1200,height:760}});page.setDefaultTimeout(60000);page.on("pageerror",e=>console.log("ERR",e.message));await page.emulateMedia({reducedMotion:"reduce"});
const button=(n)=>page.getByRole("button",{name:n,exact:true});
await page.goto("http://127.0.0.1:5211/?lesson="+process.argv[2]+"");await page.waitForFunction(()=>document.querySelector(".viewer canvas")&&!document.querySelector(".stage .status"));
const t0=Date.now();
for(const level of process.argv.slice(3)){await page.locator(".tabs").getByRole("button",{name:"Practise"}).click();await button(level).click();await page.getByRole("button",{name:/^Find it/}).first().click();
for(let k=0;k<14&&Date.now()-t0<1500000;k++){await page.waitForTimeout(700);const a=await page.evaluate(()=>{const s=document.querySelector(".stage").getBoundingClientRect();return{l:document.querySelector(".panel").getBoundingClientRect().right+20,r:s.right-10,b:s.bottom-90}});
const q=(await page.locator(".panel").innerText()).split("\n").filter(x=>/^(Find|Click|Where)/i.test(x)||/\?$/.test(x)).join("|").slice(0,110);if(k==0)await page.screenshot({path:"/tmp/pf.png"});
let ok=false,n=0;s:for(const st of (/fold|gutter|recess|Root|pouch/i.test(q)?[56,28]:[56,28]))for(let y=100;y<a.b;y+=st)for(let x=a.l+st/2;x<a.r;x+=st){await page.mouse.click(x,y);n++;const said=await page.locator(".say").innerText().catch(()=>"");if(/^Correct/.test(said)){ok=true;break s;}}
console.log(level,k,ok?"ok":"NOT FOUND",n,q);if(!ok){await page.screenshot({path:`/tmp/nf_${process.argv[2]}_${level}_${k}.png`});}
if(!ok){const g=page.getByRole("button",{name:/^(Show|Give up|Skip|I don)/}).first();if(await g.count())await g.click();}const nx=button("Solid");if(!await nx.count())break;await nx.click();if(!(await page.locator(".say").count()))break;}
const lv=button("Leave");if(await lv.count())await lv.click();}
await b.close();
