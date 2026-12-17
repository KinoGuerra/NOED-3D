const $ = (selector) => document.querySelector(selector);
const ficha = $("#ficha");
const lista = $("#favoritos");
const buscar = $("#buscar");
const paleta = {
  Lila: "#bda1e4", Menta: "#88cbb1", Rosa: "#f3879a", Azul: "#3158bc",
  Negro: "#333237", Naranja: "#ff741c", Blanco: "#fcf9ef", Violeta: "#9036ca",
  Celeste: "#65d1ff", Rojo: "#ed342e"
};
const maxColores = 4;
const archivoLogo = $("#archivo-logo");
const miniLogo = new Image(60, 60);
miniLogo.id = "mini-logo";
miniLogo.alt = "Vista previa de tu logo";
const errorLlavero = $("#error-llavero");
const elecciones = new Map();
const favoritos = new Set();
let categoria = "Todos";
let actual;

function rutaFoto(id) {
  return "assets/fotos/" + id + ".webp" + (id.startsWith("llavero") ? "?v=negro" : "");
}

function imagen(producto, ancho = 627) {
  const foto = new Image(ancho, ancho);
  foto.alt = "";
  foto.loading = "lazy";
  foto.src = rutaFoto(producto.id);
  return foto;
}

function whatsapp(mensaje) {
  return "https://wa.me/" + numeroWhatsApp + "?text=" + encodeURIComponent(mensaje);
}

function mensajeConsulta(modelos) {
  const lineas = modelos.map(({ nombre, id }) => {
    const { color, texto, tipo, colores } = elecciones.get(id) || {};
    if (tipo === "logos") return "“" + nombre + "” con mi logo adaptado a 4 colores";
    if (tipo === "nombres") return "“" + nombre + "” con el nombre «" + texto + "» en " + colores.join(", ");
    const acabado = color ? " en color " + color.toLowerCase() : "";
    const grabado = texto ? " con el texto «" + texto + "»" : "";
    return "“" + nombre + "”" + acabado + grabado;
  });
  const piezas = lineas.length === 1 ? "el modelo " + lineas[0] + "." : "estas piezas\n• " + lineas.join("\n• ");
  return "¡Hola, NOED 3D! Quería consultar por " + piezas + "\n¿Me pasarían el precio y el tiempo de entrega?";
}

function consulta(modelos) {
  return whatsapp(mensajeConsulta(modelos));
}

document.querySelectorAll("[data-whatsapp]").forEach(enlace => {
  enlace.href = whatsapp(enlace.dataset.whatsapp);
});

