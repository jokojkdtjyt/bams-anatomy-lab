// Plays through the published site: lesson, questions, CT, X-ray and MRI.
// Run: node tests/live.mjs [address]
import { chromium } from "playwright";

const address = process.argv[2] || "https://jokojkdtjyt.github.io/bams-anatomy-lab/";
const browser = await chromium.launch({ args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.setDefaultTimeout(90000);
const problems = [];
page.on("pageerror", (error) => problems.push("page error: " + error.message));
page.on("response", (response) => { if (response.status() >= 400) problems.push(response.status() + " " + response.url()); });
const button = (name, exact = true) => page.getByRole("button", { name, exact });
const expect = (ok, message) => { if (!ok) throw new Error(message); };
const settle = (ms = 1200) => page.waitForTimeout(ms);

try {
  await page.goto(address, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.querySelector(".viewer canvas") && !document.querySelector(".stage .status"));

  // Lesson: every structure in the search list can be shown
  await page.getByLabel("Find a structure").fill("");
  await page.getByLabel("Find a structure").focus();
  const structures = await page.locator(".found button").allInnerTexts();
  expect(structures.length >= 39, "Only " + structures.length + " structures were found in the 3D model");
  await page.locator(".found button", { hasText: /^Superior mesenteric vein$/ }).click();
  await page.locator(".caption h2", { hasText: "Superior mesenteric vein" }).waitFor();
  // The opened mesentery takes the place of the loops
  await page.getByLabel("Find a structure").fill("Root of the mesentery");
  await page.locator(".found button").first().click();
  await page.locator(".caption h2", { hasText: "Root of the mesentery" }).waitFor();
  console.log("PASS lesson:", structures.length, "structures");

  // Name it: a near miss, a wrong name, then the right one without pressing Enter
  await page.locator(".nav").getByRole("button", { name: "Practise" }).click();
  const answer = page.getByLabel("Your answer");
  await answer.fill("jejunun"); await answer.press("Enter");
  await page.getByText("Check the spelling").waitFor();
  await answer.fill("duodenum"); await answer.press("Enter");
  await page.getByText("Try again.").waitFor();
  await answer.fill("jejunum");
  await page.getByText("Correct.").waitFor();
  await button("Again").click();
  await page.getByText("2 of 13").waitFor();
  await button("Leave").click();
  console.log("PASS name it");

  // Choose: play a whole advanced round to its end. Without animations, so it goes faster.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator(".tabs").getByRole("button", { name: "Practise" }).click();
  await button("Advanced").click();
  await button("Choose Pick from four answers").click();
  const total = Number((await page.locator(".tally span").first().innerText()).split(" of ")[1]);
  for (let i = 0; i < total; i++) {
    for (;;) {
      await page.locator(".choice:enabled").first().click();
      if (await page.locator(".rate").count()) break;
    }
    expect(await page.locator(".choice.good").count() === 1, "No single right answer in question " + (i + 1));
    await button("Solid").click();
  }
  await page.getByText("Session finished").waitFor();
  await button("Back to the lesson").click();
  console.log("PASS choose:", total, "questions");

  // The other lessons open from their own address and work the same way
  for (const [id, title, count, structure] of [["liver", "Liver and bile ducts", 39, "Falciform ligament"], ["oral-cavity", "The oral cavity", 37, "Styloglossus"],
    ["duodenum-pancreas-spleen", "Duodenum, pancreas and spleen", 43, "Major duodenal papilla"], ["stomach", "The stomach", 46, "Short gastric arteries"], ["abdominal-wall", "The abdominal wall", 38, "Deep inguinal ring"],
    ["pharynx", "The pharynx", 42, "Tubal torus"], ["oesophagus", "The oesophagus", 43, "Thoracic duct"],
    ["colon", "Anatomy of the colon", 78, "Arcade of Riolan"], ["rectum-anal-canal", "Anatomy of the rectum and anal canal", 79, "Pectinate line"], ["peritoneum", "Peritoneum and peritoneal cavity", 72, "Foramen of Winslow"], ["salivary-glands", "Salivary glands", 61, "Stensen's duct"],
    ["digestive-wall", "Generalities on the digestive tube", 87, "Gap junctions"], ["trace-elements", "Macro and trace elements", 77, "Hepcidin"]]) {
    await page.goto(address.replace(/[?].*$/, "") + "?lesson=" + id);
    await page.getByRole("heading", { name: title, exact: true }).waitFor();
    await page.waitForFunction(() => document.querySelector(".viewer canvas") && !document.querySelector(".stage .status"));
    await page.getByLabel("Find a structure").focus();
    const found = await page.locator(".found button").count();
    expect(found >= count, title + ": only " + found + " structures");
    await page.locator(".found button").filter({ hasText: new RegExp("^" + structure + "$") }).click();
    await page.locator(".caption h2", { hasText: structure }).waitFor();
    for (let i = 0; i < await page.locator(".row-head").count(); i++) await page.locator(".row-head").nth(i).click();
    // The names in the text light up on the model, and the parts come apart and go back
    const words = page.locator(".row.on .word");
    expect(await words.count() >= 4, title + ": only " + await words.count() + " names can be pointed at");
    await page.mouse.move(900, 20);
    await words.first().scrollIntoViewIfNeeded();
    await words.first().hover();
    await page.waitForFunction(() => document.querySelector(".viewer-tag.on"));
    await page.mouse.move(900, 20);
    await button("Detach").click();
    await page.waitForFunction(() => document.querySelectorAll(".viewer-tag.on").length > 1);
    await button("Put back").click();
    await page.locator(".tabs").getByRole("button", { name: "Practise" }).click();
    // One full round per lesson. The other levels are checked before publishing, without a browser.
    for (const level of ["Advanced"]) {
      await button(level).click();
      await button("Choose Pick from four answers").click();
      const questions = Number((await page.locator(".tally span").first().innerText()).split(" of ")[1]);
      for (let i = 0; i < questions; i++) {
        expect(await page.locator(".choice").count() === 4, title + ": question without four choices");
        while (!(await page.locator(".rate").count())) await page.locator(".choice:enabled").first().click();
        expect(await page.locator(".choice.good").count() === 1, title + ": no single right answer in " + level + " " + (i + 1));
        await button("Solid").click();
      }
      await button("Back to the lesson").click();
    }
    console.log("PASS", title + ":", found, "structures");
  }

  // Histology: the slide shows the same parts. Biochemistry: the blood tests, and a round of guessing
  await page.goto(address.replace(/[?].*$/, "") + "?lesson=digestive-wall");
  await page.waitForFunction(() => document.querySelector(".viewer canvas") && !document.querySelector(".stage .status"));
  await button("Slide").click();
  for (const [zone, label] of [["circular-muscle", "Inner circular muscle"], ["submucosal-artery", "Submucosal arteries"]]) {
    await page.locator(`.slide [data-zone="${zone}"]`).dispatchEvent("click");
    await page.locator(".caption h2", { hasText: label }).waitFor();
    expect(await page.locator(".slide .edge").count() === 1, "The slide does not light " + label);
  }
  await button("Back to 3D").click();
  await page.goto(address.replace(/[?].*$/, "") + "?lesson=trace-elements");
  await page.waitForFunction(() => document.querySelector(".viewer canvas") && !document.querySelector(".stage .status"));
  await button("Blood test").click();
  for (const [name, low, high] of [["Healthy", 0, 0], ["Deficiency, step 1", 1, 0], ["Inflammation", 4, 1], ["Too much iron", 0, 3]]) {
    await button(name).click();
    expect(await page.locator(".test.low").count() === low && await page.locator(".test.high").count() === high, "Blood test: " + name);
  }
  await button("Whose blood is it?").click();
  for (let i = 0; i < 4; i++) {
    await page.locator(".choice").first().click();
    expect(await page.locator(".choice.good").count() === 1, "Blood test without one right answer");
    await button("Next patient").click();
  }
  console.log("PASS slide and blood tests");

  // Gastric physiology: every bet, the predictions, the missions and the questions
  await page.goto(address.replace(/[?].*$/, "") + "?lesson=gastric-physiology");
  await page.getByRole("heading", { name: "Gastric physiology", exact: true }).waitFor();
  await page.waitForFunction(() => document.querySelector(".viewer canvas") && !document.querySelector(".stage .status"));
  await button("Play").click();
  const chapters = await page.locator(".row-head").count();
  let bets = 0;
  for (let i = 0; i < chapters; i++) {
    if (await page.locator(".row-head").nth(i).getAttribute("aria-expanded") !== "true") await page.locator(".row-head").nth(i).click();
    while (await page.locator(".bet .choice").count()) {
      await page.locator(".bet .choice").first().click();
      expect(await page.locator(".bet .choice.good").count() === 1, "A bet without one right answer: " + await page.locator(".bet .ask").innerText());
      await page.locator(".bet .btn").click();
      bets++;
    }
    await page.getByText("What to keep").waitFor();
    await page.locator(".row-head").nth(i).click();
  }
  expect(chapters === 8 && bets === 33, `Expected 8 chapters and 33 bets, played ${chapters} and ${bets}`);
  await button("Try it").click();
  for (const name of ["Solid meal", "Motilin"]) await button(name).click();
  await page.locator(".goals .done", { hasText: "Empty a meal faster" }).waitFor();
  await button("Motilin").click(); await button("CCK").click();
  await page.locator(".goals .done", { hasText: "Stronger waves, slower emptying" }).waitFor();
  await button("CCK").click(); await button("Secretin").click();
  await page.locator(".goals .done", { hasText: "Calm everything" }).waitFor();
  await button("Inside the wall").click(); await button("Smell of food").click();
  await page.locator(".goals .done", { hasText: "empty stomach" }).waitFor();
  await button("Food in the stomach").click(); await page.locator(".chip", { hasText: "D cell" }).click();
  await page.locator(".goals .done", { hasText: "Let acid run away" }).waitFor();
  await button("Pause").click();
  await page.locator(".tabs").getByRole("button", { name: "Practise" }).click();
  for (const level of ["Basics", "Detailed", "Advanced"]) for (const [mode, choices] of [["Predict Does it rise or fall?", 2], ["Choose Pick from four answers", 4]]) {
    await button(level).click(); await button(mode).click();
    const questions = Number((await page.locator(".tally span").first().innerText()).split(" of ")[1]);
    for (let i = 0; i < questions; i++) {
      expect(await page.locator(".choice").count() === choices, "Physiology: wrong number of choices in " + mode + ", " + level + " " + (i + 1));
      while (!(await page.locator(".rate").count())) await page.locator(".choice:enabled").first().click();
      expect(await page.locator(".choice.good").count() === 1, "Physiology: no single right answer in " + mode + ", " + level + " " + (i + 1));
      await button("Solid").click();
    }
    await button("Back to the lesson").click();
  }
  await button("Basics").click(); await button("Name it Type what lights up").click();
  await page.getByLabel("Your answer").fill("antrum"); await page.getByText("Correct.").waitFor(); await button("Leave").click();
  console.log("PASS gastric physiology:", bets, "bets, 5 missions, all rounds");

  // Bucco-oesophageal phase: every bet, the missions and all rounds
  await page.goto(address.replace(/[?].*$/, "") + "?lesson=bucco-oesophageal");
  await page.getByRole("heading", { name: "Bucco-oesophageal phase", exact: true }).waitFor();
  await page.waitForFunction(() => document.querySelector(".viewer canvas") && !document.querySelector(".stage .status"));
  await button("Play").click();
  const parts = await page.locator(".row-head").count();
  let placed = 0;
  for (let i = 0; i < parts; i++) {
    await page.locator(".row-head").nth(i).click();
    while (await page.locator(".bet .choice").count()) {
      await page.locator(".bet .choice").first().click();
      expect(await page.locator(".bet .choice.good").count() === 1, "A bet without one right answer: " + await page.locator(".bet .ask").innerText());
      await page.locator(".bet .btn").click();
      placed++;
    }
    await page.getByText("What to keep").waitFor();
    await page.locator(".row-head").nth(i).click();
  }
  expect(parts === 6 && placed === 25, `Expected 6 chapters and 25 bets, played ${parts} and ${placed}`);
  await button("Try it").click(); await button("True speed").click();
  await page.locator(".goals .done", { hasText: "A clean swallow" }).waitFor();
  for (const [name, mission] of [["Soft palate", "Milk through the nose"], ["Rise of the larynx", "The wrong way"], ["NANC fibres", "The last gate stays shut"]]) {
    await button(name).click(); await page.locator(".goals .done", { hasText: mission }).waitFor();
  }
  await button("Inside a gland").click();
  await button("Parasympathetic").click(); await button("Nausea").click();
  await page.locator(".goals .done", { hasText: "The saltiest saliva" }).waitFor();
  await button("Anticholinergic drug").click();
  await page.locator(".goals .done", { hasText: "A dry mouth" }).waitFor();
  await page.locator(".tabs").getByRole("button", { name: "Practise" }).click();
  for (const level of ["Basics", "Detailed", "Advanced"]) for (const [mode, choices] of [["Predict More or less? Open or shut?", 2], ["Choose Pick from four answers", 4]]) {
    await button(level).click(); await button(mode).click();
    const questions = Number((await page.locator(".tally span").first().innerText()).split(" of ")[1]);
    for (let i = 0; i < questions; i++) {
      expect(await page.locator(".choice").count() === choices, "Throat: wrong number of choices in " + mode + ", " + level + " " + (i + 1));
      while (!(await page.locator(".rate").count())) await page.locator(".choice:enabled").first().click();
      expect(await page.locator(".choice.good").count() === 1, "Throat: no single right answer in " + mode + ", " + level + " " + (i + 1));
      await button("Solid").click();
    }
    await button("Back to the lesson").click();
  }
  console.log("PASS bucco-oesophageal phase:", placed, "bets, 6 missions, all rounds");

  // Bilio-pancreatic secretion: every bet, the missions and all rounds
  await page.goto(address.replace(/[?].*$/, "") + "?lesson=bilio-pancreatic");
  await page.getByRole("heading", { name: "Bilio-pancreatic secretion", exact: true }).waitFor();
  await page.waitForFunction(() => document.querySelector(".viewer canvas") && !document.querySelector(".stage .status"));
  await button("Play").click();
  let bile = 0;
  for (let i = 0; i < 7; i++) {
    await page.locator(".row-head").nth(i).click();
    while (await page.locator(".bet .choice").count()) {
      await page.locator(".bet .choice").first().click();
      expect(await page.locator(".bet .choice.good").count() === 1, "A bet without one right answer: " + await page.locator(".bet .ask").innerText());
      await page.locator(".bet .btn").click();
      bile++;
    }
    await page.getByText("What to keep").waitFor();
    await page.locator(".row-head").nth(i).click();
  }
  expect(await page.locator(".row-head").count() === 7 && bile === 32, `Expected 7 chapters and 32 bets, played ${bile}`);
  const mission = (text) => page.locator(".goals .done", { hasText: text }).waitFor({ timeout: 120000 });
  const picture4 = (text) => page.locator(".nav-links").getByRole("button", { name: text, exact: true }).click();
  await button("Try it").click(); await picture4("Ducts");
  await button("Fats").click(); await mission("Empty the gallbladder");
  await button("VIP").click(); await mission("A meal with a closed gate");
  await button("End of the ileum").click(); await mission("Break the cycle");
  await picture4("Pancreas"); await button("Acid").click(); await mission("Fight the acid");
  await picture4("Fat"); await mission("Digest a whole drop");
  await picture4("Enzymes"); await mission("Wake every enzyme");
  await button("Trypsin wakes too early").click(); await mission("Save the gland");
  await page.locator(".tabs").getByRole("button", { name: "Practise" }).click();
  for (const level of ["Basics", "Detailed", "Advanced"]) for (const [mode, choices] of [["Predict Rises or falls?", 2], ["Choose Pick from four answers", 4]]) {
    await button(level).click(); await button(mode).click();
    const questions = Number((await page.locator(".tally span").first().innerText()).split(" of ")[1]);
    for (let i = 0; i < questions; i++) {
      expect(await page.locator(".choice").count() === choices, "Bile: wrong number of choices in " + mode + ", " + level + " " + (i + 1));
      while (!(await page.locator(".rate").count())) await page.locator(".choice:enabled").first().click();
      expect(await page.locator(".choice.good").count() === 1, "Bile: no single right answer in " + mode + ", " + level + " " + (i + 1));
      await button("Solid").click();
    }
    await button("Back to the lesson").click();
  }
  console.log("PASS bilio-pancreatic secretion:", bile, "bets, 7 missions, all rounds");

  // Intestinal digestion and absorption: every bet, the missions and all rounds
  await page.goto(address.replace(/[?].*$/, "") + "?lesson=intestinal-absorption");
  await page.getByRole("heading", { name: "Intestinal digestion and absorption", exact: true }).waitFor();
  await page.waitForFunction(() => document.querySelector(".viewer canvas") && !document.querySelector(".stage .status"));
  await button("Play").click();
  let gut = 0;
  for (let i = 0; i < 7; i++) {
    await page.locator(".row-head").nth(i).click();
    while (await page.locator(".bet .choice").count()) {
      await page.locator(".bet .choice").first().click();
      expect(await page.locator(".bet .choice.good").count() === 1, "A bet without one right answer: " + await page.locator(".bet .ask").innerText());
      await page.locator(".bet .btn").click();
      gut++;
    }
    await page.getByText("What to keep").waitFor();
    await page.locator(".row-head").nth(i).click();
  }
  expect(await page.locator(".row-head").count() === 7 && gut === 32, `Expected 7 chapters and 32 bets, played ${gut}`);
  const goal = (text) => page.locator(".goals .done", { hasText: text }).waitFor({ timeout: 120000 });
  const picture5 = (text) => page.locator(".nav-links").getByRole("button", { name: text, exact: true }).click();
  await button("Try it").click(); await picture5("Intestine");
  await button("Vitamin B12").click(); await goal("Bring B12 home");
  await button("Fats").click(); await goal("The other road");
  await picture5("Sugars"); await button("Milk sugar").click(); await goal("Digest a glass of milk");
  await page.locator(".chip", { hasText: "Lactase" }).click(); await goal("Milk that stays");
  await picture5("Enterocyte"); await button("Glucose").click(); await page.locator(".chip", { hasText: "Sodium pump" }).click(); await goal("Glucose at a locked door");
  await picture5("Fat"); await goal("Post a parcel of fat");
  await button("Apoprotein B48").click(); await goal("A cell full of fat");
  await page.locator(".tabs").getByRole("button", { name: "Practise" }).click();
  for (const level of ["Basics", "Detailed", "Advanced"]) for (const [mode, choices] of [["Predict Rises or falls?", 2], ["Choose Pick from four answers", 4]]) {
    await button(level).click(); await button(mode).click();
    const questions = Number((await page.locator(".tally span").first().innerText()).split(" of ")[1]);
    for (let i = 0; i < questions; i++) {
      expect(await page.locator(".choice").count() === choices, "Gut: wrong number of choices in " + mode + ", " + level + " " + (i + 1));
      while (!(await page.locator(".rate").count())) await page.locator(".choice:enabled").first().click();
      expect(await page.locator(".choice.good").count() === 1, "Gut: no single right answer in " + mode + ", " + level + " " + (i + 1));
      await button("Solid").click();
    }
    await button("Back to the lesson").click();
  }
  console.log("PASS intestinal absorption:", gut, "bets, 7 missions, all rounds");

  // Intestinal phase: every bet, the missions and all rounds
  await page.goto(address.replace(/[?].*$/, "") + "?lesson=intestinal-phase");
  await page.getByRole("heading", { name: "Intestinal phase - small intestine and colon", exact: true }).waitFor();
  await page.waitForFunction(() => document.querySelector(".viewer canvas") && !document.querySelector(".stage .status"));
  await button("Play").click();
  let phase = 0;
  for (let i = 0; i < 7; i++) {
    await page.locator(".row-head").nth(i).click();
    while (await page.locator(".bet .choice").count()) {
      await page.locator(".bet .choice").first().click();
      expect(await page.locator(".bet .choice.good").count() === 1, "A bet without one right answer: " + await page.locator(".bet .ask").innerText());
      await page.locator(".bet .btn").click();
      phase++;
    }
    await page.getByText("What to keep").waitFor();
    await page.locator(".row-head").nth(i).click();
  }
  expect(await page.locator(".row-head").count() === 7 && phase === 34, `Expected 7 chapters and 34 bets, played ${phase}`);
  const picture6 = (text) => page.locator(".nav-links").getByRole("button", { name: text, exact: true }).click();
  await button("Try it").click(); await picture6("Gut");
  await button("Migrating complex").click(); await goal("Sweep the house");
  await button("Caecum full").click(); await goal("Shut the door");
  await button("Mass movement").click(); await goal("Send a mass movement");
  await picture6("Waves"); await button("Phase I").click(); await goal("Rhythm without contraction");
  await picture6("Crypt"); await button("Villi").click(); await goal("Flood the intestine");
  await picture6("GLP-1"); await button("Food in the intestine").click(); await page.locator(".chip", { hasText: "DPP-IV" }).click(); await goal("Save GLP-1");
  await picture6("Rectum"); await button("The rectum fills").click(); await page.locator(".chip", { hasText: "Not now" }).click(); await goal("Not now");
  expect(await page.locator(".face.on .viewer canvas").count() === 1, "The rectum is not in 3D");
  await button("Detach").click(); await page.waitForFunction(() => document.querySelectorAll(".face.on .viewer-tag.on").length === 12); await button("Put back").click();
  await page.locator(".tabs").getByRole("button", { name: "Practise" }).click();
  for (const level of ["Basics", "Detailed", "Advanced"]) for (const [mode, choices] of [["Predict Up or down?", 2], ["Choose Pick from four answers", 4]]) {
    await button(level).click(); await button(mode).click();
    const questions = Number((await page.locator(".tally span").first().innerText()).split(" of ")[1]);
    for (let i = 0; i < questions; i++) {
      expect(await page.locator(".choice").count() === choices, "Phase: wrong number of choices in " + mode + ", " + level + " " + (i + 1));
      while (!(await page.locator(".rate").count())) await page.locator(".choice:enabled").first().click();
      expect(await page.locator(".choice.good").count() === 1, "Phase: no single right answer in " + mode + ", " + level + " " + (i + 1));
      await button("Solid").click();
    }
    await button("Back to the lesson").click();
  }
  console.log("PASS intestinal phase:", phase, "bets, 7 missions, all rounds");

  // General principles: every bet, the missions and all rounds
  await page.goto(address.replace(/[?].*$/, "") + "?lesson=digestive-principles");
  await page.getByRole("heading", { name: "General principles of digestive physiology", exact: true }).waitFor();
  await page.waitForFunction(() => document.querySelector(".viewer canvas") && !document.querySelector(".stage .status"));
  await button("Play").click();
  let body = 0;
  for (let i = 0; i < 7; i++) {
    await page.locator(".row-head").nth(i).click();
    while (await page.locator(".bet .choice").count()) {
      await page.locator(".bet .choice").first().click();
      expect(await page.locator(".bet .choice.good").count() === 1, "A bet without one right answer: " + await page.locator(".bet .ask").innerText());
      await page.locator(".bet .btn").click();
      body++;
    }
    await page.getByText("What to keep").waitFor();
    await page.locator(".row-head").nth(i).click();
  }
  expect(await page.locator(".row-head").count() === 7 && body === 34, `Expected 7 chapters and 34 bets, played ${body}`);
  const picture7 = (text) => page.locator(".nav-links").getByRole("button", { name: text, exact: true }).click();
  await button("Try it").click(); await picture7("Body");
  await button("Follow a meal").click(); await goal("Follow one meal");
  await button("Vagovagal reflex").click(); await goal("Make room for the meal");
  await picture7("Wall"); await button("Cut the extrinsic nerves").click(); await button("Food").click(); await goal("The wall alone");
  await button("Cut the extrinsic nerves").click();
  await picture7("Rhythm"); await button("Parasympathetic").click(); await goal("Cross the line");
  await picture7("Messengers"); await button("Somatostatin").click(); await goal("One molecule, three roads");
  await picture7("Defence"); await page.locator(".chip", { hasText: "Mucus" }).click(); await page.locator(".chip", { hasText: "Tight junctions" }).click(); await goal("Open the wall");
  await page.locator(".goals button", { hasText: "Call the antibodies" }).click(); await settle(9000); await page.locator(".chip", { hasText: "M cell" }).click(); await goal("Call the antibodies");
  await page.locator(".tabs").getByRole("button", { name: "Practise" }).click();
  for (const level of ["Basics", "Detailed", "Advanced"]) for (const [mode, choices] of [["Predict Up or down?", 2], ["Choose Pick from four answers", 4]]) {
    await button(level).click(); await button(mode).click();
    const questions = Number((await page.locator(".tally span").first().innerText()).split(" of ")[1]);
    for (let i = 0; i < questions; i++) {
      expect(await page.locator(".choice").count() === choices, "Principles: wrong number of choices in " + mode + ", " + level + " " + (i + 1));
      while (!(await page.locator(".rate").count())) await page.locator(".choice:enabled").first().click();
      expect(await page.locator(".choice.good").count() === 1, "Principles: no single right answer in " + mode + ", " + level + " " + (i + 1));
      await button("Solid").click();
    }
    await button("Back to the lesson").click();
  }
  console.log("PASS general principles:", body, "bets, 7 missions, all rounds");

  // The living lessons: the names of the first chapter light up, in 3D or in a flat picture, and the parts come apart
  for (const id of ["digestive-principles", "gastric-physiology", "bucco-oesophageal", "bilio-pancreatic", "intestinal-absorption", "intestinal-phase"]) {
    await page.goto(address.replace(/[?].*$/, "") + "?lesson=" + id);
    await page.waitForFunction(() => document.querySelector(".viewer canvas") && !document.querySelector(".stage .status"));
    let names = 0;
    for (const chapter of [0, 1]) {
      await page.locator(".row-head").nth(chapter).click();
      while (!(await page.locator(".bet .keep").count())) {
        await page.locator(".bet .choice:enabled").first().click();
        await page.locator(".bet .btn.small").click();
      }
      const words = page.locator(".bet .word");
      for (let i = 0; i < await words.count(); i++) {
        await page.mouse.move(900, 20);
        await words.nth(i).scrollIntoViewIfNeeded();
        await words.nth(i).hover();
        await page.waitForFunction(() => document.querySelector(".face.on .viewer-tag.on"));
        names++;
      }
      await page.mouse.move(900, 20);
      await page.locator(".row-head").nth(chapter).click();
    }
    expect(names >= 3, id + ": only " + names + " names can be pointed at");
    await button("Detach").click();
    await page.waitForFunction(() => document.querySelectorAll(".viewer-tag.on").length > 5);
    await button("Put back").click();
    await page.waitForFunction(() => document.querySelectorAll(".viewer-tag.on").length === 0);
    console.log("PASS names in", id + ":", names);
    // Find it, played with the mouse: click over the picture until the part is touched. Advanced must open too.
    for (const level of ["Basics", "Advanced"]) {
      await page.locator(".tabs").getByRole("button", { name: "Practise" }).click();
      await button(level).click();
      await button("Find it Click it in the picture").click();
      await page.waitForTimeout(900);
      const area = await page.evaluate(() => { const s = document.querySelector(".stage").getBoundingClientRect(); return { left: document.querySelector(".panel").getBoundingClientRect().right + 20, right: s.right - 10, bottom: s.bottom - 90 }; });
      let touched = 0, found = false;
      search: for (const step of [56, 28]) for (let y = 100; y < area.bottom; y += step) for (let x = area.left + step / 2; x < area.right; x += step) {
        await page.mouse.click(x, y);
        const said = await page.locator(".say").innerText();
        if (/^Correct/.test(said)) { found = true; break search; }
        if (/That is/.test(said)) touched++;
      }
      expect(found, id + ", " + level + ": the part cannot be clicked in Find it (" + touched + " other parts answered)");
      await button("Leave").click();
    }
    console.log("PASS find it by mouse in", id);
  }

  // Third year prototypes: every bet, the missions, three unknown patients and the questions
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [id, title, bets, desk, game] of [["lung-exam", "Respiratory physical signs", 13, "Examine", "Unknown"], ["heart-exam", "Listening to the heart", 9, "Listen", "Unknown"], ["chest-xray", "Reading a chest X-ray", 10, "Take one", "Good film?"], ["silhouette-sign", "The silhouette sign", 8, "Fill a lobe", "Where is it?"]]) {
    await page.goto(address.replace(/[?].*$/, "") + "?lesson=" + id);
    await page.getByRole("heading", { name: title, exact: true }).waitFor();
    await page.waitForFunction(() => document.querySelector(".chest canvas") && !document.querySelector(".stage .status"));
    const tab = (name) => page.locator(".tabs").getByRole("button", { name, exact: true }).click();
    const chip = (name) => page.locator(".chip").getByText(name, { exact: true }).click();
    const spot = async (name) => { await page.waitForFunction((label) => { const dot = [...document.querySelectorAll(".place-dot")].find((one) => one.getAttribute("aria-label") === label); return dot && !dot.classList.contains("away"); }, name); await page.getByRole("button", { name, exact: true }).dispatchEvent("click"); };
    if (id === "lung-exam") {
      await button("Start the lesson").click(); let pages = 0;
      while (!(await page.locator(".side").count())) {
        const views = await page.locator(".views .chip").count(); expect(views > 1, "A page of the lesson with nothing to compare");
        for (let k = 0; k < views; k++) await page.locator(".views .chip").nth(k).click();
        await page.locator(".learn .btn").click(); pages++;
      }
      expect(pages === 28, "Expected 28 pages, read " + pages);
      for (let k = 0; k < 15; k++) await page.locator(".side button").nth(k).click();
      await page.getByText("28 of 28 pages read.").waitFor(); await button("Now test yourself").click(); console.log("PASS the taught lesson:", pages, "pages and the table");
    }
    let placed = 0; const chapters = await page.locator(".row-head").count();
    for (let i = 0; i < chapters; i++) {
      await page.locator(".row-head").nth(i).click();
      while (await page.locator(".bet .choice").count()) { await page.locator(".bet .choice").first().click(); expect(await page.locator(".bet .choice.good").count() === 1, title + ": a bet without one right answer"); await page.locator(".why .btn").click(); placed++; }
      await page.getByText("What to keep").waitFor(); await page.locator(".row-head").nth(i).click();
    }
    expect(placed === bets, `${title}: expected ${bets} bets, played ${placed}`);
    await tab(desk);
    if (id === "lung-exam") {
      await chip("Tap"); await spot("Under the right clavicle"); await spot("Under the left clavicle"); await spot("In front of the heart"); await spot("Right front, below the 5th space");
      await chip("Pleural effusion"); await spot("Under the left clavicle"); await button("Back").click(); await spot("Left base"); await chip("Pneumothorax"); await chip("Listen"); await spot("Right back, in the middle");
    }
    if (id === "heart-exam") { await chip("Mitral stenosis"); await chip("Lying on the left side"); for (const name of ["Aortic area", "Pulmonary area", "Erb's point", "Tricuspid area", "Mitral area"]) await spot(name); await chip("Aortic regurgitation"); await chip("Sitting, leaning forward"); await spot("Erb's point"); }
    if (id === "chest-xray") {
      await chip("Lateral"); await chip("Too many"); await chip("Lying in bed"); await chip("Frontal"); await chip("Right"); const box = await page.locator(".chest").boundingBox();
      for (let k = 0; k < 40 && await page.locator(".goals .done").count() < 4; k++) { await page.mouse.move(box.x + box.width * (.53 + (k % 8) * .012), box.y + box.height * (.38 + Math.floor(k / 8) * .025)); await page.waitForTimeout(150); }
    }
    if (id === "silhouette-sign") { await chip("Middle lobe"); await chip("Right lower lobe"); await chip("Left apicoposterior segment"); await chip("From the side"); }
    await page.waitForFunction(() => document.querySelectorAll(".goals .done").length === 4, null, { timeout: 20000 });
    await tab(game);
    for (let k = 0; k < 3; k++) { await page.locator(".bet .choice").nth(k).click(); expect(await page.locator(".bet .choice.good").count() === 1, title + ": the unknown patient has no answer"); await page.locator(".why .btn").click(); }
    await tab("Questions"); await button("Start").click();
    for (let k = 0; k < 8; k++) { expect(await page.locator(".choice").count() === 4, title + ": wrong number of choices"); while (!(await page.locator(".rate").count())) await page.locator(".choice:enabled").first().click(); expect(await page.locator(".choice.good").count() === 1, title + ": no single right answer"); await button("Solid").click(); }
    await button("Back to the lesson").click();
    console.log("PASS " + title.toLowerCase() + ":", placed, "bets, 4 missions, 8 questions");
  }

  // From the liver in 3D to the liver on the CT
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(address.replace(/[?].*$/, "") + "?lesson=liver");
  await page.waitForFunction(() => document.querySelector(".viewer canvas") && !document.querySelector(".stage .status"));
  await page.getByLabel("Find a structure").fill("Gallbladder");
  await page.getByLabel("Find a structure").press("Enter");
  await button("See it on the CT").click();
  await page.getByTestId("scan-caption").getByText("Gallbladder").waitFor();
  console.log("PASS from 3D to CT");

  // CT
  await button("CT").click();
  const organs = page.locator('[data-testid^="ct-item-"]');
  await organs.first().waitFor();
  expect(await organs.count() >= 10, "Too few organs on the CT");
  const canvas = page.locator('[data-testid="ct-screen"] canvas.ct-canvas');
  const size = await canvas.evaluate((element) => [element.width, element.height]);
  expect(size[0] > 300 && size[1] > 200, "The CT canvas is too small: " + size);
  await page.getByTestId("ct-item-5").click();
  await page.getByTestId("scan-caption").getByText("Liver").waitFor();
  await settle(3000);
  await page.screenshot({ path: "live-ct.png" });
  const picture = async () => (await canvas.screenshot()).toString("base64");
  const soft = await picture();
  await page.getByLabel("Window").selectOption("bone"); await settle(500);
  expect(await picture() !== soft, "The bone window did not change the picture");
  const slice = page.locator('[data-testid="ct-screen"] .slice span');
  const before = await slice.innerText();
  await canvas.hover(); await page.mouse.wheel(0, 300); await settle(500);
  expect(await slice.innerText() !== before, "Scrolling did not change the slice");
  for (const plane of ["Coronal", "Sagittal", "Axial"]) await button(plane).click();
  await button("Quiz me on this scan").click();
  await page.getByTestId("scan-quiz").waitFor();
  await button("Show me").click(); await button("Next").click();
  await page.getByText("2 of ", { exact: false }).first().waitFor();
  await button("End quiz").click();
  console.log("PASS CT:", await organs.count(), "organs");

  // X-ray
  await button("X-ray").click();
  await page.waitForFunction(() => document.querySelector(".film.on"));
  await page.getByTestId("xray-select-right-lung").click();
  await page.getByLabel("Note for point 1").fill("Test note");
  const lung = await page.getByTestId("xray-point").boundingBox();
  await page.mouse.click(lung.x + lung.width / 2, lung.y + lung.height / 2);
  await page.getByTestId("xray-point-card").nth(1).getByText("Right lung").waitFor();
  await button("Clear all points").click();
  expect(await page.getByTestId("xray-point").count() === 0, "The points were not cleared");
  await page.getByTestId("xray-lateral").click();
  expect(await page.getByTestId("xray-mask").count() === 0, "The side view shows the front view colours");
  await page.waitForFunction(() => document.querySelector(".film.on"));
  await settle();
  await page.screenshot({ path: "live-side.png" });
  await page.getByTestId("xray-pa").click();
  console.log("PASS X-ray");

  // MRI
  await button("MRI").click();
  const regions = page.locator('[data-testid^="mri-item-"]');
  await regions.first().waitFor();
  expect(await regions.count() >= 80, "Too few brain regions: " + await regions.count());
  await regions.nth(10).click();
  await page.locator('[data-testid="mri-screen"] [data-testid="scan-caption"]').waitFor();
  console.log("PASS MRI:", await regions.count(), "regions");

  // Back to the CT without loading it again
  await button("CT").click();
  await page.getByTestId("ct-item-5").waitFor();
  await page.screenshot({ path: "live-test.png" });
  const real = problems.filter((item) => !(address.includes("127.0.0.1") && item.includes("wikimedia")));
  expect(!real.length, "Problems on the page:\n" + real.join("\n"));

  // A device without 3D graphics must still show the lesson, never a blank page
  const plain = await chromium.launch({ args: ["--no-sandbox", "--disable-gpu", "--disable-software-rasterizer", "--disable-3d-apis"] });
  const simple = await plain.newPage();
  await simple.goto(address);
  await simple.getByText("This browser cannot show 3D graphics").waitFor();
  await simple.getByRole("button", { name: "Vascularisation" }).click();
  await simple.goto(address.replace(/[?].*$/, "") + "?lesson=gastric-physiology");
  await simple.getByText("This browser cannot show 3D graphics").waitFor();
  await simple.getByRole("button", { name: "Making acid" }).click();
  await simple.locator(".wall").getByText("Parietal cell").first().waitFor();
  await plain.close();
  console.log("PASS without 3D graphics");
  console.log("PASS everything");
} catch (error) {
  await page.screenshot({ path: "live-test.png" });
  console.error(error, problems);
  process.exitCode = 1;
} finally {
  await browser.close();
}
