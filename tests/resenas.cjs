// Ejecutar con los emuladores de Firebase de demo-noed-3d. Nunca se escribe en el catálogo público.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

let origen;
async function servirCatalogo(t) {
  const http = require("node:http");
  const fs = require("node:fs");
  const servidor = http.createServer((req, res) => {
    const archivo = new URL(req.url, "http://127.0.0.1").pathname.slice(1) || "index.html";
    if (!/^(index\.html|firebase-config\.js|catalogo\.js|estilos\.css|productos\.js|resenas\.js|assets\/[a-z]+\/[\w-]+\.(webp|woff2)|assets\/[\w-]+\.webp)$/.test(archivo)) {
      res.writeHead(404).end();
      return;
    }
    const tipo = {html:"text/html", js:"text/javascript", css:"text/css", webp:"image/webp", woff2:"font/woff2"};
    res.setHeader("Content-Type", tipo[archivo.split(".").at(-1)]);
    if (archivo === "firebase-config.js") {
      res.end('const firebaseConfig = {projectId:"demo-noed-3d",authDomain:"demo-noed-3d.firebaseapp.com",apiKey:"demo-key",appId:"1:123:web:test"};');
    } else fs.createReadStream(archivo).pipe(res);
  });
  await new Promise(resolve => servidor.listen(0, "127.0.0.1", resolve));
  t.after(() => servidor.close());
  origen = "http://127.0.0.1:" + servidor.address().port + "/";
}

async function visitar(browser, width) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  page.setDefaultTimeout(12000);
  await page.goto(origen);
  await page.click('button[data-opiniones="patita"]');
  await page.waitForSelector("#entrar");
  assert.ok(await page.isHidden("#mi-resena"));
  return page;
}

async function entrar(page, nombre) {
  const [popup] = await Promise.all([page.context().waitForEvent("page"), page.click("#entrar")]);
  await popup.waitForURL("http://127.0.0.1:9099/**");
  await popup.getByText("Add new account").click();
  await popup.fill("#email-input", "prueba" + Date.now() + "@example.com");
  await popup.fill("#display-name-input", nombre);
  await popup.click("#sign-in");
  await page.waitForSelector("#mi-resena");
  assert.equal(await page.innerText("#mi-nombre"), nombre);
}

async function eliminar(page) {
  page.once("dialog", alerta => alerta.accept());
  await page.click("#borrar");
  await page.getByText("Reseña eliminada.", {exact:true}).waitFor();
  await page.waitForSelector("#borrar", {state:"hidden"});
}

test("Reseñas compartidas con acceso de Google, fotos y permisos por autor", async t => {
  await servirCatalogo(t);
  const browser = await chromium.launch({channel:"chrome"});
  t.after(() => browser.close());
  const autora = await visitar(browser, 1440);
  await entrar(autora, "Sofía de Prueba");
  await autora.check('[name=puntaje][value="4"]');
  await autora.fill("#comentario", "¡Hermosa patita! <3");
  await autora.setInputFiles("#fotos-resena", ["assets/fotos/patita.webp", "assets/fotos/corazon.webp"]);
  await autora.waitForSelector("#mis-fotos button:nth-child(2)");
  await autora.click("#publicar");
  await autora.waitForSelector("#borrar");
  await autora.waitForSelector("#comentarios .foto-resena");
  assert.match(await autora.innerText("#promedio"), /4,0 \(1\)/);

  const visitante = await visitar(browser, 390);
  await visitante.getByText("¡Hermosa patita! <3", {exact:true}).waitFor();
  assert.equal(await visitante.locator("#comentarios .foto-resena").count(), 2);
  await visitante.locator("#comentarios .foto-resena").first().click();
  await visitante.locator("#ampliar-foto img").evaluate(img => img.decode());
  await visitante.keyboard.press("Escape");

  // Verificar las reglas contra el emulador, independientemente de los controles de la página.
  const validarPermisos = async () => visitante.evaluate(async () => {
    const sdk = "https://www.gstatic.com/firebasejs/13.5.1/";
    const {getApp} = await import(sdk + "firebase-app.js");
    const app = getApp();
    if (app.options.projectId !== "demo-noed-3d") throw new Error("Se requiere un proyecto de prueba.");
    const f = await import(sdk + "firebase-firestore-lite.js");
    const coleccion = f.collection(f.getFirestore(app), "productos", "patita", "opiniones");
    const original = (await f.getDocs(coleccion)).docs[0];
    const {getAuth} = await import(sdk + "firebase-auth.js");
    const cuenta = getAuth(app).currentUser;
    const propia = f.doc(coleccion, cuenta?.uid || "sin-cuenta");
    const opinion = {nombre: cuenta?.displayName || "Invitado", comentario:"Prueba", fotos:[], fecha:f.serverTimestamp()};
    const revisar = operacion => operacion.then(() => "permitido", error => error.code);
    return [
      await revisar(f.deleteDoc(original.ref)),
      await revisar(f.setDoc(original.ref, {...opinion, estrellas:3})),
      await revisar(f.setDoc(propia, {...opinion, estrellas: cuenta ? 6 : 5})),
      await revisar(f.setDoc(propia, {...opinion, estrellas:2, comentario:"   "})),
      await revisar(f.setDoc(propia, {...opinion, estrellas:1, fotos:[f.Bytes.fromUint8Array(new Uint8Array(220001))]}))
    ];
  });
  assert.deepEqual(await validarPermisos(), Array(5).fill("permission-denied"));
  await entrar(visitante, "José de Prueba");
  assert.deepEqual(await validarPermisos(), Array(5).fill("permission-denied"));
  await visitante.check('[name=puntaje][value="5"]');
  await visitante.fill("#comentario", "Quedó muy bien.");
  await visitante.click("#publicar");
  await visitante.locator("#promedio").filter({hasText:"4,5 (2)"}).waitFor();
  assert.equal(await visitante.locator("#promedio .media").count(), 1);
  await eliminar(visitante);
  await visitante.click("#salir");
  await visitante.waitForSelector("#entrar");

  await autora.check('[name=puntaje][value="1"]');
  await autora.fill("#comentario", "Actualizada");
  await autora.locator("#mis-fotos button").first().click();
  await autora.click("#publicar");
  await autora.locator("#comentarios").getByText("Actualizada").waitFor();
  assert.equal(await autora.locator("#comentarios .foto-resena").count(), 1);
  await eliminar(autora);
  await autora.waitForSelector("#sin-resenas");
  await autora.keyboard.press("Escape");
  await autora.locator('[data-opiniones="patita"]').filter({hasText:"Sin reseñas"}).waitFor();
});
