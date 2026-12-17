// Una opinión por producto y cuenta. Firebase verifica la identidad también en el servidor.
const resenas = (() => {
  const $ = selector => document.querySelector(selector);
  const modal = $("#resenas");
  const form = $("#mi-resena");
  const editor = $("#editar-resena");
  const estado = $("#estado-resena");
  const campoFotos = $("#fotos-resena");
  const conServidor = location.protocol !== "file:";
  const demo = firebaseConfig.projectId.startsWith("demo-") && location.hostname === "127.0.0.1";
  const servidor = demo ? "http://127.0.0.1:8080" : "https://firestore.googleapis.com";
  const documentos = servidor + "/v1/projects/" + firebaseConfig.projectId + "/databases/(default)/documents";
  const icono = '<svg aria-hidden="true"><use href="#estrella"/></svg>';
  const cantidadPagina = 6;
  let totales, inicializacion, auth, acceso, db, datos;
  let producto, ultimo, fotos = [], turno = 0, edicion = 0, cargaTotales = 0;

  function estrellas(valor) {
    const grupo = document.createElement("span");
    grupo.className = "estrellas";
    grupo.innerHTML = icono.repeat(5);
    const mitades = Math.round(valor * 2);
    for (let i = 0; i < Math.floor(mitades / 2); i++) grupo.children[i].classList.add("llena");
    if (mitades % 2) grupo.children[Math.floor(mitades / 2)].classList.add("media");
    return grupo;
  }

  function pintarResumen(elemento, id) {
    const { suma = 0, cantidad = 0 } = totales?.get(id) || {};
    const media = cantidad ? suma / cantidad : 0;
    const numero = media.toFixed(1).replace(".", ",");
    const texto = cantidad ? numero + " (" + cantidad + ")" : totales ? "Sin reseñas" : "Reseñas";
    elemento.replaceChildren(estrellas(media), texto);
    const detalle = cantidad ? numero + " de 5, " + cantidad + (cantidad === 1 ? " reseña" : " reseñas") : texto;
    elemento.setAttribute("aria-label", detalle + " · " + productos.find(p => p.id === id).nombre);
  }

  function vincular(boton, pieza) {
    boton.dataset.opiniones = pieza.id;
    pintarResumen(boton, pieza.id);
    boton.onclick = () => abrir(pieza);
  }

  // Solo se descargan las puntuaciones al entrar al catálogo. Las fotos se piden al abrir el producto.
  async function promedios() {
    const solicitud = ++cargaTotales;
    const respuesta = await fetch(documentos + ":runQuery", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ structuredQuery: {
        from: [{ collectionId: "opiniones", allDescendants: true }],
        select: { fields: [{ fieldPath: "estrellas" }] }
      } })
    });
    if (!respuesta.ok) throw new Error("Promedios no disponibles");
    const mapa = new Map();
    for (const { document: opinion, error } of await respuesta.json()) {
      if (error) throw new Error("Consulta incompleta");
      if (!opinion) continue;
      const id = opinion.name.split("/").at(-3);
      const t = mapa.get(id) || { cantidad: 0, suma: 0 };
      t.cantidad++;
      t.suma += Number(opinion.fields.estrellas.integerValue);
      mapa.set(id, t);
    }
    if (solicitud !== cargaTotales) return;
    totales = mapa;
    document.querySelectorAll("[data-opiniones]").forEach(e => pintarResumen(e, e.dataset.opiniones));
    if (modal.open) pintarResumen($("#promedio"), producto.id);
  }

  async function iniciar() {
    const sdk = "https://www.gstatic.com/firebasejs/13.5.1/";
    const [app, a, f] = await Promise.all([
      import(sdk + "firebase-app.js"), import(sdk + "firebase-auth.js"), import(sdk + "firebase-firestore-lite.js")
    ]);
    const proyecto = app.initializeApp(firebaseConfig);
    acceso = a;
    datos = f;
    auth = a.getAuth(proyecto);
    db = f.getFirestore(proyecto);
    if (demo) {
      a.connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
      f.connectFirestoreEmulator(db, "127.0.0.1", 8080);
    }
    await auth.authStateReady();
    a.onAuthStateChanged(auth, () => { if (modal.open) cargarEditor(); });
  }

  async function abrir(pieza) {
    producto = pieza;
    const vista = ++turno;
    $("#producto-resenas").textContent = pieza.nombre;
    $("#pieza-resenas").src = "assets/fotos/" + pieza.id + ".webp";
    pintarResumen($("#promedio"), pieza.id);
    $("#comentarios").replaceChildren();
    $("#reintentar").hidden = $("#sin-resenas").hidden = $("#mas-resenas").hidden = true;
    form.hidden = $("#acceso").hidden = true;
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
    if (!conServidor) {
      estado.textContent = "Para leer y publicar reseñas, abrí el catálogo en línea. ";
      const enlace = document.createElement("a");
      enlace.className = "enlace";
      enlace.href = "https://kinoguerra.github.io/NOED-3D/?categoria=" + encodeURIComponent(pieza.categoria) + "#catalogo";
      enlace.textContent = "Abrir catálogo";
      estado.append(enlace);
      return;
    }
    estado.textContent = "Cargando reseñas…";
    try {
      inicializacion ??= iniciar();
      await inicializacion;
    } catch {
      inicializacion = null;
      if (vista === turno) fallo();
      return;
    }
    if (vista !== turno) return;
    estado.textContent = "";
    cargarEditor();
    listar();
    if (!totales) promedios().catch(() => {});
  }

  function fallo() {
    estado.textContent = "No pudimos cargar las reseñas. Revisá tu conexión.";
    $("#reintentar").hidden = false;
  }
  $("#reintentar").onclick = () => abrir(producto);
  modal.addEventListener("close", () => {
    turno++;
    edicion++;
    form.reset();
    fotos = [];
    $("#mis-fotos").replaceChildren();
    $("#comentarios").replaceChildren();
  });

  function coleccion() {
    return datos.collection(db, "productos", producto.id, "opiniones");
  }

  function mostrarOpinion(opinion) {
    const resena = opinion.data();
    const item = document.createElement("li");
    const autor = document.createElement("strong");
    autor.textContent = resena.nombre;
    const fecha = document.createElement("small");
    fecha.textContent = resena.fecha.toDate().toLocaleDateString("es-AR", { dateStyle: "medium" });
    const puntaje = estrellas(resena.estrellas);
    puntaje.setAttribute("role", "img");
    puntaje.setAttribute("aria-label", resena.estrellas + " de 5 estrellas");
    const texto = document.createElement("p");
    texto.textContent = resena.comentario;
    item.append(autor, fecha, puntaje, texto);
    for (const [indice, foto] of resena.fotos.entries()) {
      const boton = miniatura(foto, "Ampliar foto " + (indice + 1));
      boton.onclick = () => {
        $("#ampliar-foto img").src = boton.firstElementChild.src;
        $("#ampliar-foto").showModal();
      };
      item.append(boton);
    }
    return item;
  }

  async function listar(mas = false) {
    const vista = turno;
    $("#mas-resenas").hidden = true;
    const criterios = [datos.orderBy("fecha", "desc"), datos.limit(cantidadPagina + 1)];
    if (mas) criterios.push(datos.startAfter(ultimo));
    try {
      const pagina = await datos.getDocs(datos.query(coleccion(), ...criterios));
      if (vista !== turno) return;
      if (!mas) $("#comentarios").replaceChildren();
      const entradas = pagina.docs.slice(0, cantidadPagina);
      $("#comentarios").append(...entradas.map(mostrarOpinion));
      ultimo = entradas.at(-1);
      $("#sin-resenas").hidden = !!$("#comentarios").children.length;
      $("#mas-resenas").hidden = pagina.size <= cantidadPagina;
    } catch {
      if (vista === turno) fallo();
    }
  }
  $("#mas-resenas").onclick = () => listar(true);

  for (let i = 1; i <= 5; i++) {
    const opcion = document.createElement("label");
    opcion.innerHTML = '<input type="radio" name="puntaje" required>' + icono;
    opcion.firstChild.value = i;
    opcion.firstChild.setAttribute("aria-label", i + (i === 1 ? " estrella" : " estrellas"));
    $("#puntuar").append(opcion);
  }

  async function cargarEditor() {
    const solicitud = ++edicion;
    const cuenta = auth.currentUser;
    form.hidden = true;
    form.reset();
    fotos = [];
    $("#acceso").hidden = !!cuenta;
    $("#entrar").disabled = false;
    $("#comentario").setCustomValidity("");
    if (!cuenta) return;
    try {
      const propia = await datos.getDoc(datos.doc(coleccion(), cuenta.uid));
      if (solicitud !== edicion) return;
      $("#mi-nombre").textContent = cuenta.displayName;
      if (propia.exists()) {
        const previa = propia.data();
        form.elements.puntaje.value = previa.estrellas;
        $("#comentario").value = previa.comentario;
        fotos = previa.fotos;
      }
      mostrarFotos();
      $("#publicar").textContent = propia.exists() ? "Actualizar reseña" : "Publicar reseña";
      $("#borrar").hidden = !propia.exists();
      editor.disabled = false;
      form.hidden = false;
    } catch {
      if (solicitud === edicion) fallo();
    }
  }

  $("#entrar").onclick = async () => {
    estado.textContent = "";
    $("#entrar").disabled = true;
    try {
      await acceso.signInWithPopup(auth, new acceso.GoogleAuthProvider());
    } catch (error) {
      estado.textContent = error.code === "auth/popup-blocked" ? "Permití las ventanas emergentes para iniciar sesión."
        : error.code === "auth/popup-closed-by-user" ? "Se canceló el inicio de sesión."
        : "No pudimos iniciar sesión con Google. Volvé a intentarlo.";
    } finally {
      $("#entrar").disabled = false;
    }
  };
  $("#salir").onclick = async () => {
    estado.textContent = "";
    await acceso.signOut(auth);
  };

  function miniatura(foto, etiqueta) {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "foto-resena";
    boton.setAttribute("aria-label", etiqueta);
    const imagen = new Image(76, 76);
    imagen.alt = "";
    imagen.src = "data:image/jpeg;base64," + foto.toBase64();
    boton.append(imagen);
    return boton;
  }

  function mostrarFotos() {
    $("#sumar-fotos").hidden = fotos.length >= 3;
    $("#mis-fotos").replaceChildren(...fotos.map((foto, indice) => {
      const boton = miniatura(foto, "Quitar foto " + (indice + 1));
      boton.insertAdjacentHTML("beforeend", '<svg aria-hidden="true"><use href="#cerrar"/></svg>');
      boton.onclick = () => { fotos.splice(indice, 1); mostrarFotos(); };
      return boton;
    }));
  }

  // Volver a codificar reduce el tamaño de las fotos y quita sus metadatos de ubicación.
  async function comprimir(archivo) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(archivo.type)) throw new Error();
    const foto = await createImageBitmap(archivo);
    try {
      const lienzo = document.createElement("canvas");
      const ctx = lienzo.getContext("2d");
      for (const ancho of [1280, 960, 720, 480]) {
        const escala = Math.min(1, ancho / Math.max(foto.width, foto.height));
        lienzo.width = Math.max(1, Math.round(foto.width * escala));
        lienzo.height = Math.max(1, Math.round(foto.height * escala));
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, lienzo.width, lienzo.height);
        ctx.drawImage(foto, 0, 0, lienzo.width, lienzo.height);
        const jpeg = await new Promise(resolve => lienzo.toBlob(resolve, "image/jpeg", .83));
        if (jpeg && jpeg.size <= 220000) return datos.Bytes.fromUint8Array(new Uint8Array(await jpeg.arrayBuffer()));
      }
      throw new Error();
    } finally {
      foto.close();
    }
  }
  campoFotos.onchange = async () => {
    const nuevas = [...campoFotos.files];
    campoFotos.value = "";
    if (fotos.length + nuevas.length > 3) {
      estado.textContent = "Podés incluir hasta tres imágenes en la reseña.";
      return;
    }
    const solicitud = edicion;
    editor.disabled = true;
    estado.textContent = "Preparando imágenes…";
    try {
      const preparadas = [];
      for (const archivo of nuevas) preparadas.push(await comprimir(archivo));
      if (solicitud !== edicion) return;
      fotos.push(...preparadas);
      mostrarFotos();
      estado.textContent = "";
    } catch {
      if (solicitud === edicion) estado.textContent = "No pudimos leer la imagen. Elegí un archivo JPG, PNG o WebP.";
    } finally {
      if (solicitud === edicion) editor.disabled = false;
    }
  };

  async function guardar(eliminar) {
    const cuenta = auth.currentUser;
    if (!cuenta || editor.disabled) return;
    const solicitud = edicion;
    const referencia = datos.doc(coleccion(), cuenta.uid);
    const comentario = $("#comentario").value.trim();
    if (!eliminar && !comentario) {
      $("#comentario").setCustomValidity("Escribí un comentario.");
      $("#comentario").reportValidity();
      return;
    }
    const estrellas = Number(form.elements.puntaje.value);
    editor.disabled = true;
    estado.textContent = eliminar ? "Eliminando…" : "Guardando…";
    try {
      if (eliminar) await datos.deleteDoc(referencia);
      else await datos.setDoc(referencia, {
        estrellas, comentario, nombre: cuenta.displayName, fotos, fecha: datos.serverTimestamp()
      });
      promedios().catch(() => {});
      if (solicitud !== edicion) return;
      estado.textContent = eliminar ? "Reseña eliminada." : "Tu reseña ya está publicada.";
      cargarEditor();
      listar();
    } catch {
      if (solicitud !== edicion) return;
      editor.disabled = false;
      estado.textContent = "No se guardaron los cambios. Revisá tu sesión y volvé a intentar.";
    }
  }
  $("#comentario").oninput = () => $("#comentario").setCustomValidity("");
  form.onsubmit = evento => { evento.preventDefault(); guardar(false); };
  $("#borrar").onclick = () => {
    if (confirm("¿Eliminar tu reseña y sus fotos?")) guardar(true);
  };
  if (conServidor) promedios().catch(() => {});
  return { vincular };
})();