function normalizar(valor) {
  return valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function filtrar() {
  const palabras = normalizar(buscar.value).trim().split(/\s+/);
  const visibles = productos.filter(p => {
    if (categoria !== "Todos" && p.categoria !== categoria) return false;
    const indice = normalizar([p.nombre, p.categoria, p.claves].join(" "));
    return palabras.every(palabra => indice.includes(palabra));
  });
  const orden = $("#orden").value;
  if (orden !== "original") {
    const direccion = orden === "az" ? 1 : -1;
    visibles.sort((a, b) => direccion * a.nombre.localeCompare(b.nombre, "es"));
  }
  return visibles;
}

function pintarCatalogo() {
  const visibles = filtrar();
  $("#cantidad").textContent = visibles.length + (visibles.length === 1 ? " producto" : " productos");
  $("#sin-resultados").hidden = visibles.length !== 0;
  $("#descuento").hidden = !visibles.length || !visibles.every(p => p.categoria === "Personalizados");
  $("#productos").replaceChildren(...visibles.map(p => {
    const tarjeta = $("#modelo-tarjeta").content.firstElementChild.cloneNode(true);
    tarjeta.querySelector(".ver").dataset.ficha = p.id;
    tarjeta.querySelector(".imagen").append(imagen(p));
    tarjeta.querySelector(".nombre").textContent = p.nombre;
    resenas.vincular(tarjeta.querySelector(".valoracion"), p);
    tarjeta.querySelector(".rubro").textContent = p.categoria;
    tarjeta.querySelector(".favorito").dataset.favorito = p.id;
    const enlace = tarjeta.querySelector(".rapida");
    if (p.id === "llavero") {
      const personalizar = document.createElement("button");
      personalizar.className = "rapida";
      personalizar.dataset.ficha = p.id;
      personalizar.setAttribute("aria-haspopup", "dialog");
      personalizar.innerHTML = '<svg aria-hidden="true"><use href="#personalizados"/></svg>Personalizar';
      enlace.replaceWith(personalizar);
    } else {
      enlace.href = consulta([p]);
      enlace.setAttribute("aria-label", "Consultar por WhatsApp sobre " + p.nombre);
    }
    return tarjeta;
  }));
  marcarFavoritos();
}

function elegirCategoria(nombre) {
  categoria = nombre;
  for (const boton of $("#filtros").children) {
    boton.setAttribute("aria-pressed", boton.value === categoria);
  }
  pintarCatalogo();
}

const categorias = new Set(["Todos", "Costura", "Soportes", "Personalizados", "Llaveros", "Hogar", "Articulados"]);
productos.forEach(p => categorias.add(p.categoria));
for (const nombre of categorias) {
  if (nombre !== "Todos" && !productos.some(p => p.categoria === nombre)) continue;
  const boton = document.createElement("button");
  const simbolo = document.getElementById(normalizar(nombre));
  const icono = simbolo?.localName === "symbol" ? simbolo.id : "articulados";
  boton.innerHTML = '<svg aria-hidden="true"><use href="#' + icono + '"/></svg>';
  boton.append(nombre);
  boton.value = nombre;
  boton.addEventListener("click", () => elegirCategoria(nombre));
  $("#filtros").append(boton);
}
buscar.addEventListener("input", pintarCatalogo);
$("#orden").addEventListener("change", pintarCatalogo);
$("#limpiar").addEventListener("click", () => {
  buscar.value = "";
  elegirCategoria("Todos");
  buscar.focus();
});

function actualizarConsulta() {
  if (actual.id === "llavero") {
    const tipo = $("#tipo-llavero input:checked").value;
    const colores = Array.from(document.querySelectorAll("#colores input:checked"), opcion => opcion.value);
    for (const opcion of $("#colores").children) {
      opcion.disabled = !opcion.checked && colores.length >= maxColores;
    }
    $("#color-elegido").textContent = colores.length + " de " + maxColores;
    $("#tonos-elegidos").textContent = colores.join(", ") || "Elegí entre 1 y 4 colores.";
    elecciones.set(actual.id, { tipo, colores, texto: $("#nombre-llavero").value.trim() });
    errorLlavero.hidden = true;
    $("#consultar").href = faltaLlavero() ? "#" : consulta([actual]);
    return;
  }
  const color = $("#colores input:checked").value;
  elecciones.set(actual.id, { color, texto: $("#texto").value.trim() });
  $("#color-elegido").textContent = color;
  $("#consultar").href = consulta([actual]);
  const tarjeta = $("#productos [data-ficha='" + actual.id + "']");
  if (tarjeta) tarjeta.parentElement.querySelector(".rapida").href = $("#consultar").href;
}

function abrirFicha(p) {
  actual = p;
  const seleccion = elecciones.get(p.id);
  $("#foto").replaceChildren(imagen(p));
  $("#nombre").textContent = p.nombre;
  resenas.vincular($("#ficha .valoracion"), p);
  $("#descripcion").textContent = p.descripcion;
  $("#ficha .favorito").dataset.favorito = p.id;
  const personalizado = p.categoria === "Personalizados";
  const llavero = p.id === "llavero";
  $("#tipo-llavero").hidden = !llavero;
  $("#personalizacion").hidden = !personalizado || llavero;
  $("#descuento-ficha").hidden = !personalizado;
  $("#tonos-elegidos").hidden = !llavero;
  $("#etiqueta-color").textContent = llavero ? "Colores" : "Color para consultar";
  $("#campo-nombre").hidden = $("#panel-logo").hidden = errorLlavero.hidden = true;
  $("#grupo-colores").hidden = false;
  $("#texto").value = seleccion?.texto || "";
  $("#colores").replaceChildren(...p.colores.map(color => {
    const opcion = document.createElement("input");
    opcion.type = llavero ? "checkbox" : "radio";
    opcion.name = "color";
    opcion.value = color;
    opcion.title = color;
    opcion.setAttribute("aria-label", color);
    opcion.style.backgroundColor = paleta[color];
    opcion.checked = llavero ? !!seleccion?.colores.includes(color) : color === (seleccion?.color || p.colores[0]);
    return opcion;
  }));
  if (llavero) {
    $("#nombre-llavero").value = seleccion?.texto || "";
    mostrarTipo();
  } else actualizarConsulta();
  marcarFavoritos();
  ficha.showModal();
  ficha.scrollTop = 0;
}
$("#colores").addEventListener("change", actualizarConsulta);
$("#texto").addEventListener("input", actualizarConsulta);

function mostrarTipo() {
  const logo = $("#tipo-llavero input:checked").value === "logos";
  $("#campo-nombre").hidden = $("#grupo-colores").hidden = logo;
  $("#panel-logo").hidden = !logo;
  const foto = $("#foto img");
  foto.src = rutaFoto(logo ? "llavero-logo" : "llavero");
  foto.alt = logo ? "Llavero circular negro con «Tu logo» en blanco" : "Llavero negro con «Nombre» en letras blancas";
  $("#descripcion").textContent = logo
    ? "Para imprimir el llavero, vamos a adaptar tu logo a 4 colores."
    : actual.descripcion;
  actualizarConsulta();
}
$("#tipo-llavero").addEventListener("change", mostrarTipo);
$("#nombre-llavero").addEventListener("input", actualizarConsulta);

function faltaLlavero() {
  const pedido = elecciones.get("llavero");
  if (pedido?.tipo === "logos") return miniLogo.isConnected ? "" : "Adjuntá la imagen del logo.";
  if (!pedido?.texto) return "Escribí el nombre para el llavero.";
  if (!pedido.colores.length) return "Elegí al menos un color.";
  return "";
}

function avisarLlavero(mensaje) {
  errorLlavero.textContent = mensaje;
  errorLlavero.hidden = false;
  errorLlavero.scrollIntoView({ block: "nearest" });
}
$("#consultar").addEventListener("click", evento => {
  if (actual.id !== "llavero" || !faltaLlavero()) return;
  evento.preventDefault();
  avisarLlavero(faltaLlavero());
  if (!$("#panel-logo").hidden) archivoLogo.focus();
  else if (!$("#nombre-llavero").value.trim()) $("#nombre-llavero").focus();
  else $("#colores input").focus();
});

function limpiarLogo() {
  miniLogo.remove();
  if (miniLogo.src) URL.revokeObjectURL(miniLogo.src);
  miniLogo.removeAttribute("src");
  $("#nombre-archivo").textContent = "";
  $("#accion-logo").textContent = "Adjuntar imagen del logo";
  $("#quitar-logo").hidden = $("#compartir-logo").hidden = true;
}

$("#quitar-logo").addEventListener("click", () => {
  archivoLogo.value = "";
  limpiarLogo();
  actualizarConsulta();
  archivoLogo.focus();
});
archivoLogo.addEventListener("change", async () => {
  const archivo = archivoLogo.files[0];
  limpiarLogo();
  actualizarConsulta();
  if (!archivo) return;
  try {
    if (!["image/png", "image/jpeg", "image/webp"].includes(archivo.type)) throw new Error();
    miniLogo.src = URL.createObjectURL(archivo);
    await miniLogo.decode();
  } catch {
    if (archivoLogo.files[0] !== archivo) return;
    archivoLogo.value = "";
    limpiarLogo();
    if (actual.id === "llavero" && !$("#panel-logo").hidden) {
      avisarLlavero("No pudimos abrir esa imagen. Probá con un archivo PNG, JPG o WebP.");
    }
    return;
  }
  if (archivoLogo.files[0] !== archivo) return;
  $("#nombre-archivo").textContent = archivo.name;
  $("#accion-logo").textContent = "Cambiar imagen";
  $(".adjuntar").prepend(miniLogo);
  $("#quitar-logo").hidden = false;
  $("#compartir-logo").hidden = !navigator.share || !navigator.canShare?.({ files: [archivo] });
  if (actual.id === "llavero") actualizarConsulta();
});
$("#compartir-logo").addEventListener("click", async () => {
  try {
    await navigator.share({ files: [archivoLogo.files[0]], text: mensajeConsulta([actual]) });
  } catch (error) {
    if (error.name !== "AbortError") avisarLlavero("Abrí la consulta por WhatsApp y adjuntá la imagen en el chat.");
  }
});

// Solo se guardan los identificadores. El texto personalizado queda en esta pestaña.
const claveFavoritos = "noed-favoritos";
try {
  const ids = JSON.parse(localStorage.getItem(claveFavoritos) || "[]");
  if (Array.isArray(ids)) productos.forEach(p => { if (ids.includes(p.id)) favoritos.add(p.id); });
} catch {
  $("#aviso-local").hidden = false;
}

function marcarFavoritos() {
  const contador = $("#ver-favoritos span");
  contador.hidden = !favoritos.size;
  contador.textContent = favoritos.size;
  $("#ver-favoritos").setAttribute("aria-label", "Ver favoritos (" + favoritos.size + ")");
  document.querySelectorAll("[data-favorito]").forEach(boton => {
    const producto = productos.find(p => p.id === boton.dataset.favorito);
    const guardado = favoritos.has(producto.id);
    boton.setAttribute("aria-pressed", guardado);
    boton.setAttribute("aria-label", (guardado ? "Quitar de favoritos, " : "Guardar en favoritos, ") + producto.nombre);
  });
}

function pintarFavoritos() {
  const seleccion = productos.filter(p => favoritos.has(p.id));
  $("#sin-favoritos").hidden = !!seleccion.length;
  $("#consultar-favoritos").hidden = !seleccion.length;
  const incompleto = favoritos.has("llavero") && faltaLlavero();
  $("#consultar-favoritos").href = incompleto ? "#" : consulta(seleccion);
  $("#aviso-llavero").hidden = !favoritos.has("llavero") || (!incompleto && elecciones.get("llavero")?.tipo !== "logos");
  $("#aviso-llavero").textContent = incompleto
    ? "Completá el diseño del llavero para consultar por tus favoritos."
    : "Recordá adjuntar el logo en el chat de WhatsApp.";
  $("#lista-favoritos").replaceChildren(...seleccion.map(p => {
    const fila = document.createElement("li");
    fila.innerHTML = '<button class="miniatura"></button>' +
      '<button class="icono quitar"><svg aria-hidden="true"><use href="#cerrar"/></svg></button>';
    const abrir = fila.querySelector(".miniatura");
    abrir.dataset.ficha = p.id;
    abrir.append(imagen(p, 64), p.nombre);
    fila.querySelector(".quitar").dataset.favorito = p.id;
    return fila;
  }));
  marcarFavoritos();
}

$("#consultar-favoritos").addEventListener("click", evento => {
  if (!favoritos.has("llavero") || !faltaLlavero()) return;
  evento.preventDefault();
  abrirFicha(productos.find(p => p.id === "llavero"));
});

$("#ver-favoritos").addEventListener("click", () => {
  pintarFavoritos();
  lista.showModal();
});
$("#volver-catalogo").addEventListener("click", () => {
  lista.close();
  location.hash = "catalogo";
});
ficha.addEventListener("close", () => {
  if (!lista.open) return;
  pintarFavoritos();
  ($("#lista-favoritos [data-ficha='" + actual.id + "']") || $("#favoritos .cerrar")).focus();
});

function menu(abierto) {
  $("#abrir-menu").setAttribute("aria-expanded", abierto);
  $("#navegacion").classList.toggle("abierto", abierto);
  $("#abrir-menu use").setAttribute("href", abierto ? "#cerrar" : "#menu");
}
$("#navegacion").addEventListener("focusout", evento => {
  if (evento.relatedTarget && !evento.currentTarget.contains(evento.relatedTarget)) menu(false);
});
document.addEventListener("keydown", evento => {
  if (evento.key === "Escape" && $("#navegacion").classList.contains("abierto")) {
    menu(false);
    $("#abrir-menu").focus();
  }
});
document.addEventListener("click", evento => {
  const objetivo = evento.target;
  if (objetivo.closest("#abrir-menu")) {
    menu($("#abrir-menu").getAttribute("aria-expanded") !== "true");
    if (evento.detail === 0) $("#navegacion a").focus();
    return;
  }
  if ($("#navegacion").classList.contains("abierto")) menu(false);
  const abrir = objetivo.closest("[data-ficha]");
  if (abrir) abrirFicha(productos.find(p => p.id === abrir.dataset.ficha));
  const guardar = objetivo.closest("[data-favorito]");
  if (guardar) {
    const id = guardar.dataset.favorito;
    if (favoritos.has(id)) favoritos.delete(id);
    else favoritos.add(id);
    try {
      localStorage.setItem(claveFavoritos, JSON.stringify([...favoritos]));
    } catch {
      $("#aviso-local").hidden = false;
    }
    if (lista.contains(guardar)) {
      pintarFavoritos();
      ($("#lista-favoritos .quitar") || $("#volver-catalogo")).focus();
    } else marcarFavoritos();
  }
  if (objetivo.closest(".cerrar")) objetivo.closest("dialog").close();
  if (objetivo.matches("dialog")) {
    const r = objetivo.getBoundingClientRect();
    if (evento.clientX < r.left || evento.clientX > r.right || evento.clientY < r.top || evento.clientY > r.bottom) objetivo.close();
  }
});

const inicial = new URLSearchParams(location.search).get("categoria");
elegirCategoria(productos.some(p => p.categoria === inicial) ? inicial : "Todos");
