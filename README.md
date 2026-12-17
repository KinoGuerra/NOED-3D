# NOED 3D Córdoba

Catálogo de impresión 3D con filtros por categoría, opciones de personalización y consultas por WhatsApp.

**[Ver el catálogo](https://kinoguerra.github.io/NOED-3D/)** · [Ver personalizados](https://kinoguerra.github.io/NOED-3D/?categoria=Personalizados#catalogo) · [Ver llaveros](https://kinoguerra.github.io/NOED-3D/?categoria=Llaveros#catalogo)

## Vista previa local

Abrí [index.html](index.html) con doble clic. La página funciona sin servidor ni compilación. Para consultar por WhatsApp se necesita conexión a internet.

## Cómo cambiar el catálogo

1. Editá [productos.js](productos.js). Cada bloque define un producto. El orden de los bloques determina el orden de los destacados.
2. Para agregar una pieza, duplicá un bloque y cambiá el `id` por un identificador único, corto y sin espacios. Conservá los identificadores de las piezas existentes para que los favoritos sigan funcionando.
3. Guardá una foto cuadrada en `assets/fotos/` con ese identificador y la extensión `.webp`. Por ejemplo, la imagen de `carretes` es [carretes.webp](assets/fotos/carretes.webp).
4. Completá el nombre, la categoría, la descripción, los colores y las palabras de búsqueda. El primer color es el predeterminado para las piezas de un solo color. La paleta de filamentos se define en [catalogo.js](catalogo.js).
5. Guardá los cambios y actualizá el navegador. Si reemplazás la foto de portada, revisá los tres botones con `data-ficha` en el HTML y sus posiciones en [estilos.css](estilos.css).
6. Para habilitar reseñas en un modelo nuevo, agregá también su identificador a la lista de productos en [firestore.rules](firestore.rules) y publicá las reglas con el comando de abajo.

## Consultas

El número de destino se configura una sola vez al principio de [productos.js](productos.js). Al publicar el sitio, ese número será visible. En «Personalizados», el botón «Personalizar» abre la ficha para elegir opciones antes de consultar. En las demás categorías, «Consultar» abre directamente un [enlace de WhatsApp con mensaje predeterminado](https://faq.whatsapp.com/5913398998672934/?locale=es_LA). El cliente revisa y envía el mensaje desde WhatsApp.

Los favoritos permiten consultar por varias piezas. El navegador guarda solo los identificadores de los modelos. Al recargar se eliminan las opciones de color y los nombres ingresados.

En Personalizados se destaca «Descuento por cantidad» con una consulta directa por WhatsApp. Cada ficha del rubro también muestra el aviso. Si agregás un modelo con esa categoría, se incluye automáticamente.

Para los escudos de los vasos y los logos de los llaveros, el catálogo conserva cada imagen en la pestaña hasta que se quite o se recargue la página. El enlace directo a WhatsApp prepara el texto y el cliente adjunta la imagen en el chat. Si el dispositivo permite compartir archivos, «Compartir imagen y consulta» abre el menú del sistema para elegir WhatsApp y el destinatario.

## Vasos Chop

Las fichas de 500 ml y 1 L permiten elegir el color principal, agregar un nombre o número al dorso y adjuntar un escudo para el frente. Los diseños de Bula Vinaka y Balderramas son ejemplos. Las dos medidas se pueden personalizar.

## Llaveros

«Llaveros» reúne diseños para elegir, como patita, mate y corazón. En «Personalizados», la imagen principal del llavero abre «Nombres» y la miniatura «Tu logo» abre «Logos».

- **Nombres** requiere un nombre y entre uno y cuatro colores. La consulta incluye el nombre y la selección.
- **Logos** permite adjuntar, revisar, cambiar o quitar una imagen JPG, PNG o WebP. El taller adapta el diseño a cuatro colores. La foto de ejemplo se encuentra en [llavero-logo.webp](assets/fotos/llavero-logo.webp).

## Reseñas e Instagram

Cada ficha y tarjeta tiene un acceso a las reseñas. La puntuación es el promedio de las valoraciones reales de 1 a 5. El catálogo solo pide las puntuaciones al abrirse. Descarga los comentarios y fotos de a seis reseñas al entrar en cada producto.

La lectura es pública. Para escribir, el cliente inicia sesión con Google. Cada cuenta puede publicar una reseña por producto, actualizarla o eliminarla. La reseña incluye el nombre de Google, el puntaje, un comentario de hasta 1000 caracteres y hasta tres imágenes. El navegador las convierte a JPEG de hasta 220 000 bytes cada una antes de enviarlas. El catálogo no guarda el correo en las reseñas.

El proyecto [noed-3d-cordoba](https://console.firebase.google.com/project/noed-3d-cordoba/overview) usa Firebase Authentication y Cloud Firestore. En Firestore las reseñas están en `productos/{id}/opiniones/{uid}`. Desde la consola del proyecto se pueden revisar y eliminar publicaciones. [firebase-config.js](firebase-config.js) contiene la configuración pública de la aplicación web. Las reglas verifican el proveedor, el autor, los campos y los límites en el servidor. Para publicarlas, usá una sesión de Firebase CLI con permisos en el proyecto.

```sh
firebase deploy --only firestore:rules --project noed-3d-cordoba
```

El acceso con Google está habilitado para `kinoguerra.github.io`. Si cambia el dominio, agregá el nuevo en Authentication → Configuración → Dominios autorizados. Al abrir `index.html` con doble clic se puede explorar el catálogo sin sesión. Para usar las reseñas hay que abrir la versión en línea.

El encabezado y el pie enlazan a [@noed.3d](https://www.instagram.com/noed.3d). Al cambiar la cuenta, actualizá ambos enlaces en el HTML.

## Publicación en GitHub Pages

GitHub Pages publica la raíz de la rama `main`. Al subir cambios a esa rama se actualiza el catálogo. Podés seguir el despliegue en [Actions](https://github.com/KinoGuerra/NOED-3D/actions).

El sitio usa `index.html`, `estilos.css`, `catalogo.js`, `productos.js`, `firebase-config.js`, `resenas.js` y la carpeta `assets/`. Mantené las rutas relativas para que los archivos se carguen bajo `/NOED-3D/`.

## Recursos

El sitio usa el [logo de NOED 3D Córdoba](assets/noed-3d-blanco.webp) con relleno blanco y contorno negro. Las imágenes de producto son ilustrativas y se generaron con IA. Las fuentes locales [Bricolage Grotesque](https://fontsource.org/fonts/bricolage-grotesque) y [Hanken Grotesk](https://fontsource.org/fonts/hanken-grotesk) incluyen sus licencias en `assets/fuentes/`.

## Pruebas

La prueba opcional usa Node.js, Chrome y Playwright. Con Playwright disponible, ejecutá `node --test tests/catalogo.cjs` desde la raíz del proyecto. Verifica la navegación, la búsqueda, el orden, los favoritos, la personalización de llaveros y los enlaces en escritorio y móvil. Intercepta las consultas y simula el menú de compartir para que los datos de prueba queden en el navegador.

Para probar las reseñas con dos usuarios simulados usá Firebase CLI, Java 21 y una conexión para cargar el SDK web. El comando usa un proyecto de demostración local sin acceder a los datos publicados.

```sh
firebase emulators:exec --only auth,firestore --project demo-noed-3d "node --test tests/resenas.cjs"
```
