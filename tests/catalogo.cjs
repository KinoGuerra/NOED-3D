const assert = require("node:assert/strict");
const { test } = require("node:test");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const { chromium } = require("playwright");

const inicio = pathToFileURL(path.resolve(__dirname, "../index.html")).href;

for (const [width, height] of [[1440, 900], [390, 844]]) {
  test("Catálogo y consultas a " + width + " px", async t => {
    const browser = await chromium.launch({ channel: "chrome" });
    t.after(() => browser.close());
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
    const page = await context.newPage();
    const errores = [];
    page.setDefaultTimeout(5000);
    page.on("pageerror", error => errores.push(error.message));
    // Ninguna consulta de prueba sale del navegador.
    await context.route(/^https?:/, route => route.fulfill({ body: "Prueba local" }));
    await page.goto(inicio);
    const numero = await page.evaluate(() => numeroWhatsApp);
    function mensaje(url) {
      const link = new URL(url);
      assert.match(numero, /^[1-9]\d{7,14}$/);
      assert.equal(link.origin + link.pathname, "https://wa.me/" + numero);
      return link.searchParams.get("text");
    }
    const nombres = () => page.locator(".nombre").allTextContents();
    const iniciales = await nombres();
    assert.equal(iniciales.length, 15);
    assert.equal(new Set(iniciales).size, iniciales.length);
    assert.equal(await page.locator(".producto .valoracion").count(), iniciales.length);
    assert.equal(await page.locator(".producto .valoracion svg").count(), iniciales.length * 5);
    const instagram = page.locator("a.instagram");
    assert.equal(await instagram.count(), 2);
    for (const link of await instagram.all()) {
      assert.equal(await link.getAttribute("href"), "https://www.instagram.com/noed.3d");
      assert.equal(await link.locator("svg").evaluate(svg => getComputedStyle(svg).stroke), "rgb(0, 0, 0)");
      await link.hover();
      assert.ok(await link.locator("svg").evaluate(svg =>
        getComputedStyle(svg).stroke.includes("#color-instagram") && svg.getBoundingClientRect().width > 24));
    }
    await page.mouse.move(0, 0);
    await page.evaluate(() => scrollTo(0, 0));
    const contacto = page.locator(".cabecera .contacto");
    const icono = contacto.locator("svg");
    const anchoIcono = () => icono.evaluate(svg => svg.getBoundingClientRect().width);
    const anchoNormal = await anchoIcono();
    assert.equal(mensaje(await contacto.getAttribute("href")), await contacto.getAttribute("data-whatsapp"));
    await contacto.hover();
    assert.equal(await icono.evaluate(svg => getComputedStyle(svg).stroke), "rgb(37, 211, 102)");
    assert.ok(Math.abs(await anchoIcono() / anchoNormal - 1.28) < .01);
    await page.mouse.move(0, 0);
    assert.equal(await anchoIcono(), anchoNormal);
    assert.equal(await icono.evaluate(svg => getComputedStyle(svg).stroke), "rgb(255, 255, 255)");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    await page.evaluate(() => Promise.all(Array.from(document.images, i => { i.loading = "eager"; return i.decode(); })));
    for (const logo of await page.locator(".marca img").all()) {
      assert.equal(await logo.getAttribute("src"), "assets/noed-3d-blanco.webp");
    }
    assert.equal(await page.getAttribute('link[rel="icon"]', "href"), "assets/noed-3d-blanco.webp");
    const fondos = await page.locator(".marca, .portada, #como-pedir").evaluateAll(nodos => nodos.map(n => getComputedStyle(n).backgroundColor));
    assert.deepEqual(fondos, ["rgb(255, 255, 255)", "rgb(188, 230, 252)", "rgb(188, 230, 252)", "rgb(255, 255, 255)"]);
    assert.equal(await page.getAttribute(".escena img", "src"), "assets/fotos/portada-celeste.webp");
    const enlaces = await page.locator("a.rapida").evaluateAll(items => items.map(a =>
      [a.href, a.closest(".producto").querySelector(".nombre").textContent]));
    assert.equal(enlaces.length, iniciales.length - 3);
    assert.deepEqual(await page.locator("button.rapida").allTextContents(), Array(3).fill("Personalizar"));
    enlaces.forEach(([url, nombre]) => assert.ok(mensaje(url).includes(nombre)));

    for (const punto of await page.locator(".punto").all()) {
      await punto.click();
      assert.equal(await page.locator("#nombre").textContent(), await punto.textContent());
      await page.keyboard.press("Escape");
    }
    for (const [rubro, total] of Object.entries({Costura: 2, Soportes: 3, Personalizados: 3, Llaveros: 3, Hogar: 2, Articulados: 2, Todos: 15})) {
      await page.getByRole("button", { name: rubro, exact: true }).click();
      const seleccionado = page.locator('#filtros [aria-pressed="true"]');
      assert.equal(await seleccionado.getAttribute("value"), rubro);
      assert.deepEqual(await seleccionado.evaluate(b => [getComputedStyle(b).backgroundColor, getComputedStyle(b).color]),
        ["rgb(101, 209, 255)", "rgb(17, 17, 17)"]);
      assert.equal((await nombres()).length, total);
      assert.equal(await page.isVisible("#descuento"), rubro === "Personalizados");
      if (rubro === "Personalizados") {
        assert.equal(await page.textContent("#descuento h3"), "Descuento por cantidad");
        assert.match(mensaje(await page.getAttribute("#descuento a", "href")), /descuento por cantidad/);
      }
    }
    const az = [...iniciales].sort((a, b) => a.localeCompare(b, "es"));
    for (const [orden, resultado] of [["az", az], ["za", [...az].reverse()], ["original", iniciales]]) {
      await page.selectOption("#orden", orden);
      assert.deepEqual(await nombres(), resultado);
    }
    for (const [busqueda, total] of [["soporte pc", 2], ["enebradores", 1], ["TElÉfono", 1], ["vasos chop", 2], ["bula vinaka", 1], ["balderramas", 1], ["ninguno", 0]]) {
      await page.fill("#buscar", busqueda);
      assert.equal((await nombres()).length, total);
    }
    await page.click("#limpiar");
    for (const id of ["vaso-1l", "llavero", "celular"]) {
      await page.click('.ver[data-ficha="' + id + '"]');
      assert.equal(await page.isVisible("#descuento-ficha"), id !== "celular");
      await page.keyboard.press("Escape");
    }
    const favorito = page.locator('#productos [data-favorito="celular"]');
    await favorito.click();
    assert.equal(await favorito.locator("svg").evaluate(s => getComputedStyle(s).fill), "rgb(101, 209, 255)");
    await page.click('button.rapida[data-ficha="vaso-500"]');
    assert.ok(await page.isVisible("#descuento-ficha"));
    assert.equal(await page.innerText("#nombre"), "Vaso Chop de 500 ml");
    assert.match(await page.getAttribute("#foto img", "alt"), /Bula Vinaka/);
    await page.check('#colores [value="Lila"]');
    await page.fill("#texto", "Mía & Lu + Sol");
    await page.click("#ficha .favorito");
    const [navegacion, destino] = await Promise.all([
      context.waitForEvent("request", { predicate: r => r.isNavigationRequest(), timeout: 5000 }),
      context.waitForEvent("page", { timeout: 5000 }),
      page.click("#consultar")
    ]);
    await destino.close();
    assert.match(mensaje(navegacion.url()), /Vaso Chop de 500 ml.*lila.*Mía & Lu \+ Sol/);
    await page.click("#ficha .cerrar");
    await page.click("#ver-favoritos");
    const conjunto = mensaje(await page.getAttribute("#consultar-favoritos", "href"));
    assert.match(conjunto, /Soporte para celular/);
    assert.match(conjunto, /500 ml.*Mía & Lu/);
    await page.reload();
    await page.click("#ver-favoritos");
    assert.equal(await page.locator(".miniatura").count(), 2);
    assert.ok(!mensaje(await page.getAttribute("#consultar-favoritos", "href")).includes("Mía"));
    await page.click(".quitar");
    await page.click(".quitar");
    assert.ok(await page.isVisible("#sin-favoritos"));
    await page.goto(inicio + "?categoria=Personalizados#catalogo");
    assert.equal((await nombres()).length, 3);
    assert.ok(await page.isVisible("#descuento"));
    await page.click('button.rapida[data-ficha="vaso-1l"]');
    assert.equal(await page.innerText("#nombre"), "Vaso Chop de 1 L");
    assert.match(await page.getAttribute("#foto img", "alt"), /Balderramas/);
    await page.fill("#texto", "22");
    await page.setInputFiles("#archivo-logo", "assets/noed-3d-blanco.webp");
    await page.waitForSelector("#mini-logo");
    assert.match(mensaje(await page.getAttribute("#consultar", "href")), /Vaso Chop de 1 L.*verde.*22.*escudo/);
    await page.click("#ficha .cerrar");
    await page.click('button.rapida[data-ficha="vaso-500"]');
    assert.ok(await page.isHidden("#mini-logo"));
    assert.doesNotMatch(mensaje(await page.getAttribute("#consultar", "href")), /22|escudo/);
    await page.click("#ficha .cerrar");
    await page.click('.opcion-logo');
    assert.ok(await page.isChecked('[value="logos"]'));
    assert.ok(await page.isHidden("#mini-logo"));
    assert.equal(await page.getAttribute("#foto img", "src"), await page.getAttribute(".opcion-logo img", "src"));
    await page.click("#ficha .cerrar");
    await page.click('.ver[data-ficha="llavero"]');
    assert.ok(await page.isChecked('[value="nombres"]'));
    await page.click("#ficha .cerrar");
    await page.click('button.rapida[data-ficha="llavero"]');
    assert.ok(await page.isChecked('[value="nombres"]'));
    const fotoNombre = await page.getAttribute('.ver[data-ficha="llavero"] img', "src");
    assert.equal(await page.getAttribute("#foto img", "src"), fotoNombre);
    assert.match(await page.getAttribute("#foto img", "alt"), /Nombre/);
    await page.fill("#nombre-llavero", "  ");
    await page.click("#consultar");
    assert.match(await page.innerText("#error-llavero"), /nombre/);
    await page.fill("#nombre-llavero", "José & Lu");
    await page.click("#consultar");
    assert.match(await page.innerText("#error-llavero"), /color/);
    for (const tono of ["Celeste", "Rosa", "Blanco", "Menta"]) await page.check('#colores [value="' + tono + '"]');
    assert.ok(await page.isDisabled('#colores [value="Rojo"]'));
    await page.uncheck('#colores [value="Menta"]');
    await page.check('#colores [value="Rojo"]');
    const consultaFicha = async () => mensaje(await page.getAttribute("#consultar", "href"));
    const pedido = await consultaFicha();
    assert.match(pedido, /Llavero personalizado.*José & Lu.*Blanco, Celeste, Rosa, Rojo/);
    await page.click("#ficha .favorito");
    await page.check('[value="logos"]');
    assert.match(await page.innerText("#descripcion"), /4 colores/);
    assert.match(await page.getAttribute("#foto img", "src"), /llavero-logo\.webp/);
    assert.match(await page.getAttribute("#foto img", "alt"), /Tu logo/);
    await page.locator("#foto img").evaluate(img => img.decode());
    assert.ok(await page.isHidden("#grupo-colores"));
    assert.ok(await page.isHidden("#nombre-llavero"));
    await page.click("#consultar");
    assert.match(await page.innerText("#error-llavero"), /imagen/);
    await page.setInputFiles("#archivo-logo", {name: "roto.png", mimeType: "image/png", buffer: Buffer.from("invalido")});
    await page.getByText(/No pudimos abrir/).waitFor();
    await page.evaluate(() => {
      navigator.canShare = ({files}) => files.length === 1;
      navigator.share = async ({files, text}) => { window.compartido = [files[0].name, text]; };
    });
    await page.setInputFiles("#archivo-logo", "assets/noed-3d-blanco.webp");
    await page.locator("#mini-logo").waitFor();
    const logo = await consultaFicha();
    assert.match(logo, /Llavero personalizado.*logo.*4 colores/);
    assert.doesNotMatch(logo, /José|Celeste|blob:|data:|webp/);
    await page.click("#compartir-logo");
    assert.deepEqual(await page.evaluate(() => window.compartido), ["noed-3d-blanco.webp", logo]);
    await page.setInputFiles("#archivo-logo", "assets/fotos/llavero-logo.webp");
    await page.getByText("llavero-logo.webp", {exact:true}).waitFor();
    await page.check('[value="nombres"]');
    assert.equal(await page.getAttribute("#foto img", "src"), fotoNombre);
    assert.equal(await consultaFicha(), pedido);
    await page.check('[value="logos"]');
    await page.click("#quitar-logo");
    assert.ok(await page.isHidden("#mini-logo"));
    assert.equal(await page.getAttribute("#consultar", "href"), "#");
    await page.check('[value="nombres"]');
    await page.click("#ficha .cerrar");
    await page.click('button.rapida[data-ficha="vaso-1l"]');
    assert.equal(await page.inputValue("#texto"), "22");
    assert.ok(await page.isVisible("#mini-logo"));
    await page.click("#quitar-logo");
    assert.doesNotMatch(mensaje(await page.getAttribute("#consultar", "href")), /escudo/);
    await page.click("#ficha .cerrar");
    await page.click("#ver-favoritos");
    assert.equal(mensaje(await page.getAttribute("#consultar-favoritos", "href")), pedido);
    await page.goto(inicio + "?categoria=Llaveros#catalogo");
    assert.deepEqual(await nombres(), ["Llavero de patita", "Llavero de mate", "Llavero de corazón"]);
    await page.click('.ver[data-ficha="mate"]');
    assert.ok(await page.isHidden("#tipo-llavero"));
    assert.ok(await page.isHidden("#descuento-ficha"));
    assert.match(await consultaFicha(), /Llavero de mate.*menta/);
    assert.deepEqual(errores, []);
  });
}
