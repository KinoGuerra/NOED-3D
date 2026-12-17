// Para dirigir las consultas a tu WhatsApp, completá el número internacional solo con dígitos.
const numeroWhatsApp = "5493513013023";

// El id identifica el producto y su imagen en assets/fotos/<id>.webp.
const productos = [
  {
    id: "carretes",
    nombre: "Organizador de carretes",
    categoria: "Costura",
    descripcion: "Tres niveles para tener a la vista hasta 12 carretes de hilo. Podemos adaptar la separación al diámetro de tus carretes.",
    colores: ["Lila", "Blanco", "Rosa", "Menta"],
    claves: "hilos bobinas coser porta carretes"
  },
  {
    id: "celular",
    nombre: "Soporte para celular",
    categoria: "Soportes",
    descripcion: "Una base inclinada para seguir una receta o hacer una videollamada. La abertura del frente deja pasar el cable de carga.",
    colores: ["Naranja", "Negro", "Lila", "Blanco"],
    claves: "telefono movil smartphone escritorio base"
  },
  {
    id: "vaso-500",
    nombre: "Vaso Chop de 500 ml",
    categoria: "Personalizados",
    descripcion: "Interior de aluminio y asa impresa en 3D. Tu escudo al frente y tu nombre o número al dorso.",
    imagenAlt: "Frente y dorso del Chop de Bula Vinaka con el escudo AAABV y el número 5 en negro, amarillo y blanco",
    colores: ["Negro", "Amarillo", "Blanco", "Verde", "Rojo", "Rosa", "Menta", "Lila", "Azul", "Celeste"],
    claves: "500ml medio litro nombre iniciales regalo vasos chopp chops personalizado equipo club escudo logo número fútbol bula vinaka aaabv"
  },
  {
    id: "dino",
    nombre: "Dinosaurio articulado",
    categoria: "Articulados",
    descripcion: "Un pequeño estegosaurio con cuerpo y cola móviles. Elegí el color principal y contanos qué otro tono querés para las placas del lomo.",
    colores: ["Menta", "Naranja", "Lila", "Azul"],
    claves: "figura dino flexi juguete estegosaurio"
  },
  {
    id: "notebook",
    nombre: "Soporte inclinado para notebook",
    categoria: "Soportes",
    descripcion: "Dos apoyos independientes para elevar la parte trasera de la notebook. Para ajustar la inclinación, indicá el modelo de tu equipo y la altura que buscás.",
    colores: ["Azul", "Negro", "Blanco", "Naranja"],
    claves: "pc 1 computadora portatil laptop elevador base"
  },
  {
    id: "enhebradores",
    nombre: "Enhebradores de agujas",
    categoria: "Costura",
    descripcion: "Mangos con relieve y un lazo de alambre para pasar el hilo por el ojo de la aguja. Podés pedir un juego y combinar colores.",
    colores: ["Lila", "Naranja", "Menta", "Rosa"],
    claves: "enebradores aguja hilo coser enhebrar"
  },
  {
    id: "florero",
    nombre: "Florero espiral",
    categoria: "Hogar",
    descripcion: "Las estrías en espiral recorren el florero desde la base hasta el cuello. Pensado para flores secas. Podés elegir la altura según el ramo.",
    colores: ["Naranja", "Blanco", "Violeta", "Menta"],
    claves: "jarron decoracion flores floreros"
  },
  {
    id: "llavero",
    nombre: "Llavero personalizado",
    categoria: "Personalizados",
    descripcion: "Letras en relieve sobre una base que sigue el contorno del nombre.",
    colores: ["Blanco", "Negro", "Celeste", "Azul", "Menta", "Rosa", "Lila", "Violeta", "Rojo", "Naranja"],
    claves: "souvenir regalo nombres iniciales logos logotipo marca empresa llaves llaveros"
  },
  {
    id: "pulpo",
    nombre: "Pulpo articulado",
    categoria: "Articulados",
    descripcion: "Ocho tentáculos con segmentos móviles para acomodarlos en distintas posiciones. Podés pedirlo en otro tamaño para tu escritorio.",
    colores: ["Violeta", "Rosa", "Menta", "Azul"],
    claves: "figura flexi juguete pulpito"
  },
  {
    id: "vaso-1l",
    nombre: "Vaso Chop de 1 L",
    categoria: "Personalizados",
    descripcion: "Interior de aluminio y asa impresa en 3D. Tu escudo al frente y tu nombre o número al dorso.",
    imagenAlt: "Frente y dorso del Chop de F. C. Balderramas con el escudo verde y blanco y el número 22",
    colores: ["Verde", "Blanco", "Negro", "Amarillo", "Rojo", "Rosa", "Menta", "Lila", "Azul", "Celeste"],
    claves: "1l un litro 1000 ml 1000ml nombre regalo vasos chopp chops personalizado equipo club escudo logo número fútbol balderramas"
  },
  {
    id: "vertical",
    nombre: "Soporte vertical para notebook",
    categoria: "Soportes",
    descripcion: "Una base para guardar la notebook cerrada y liberar lugar en la mesa. Para adaptar la ranura, indicá el grosor de tu equipo con la tapa cerrada.",
    colores: ["Negro", "Blanco", "Azul", "Lila"],
    claves: "pc 2 computadora portatil laptop escritorio base"
  },
  {
    id: "maceta",
    nombre: "Maceta sonriente",
    categoria: "Hogar",
    descripcion: "Una maceta con forma de personaje sentado para tu suculenta. Contanos el diámetro de la planta y si necesitás un orificio de drenaje.",
    colores: ["Blanco", "Lila", "Menta", "Rosa"],
    claves: "planta suculenta macetita decoracion macetero"
  },
  {
    id: "patita",
    nombre: "Llavero de patita",
    categoria: "Llaveros",
    descripcion: "Una huellita con almohadillas blancas en relieve. Elegí el color de la base para tus llaves o tu mochila.",
    colores: ["Celeste", "Rosa", "Negro", "Lila"],
    claves: "huella mascota perro gato animal llaves"
  },
  {
    id: "mate",
    nombre: "Llavero de mate",
    categoria: "Llaveros",
    descripcion: "Un mate en miniatura con bombilla y detalles en relieve. Elegí el color del cuerpo del mate.",
    colores: ["Menta", "Celeste", "Negro", "Naranja"],
    claves: "yerba bombilla argentino souvenir llaves"
  },
  {
    id: "corazon",
    nombre: "Llavero de corazón",
    categoria: "Llaveros",
    descripcion: "Un corazón con caras geométricas que reflejan la luz desde distintos ángulos. Elegí tu color favorito.",
    colores: ["Rojo", "Rosa", "Lila", "Celeste"],
    claves: "regalo amor pareja geometrico facetado llaves"
  }
];
