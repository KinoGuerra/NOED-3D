# NOED 3D Córdoba

Catálogo de impresión 3D con filtros por categoría, opciones de personalización y consultas por WhatsApp.

**[Ver el catálogo](https://kinoguerra.github.io/NOED-3D/)** · [Ver personalizados](https://kinoguerra.github.io/NOED-3D/?categoria=Personalizados#catalogo)

## Vista previa local

Abrí [index.html](index.html) con doble clic. La página funciona sin servidor ni compilación. Para consultar por WhatsApp se necesita conexión a internet.

## Cómo cambiar el catálogo

1. Editá [productos.js](productos.js). Cada bloque define un producto. El orden de los bloques determina el orden de los destacados.
2. Para agregar una pieza, duplicá un bloque y cambiá el `id` por un identificador único, corto y sin espacios. Conservá los identificadores de las piezas existentes para que los favoritos sigan funcionando.
3. Guardá una foto cuadrada en `assets/fotos/` con ese identificador y la extensión `.webp`. Por ejemplo, la imagen de `carretes` es [carretes.webp](assets/fotos/carretes.webp).
4. Completá el nombre, la categoría, la descripción, los colores y las palabras de búsqueda. El primer color es el predeterminado. La paleta se define en [catalogo.js](catalogo.js). Las piezas de la categoría Personalizados permiten escribir un nombre.
5. Guardá los cambios y actualizá el navegador. Si reemplazás la foto de portada, revisá los tres botones con `data-ficha` en el HTML y sus posiciones en [estilos.css](estilos.css).

## Consultas

El número de destino se configura una sola vez al principio de [productos.js](productos.js). Al publicar el sitio, ese número será visible. Cada tarjeta usa un [enlace de WhatsApp con mensaje predeterminado](https://faq.whatsapp.com/5913398998672934/?locale=es_LA) para consultar por su modelo. Al abrir la ficha se pueden agregar el color y el texto. El cliente revisa y envía el mensaje desde WhatsApp.

Los favoritos permiten consultar por varias piezas. El navegador guarda solo los identificadores de los modelos. Al recargar se eliminan las opciones de color y los nombres ingresados.

En Personalizados se destaca «Descuento por cantidad» con una consulta directa por WhatsApp. Cada ficha del rubro también muestra el aviso. Si agregás un modelo con esa categoría, se incluye automáticamente.

## Publicación en GitHub Pages

GitHub Pages publica la raíz de la rama `main`. Al subir cambios a esa rama se actualiza el catálogo. Podés seguir el despliegue en [Actions](https://github.com/KinoGuerra/NOED-3D/actions).

El sitio usa `index.html`, `estilos.css`, `catalogo.js`, `productos.js` y la carpeta `assets/`. Mantené las rutas relativas para que los archivos se carguen bajo `/NOED-3D/`.

## Recursos

El sitio usa el [logo de NOED 3D Córdoba](assets/noed-3d-blanco.webp) con relleno blanco y contorno negro. Las imágenes de producto son ilustrativas y se generaron con IA. Las fuentes locales [Bricolage Grotesque](https://fontsource.org/fonts/bricolage-grotesque) y [Hanken Grotesk](https://fontsource.org/fonts/hanken-grotesk) incluyen sus licencias en `assets/fuentes/`.

## Pruebas

La prueba opcional usa Node.js, Chrome y Playwright. Con Playwright disponible, ejecutá `node --test tests/catalogo.cjs`. Verifica la navegación, la búsqueda, el orden, los favoritos y los enlaces en escritorio y móvil. Intercepta las consultas para que no salgan del navegador.
