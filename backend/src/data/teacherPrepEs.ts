import type { TranslatedPrepGuide } from "./teacherPrepTypes";

const devices =
  "Tabletas o computadoras con acceso a internet (una por estudiante o pareja).";
const platform = "Actividad en BrightBoost";
const discussion = "Conversación en grupo con las preguntas de cierre";
export const SPANISH_PREP: Record<string, TranslatedPrepGuide> = {
  "k2-stem-rhyme-ride": {
    title: "Módulo 1 — Rima y Viaje",
    instructions:
      "Escuchen la palabra, repítanla si quieren y vayan al carril de la palabra que termina con el mismo sonido.",
    setup:
      "Abran el primer recorrido y busquen la palabra principal y los carriles. Elijan dos palabras conocidas que rimen para empezar.",
    rephrase:
      "Digan: «Escucha el final de “gato” y “pato”. ¿Qué carril suena como el final de nuestra palabra?»",
    whenStuck:
      "Lean todas las opciones con el mismo tono. Dejen que el niño señale o repita las terminaciones y que elija su carril.",
    objectives: [
      "Reconocer palabras que terminan con el mismo sonido.",
      "Emparejar palabras que riman para practicar la conciencia fonológica.",
      "Relacionar las rimas con los patrones de las palabras y la fluidez lectora.",
    ],
    vocabulary: [
      {
        term: "Rima",
        definition:
          "Dos palabras riman cuando sus sonidos finales coinciden, como «gato» y «pato».",
      },
      {
        term: "Sonido",
        definition: "Lo que oímos al decir una palabra en voz alta.",
      },
      { term: "Patrón", definition: "Algo que se repite de manera regular." },
      {
        term: "Palabras con la misma terminación",
        definition:
          "Palabras que comparten letras y sonidos al final, como «casa» y «tasa».",
      },
    ],
    prerequisites: [
      "Distinguir sonidos dentro de una palabra.",
      "Reconocer palabras cortas y conocidas.",
      "Distinguir el sonido inicial del final.",
    ],
    misconceptions: [
      "Empezar con el mismo sonido no basta para rimar: comparen las terminaciones.",
      "Para encontrar una rima hay que escuchar, aunque las letras no sean iguales; por ejemplo, «tuvo» y «cubo».",
      "Dos palabras pueden rimar aunque signifiquen cosas muy distintas.",
    ],
    discussionBefore: [
      "¿Qué palabras suenan igual al final, como «gato» y «pato»?",
      "¿Para qué sirven las rimas en una canción o un poema?",
      "Si digo «ratón», ¿qué palabra rima con ella?",
    ],
    discussionAfter: [
      "¿Qué cosa increíble notaste en el sonido de las palabras?",
      "¿Qué rima pondrías en una canción divertida?",
      "¿Dónde más te gustaría escuchar rimas?",
    ],
    turnAndTalk: [
      "Dile una palabra a tu pareja. ¿Puede encontrar otra que rime?",
      "Elijan un animal y busquen juntos una palabra que rime con su nombre.",
    ],
    materials: [
      devices,
      "Opcional: tarjetas de palabras que riman para empezar sin pantallas.",
      "Opcional: papel grande para un mural de rimas.",
    ],
    pacingLabels: [
      "Calentamiento: dar palmadas al oír una rima",
      "Introducción: ¿qué hace que dos palabras rimen?",
      platform,
      discussion,
      "Salida: escribir o dibujar dos parejas de palabras que rimen",
    ],
  },
  "k2-stem-bounce-buds": {
    title: "Módulo 2 — Rebote y Amigos",
    instructions:
      "Lean la pista encima del jardín. Muevan la paleta para que la pelota rebote hacia la puerta que corresponda a la pista.",
    setup:
      "Abran el jardín y localicen la pista, la paleta y las puertas. Practiquen mover la paleta de lado a lado antes de apuntar.",
    rephrase:
      "Digan: «Señala a qué puerta quieres apuntar. ¿Dónde podría tu paleta tocar la pelota?»",
    whenStuck:
      "Separen las decisiones: primero inviten al niño a señalar una puerta y luego a intentar el rebote cuando pase la pelota. Dejen la paleta en sus manos.",
    objectives: [
      "Reconocer que todos los seres vivos están formados por células.",
      "Identificar microbios que benefician a los seres vivos.",
      "Relacionar lo aprendido con hábitos cotidianos, como lavarse las manos.",
    ],
    vocabulary: [
      {
        term: "Célula",
        definition: "La unidad más pequeña que forma a los seres vivos.",
      },
      {
        term: "Microbio",
        definition:
          "Un ser vivo tan pequeño que hace falta un microscopio para verlo.",
      },
      {
        term: "Microscopio",
        definition: "Instrumento que amplía la imagen de cosas diminutas.",
      },
      {
        term: "Salud",
        definition: "El buen funcionamiento y bienestar del cuerpo.",
      },
    ],
    prerequisites: [
      "Reconocer que las personas, los animales y las plantas son seres vivos.",
      "Comparar tamaños grandes y pequeños.",
      "Conocer hábitos de higiene, como lavarse las manos y cepillarse los dientes.",
    ],
    misconceptions: [
      "Algunos microbios nos benefician; por ejemplo, ciertas bacterias del intestino.",
      "Las células no son exclusivas de los seres humanos: todos los seres vivos tienen células.",
      "Mirar más de cerca no basta para ver la mayoría de las células: se necesita un microscopio.",
    ],
    discussionBefore: [
      "¿Cuál es el ser vivo más pequeño que conocen? ¿Puede estar vivo aunque no lo veamos?",
      "¿Por qué nos lavamos las manos antes de comer? ¿Qué queremos quitar?",
      "¿Alguna vez miraron algo con una lupa? ¿Qué vieron?",
    ],
    discussionAfter: [
      "¿Qué cosa increíble descubriste hoy en el jardín?",
      "¿Qué puerta o pista te dio curiosidad?",
      "¿Qué cosa diminuta te gustaría mirar de cerca?",
    ],
    turnAndTalk: [
      "Cuéntale a tu pareja qué es una célula y algo que aprendiste sobre ella.",
      "Comparte una manera de cuidar tu cuerpo.",
    ],
    materials: [
      devices,
      "Opcional: lupas para explorar objetos.",
      "Opcional: imágenes impresas o proyectadas de células vistas al microscopio.",
    ],
    pacingLabels: [
      "Calentamiento: ¿qué es lo más pequeño que conocen?",
      "Introducción: el pequeño mundo de las células",
      platform,
      discussion,
      "Salida: dibujar una célula y señalar sus partes",
    ],
  },
  "k2-stem-gotcha-gears": {
    title: "Módulo 3 — Gotcha Engranajes",
    instructions:
      "Lean la pista y atrapen el engranaje que corresponda mientras cae. Fíjense en la siguiente pista antes de volver a elegir.",
    setup:
      "Abran la primera ronda. Señalen la pista y las opciones que caen para que las parejas sepan dónde mirar.",
    rephrase:
      "Digan: «¿Qué buscamos esta vez? Señala un engranaje que coincida con lo que oíste».",
    whenStuck:
      "Lean la pista sin señalar la respuesta. No pasa nada si se escapa un engranaje: pregunten al niño qué quiere buscar y dejen que lo atrape.",
    objectives: [
      "Reconocer que los robots y los sistemas de IA siguen instrucciones creadas por personas.",
      "Planificar los pasos antes de actuar y tomar decisiones durante el juego.",
      "Aprender que depurar consiste en encontrar y corregir errores en un plan.",
    ],
    vocabulary: [
      {
        term: "Robot",
        definition: "Máquina que sigue instrucciones para realizar una tarea.",
      },
      {
        term: "Inteligencia artificial (IA)",
        definition:
          "Tecnología que permite a una computadora aprender de ejemplos y tomar decisiones.",
      },
      {
        term: "Plan",
        definition: "Los pasos que pensamos seguir antes de actuar.",
      },
      {
        term: "Depurar",
        definition:
          "Encontrar y corregir un error en un plan o en un programa.",
      },
    ],
    prerequisites: [
      "Saber que las personas construyen las máquinas y las computadoras.",
      "Seguir reglas sencillas de un juego.",
      "Reconocer una causa y su efecto: si hago esto, ocurre aquello.",
    ],
    misconceptions: [
      "Los robots pueden parecer humanos, pero no sienten como las personas.",
      "La IA no es magia: las personas diseñan instrucciones y usan ejemplos para que reconozca patrones.",
      "Encontrar un error no significa que algo esté roto para siempre: se puede probar otra solución.",
    ],
    discussionBefore: [
      "¿Han visto un robot? ¿Qué hacía? ¿Quién le dio las instrucciones?",
      "Si construyeran un robot para ayudarles, ¿qué tarea le darían?",
      "Cuando se equivocan en un dibujo, ¿cómo lo corrigen? ¿En qué se parece a depurar?",
    ],
    discussionAfter: [
      "¿Qué cosa increíble notaste mientras ayudabas a Gearbot?",
      "¿Qué pista te gustaría convertir en otro juego?",
      "Si Gearbot visitara tu clase, ¿qué te gustaría enseñarle?",
    ],
    turnAndTalk: [
      "Dile a tu pareja qué tarea podría hacer un robot en tu casa.",
      "Recuerda la partida y comparte con tu pareja qué estrategia usaste.",
    ],
    materials: [
      devices,
      "Opcional: un robot de juguete o imágenes de distintos robots para conversar.",
      "Opcional: papel y crayones para diseñar un robot.",
    ],
    pacingLabels: [
      "Calentamiento: ¿qué saben de los robots?",
      "Introducción: ¿cómo siguen instrucciones los robots?",
      platform,
      discussion,
      "Salida: dibujar un robot que ayude con una tarea",
    ],
  },

  "k2-stem-tank-trek": {
    title: "Tank Trek",
    instructions:
      "Armen una lista de movimientos para que Bolt llegue a la meta. Al girar, Bolt cambia de dirección; al avanzar, recorre una casilla.",
    setup:
      "Abran el primer laberinto y localicen a Bolt y la meta. Dejen espacio para trazar un camino con el dedo.",
    rephrase:
      "Digan: «Señala hacia dónde mira Bolt. ¿Qué movimiento quieres poner primero?»",
    whenStuck:
      "Antes de iniciar, hagan una pausa. Inviten al niño a señalar dónde cambió el rumbo, escoger un bloque y volver a iniciar por su cuenta.",
    objectives: ["Planificar una secuencia de movimientos y revisarla."],
    vocabulary: [
      {
        term: "Secuencia",
        definition: "Pasos que ocurren en orden.",
      },
      {
        term: "Giro",
        definition: "Cambio de dirección sin avanzar.",
      },
    ],
    prerequisites: ["Observar hacia dónde mira un personaje."],
    misconceptions: [
      "Un giro no lleva a Bolt a otra casilla; solo cambia su orientación.",
    ],
    materials: [
      "Un dispositivo por niño o pareja; una flecha de papel es opcional.",
    ],
    discussionBefore: ["¿Adónde podría llegar Bolt con un paso hacia delante?"],
    turnAndTalk: [
      "Traza tu plan para un compañero. ¿Dónde te gustaría detenerte a mirar?",
    ],
    discussionAfter: [
      "¿Qué descubriste hoy al darle instrucciones a Bolt que te pareció increíble?",
      "¿Qué parte del camino le mostrarías a un amigo?",
      "¿Qué otro camino te gustaría probar?",
    ],
    pacingLabels: [
      "Trazar un camino",
      "Crear y revisar el programa",
      "Compartir un recorrido",
    ],
  },
  "k2-stem-quantum-quest": {
    title: "Quantum Quest",
    instructions:
      "Lean o escuchen el reto espacial. Piensen en un número y elijan el objetivo que lo muestra.",
    setup:
      "Abran el primer sector. Preparen unas fichas o dejen espacio para contar con los dedos.",
    rephrase:
      "Digan: «Escuchemos el reto otra vez. Muéstrame el número que tienes en mente antes de elegir».",
    whenStuck:
      "Lean la consigna sin dar la respuesta. Ofrezcan fichas y tiempo para volver a intentarlo; dejen que el niño elija el siguiente objetivo.",
    objectives: [
      "Representar un problema numérico y elegir la respuesta correspondiente.",
    ],
    vocabulary: [
      {
        term: "Objetivo",
        definition: "Una opción en la pantalla del juego.",
      },
      {
        term: "Contar hacia delante",
        definition: "Empezar en un número y seguir contando.",
      },
    ],
    prerequisites: ["Contar un grupo pequeño y reconocer números escritos."],
    misconceptions: [
      "La velocidad del objetivo no indica la respuesta; el número se descubre con el reto.",
    ],
    materials: ["Un dispositivo; fichas o papel de borrador si se desea."],
    discussionBefore: ["¿Cómo te gusta llevar la cuenta?"],
    turnAndTalk: [
      "Muéstrale a un compañero cómo imaginaste el reto con dedos, marcas o fichas.",
    ],
    discussionAfter: [
      "¿Qué cosa increíble notaste hoy sobre los números en el espacio?",
      "¿De qué reto te gustaría hablar con alguien?",
      "¿Cómo sería un reto espacial inventado por ti?",
    ],
    pacingLabels: [
      "Explorar un problema numérico",
      "Jugar un sector y probar una estrategia",
      "Compartir un descubrimiento",
    ],
  },
  "k2-stem-maze-maps": {
    title: "Mapas y rutas inteligentes",
    instructions:
      "Avancen una casilla a la vez, recojan los orbes de ideas y lleguen a la bandera. Observen la ruta de la barredora. El marcador guarda el lugar al que regresan si los atrapa.",
    setup:
      "Busquen un orbe, el marcador del punto de control y la bandera de meta. Dejen que cada pareja los señale.",
    rephrase:
      "Digan: «Mira adónde va la barredora. ¿A qué casilla te gustaría ir ahora?»",
    whenStuck:
      "Si la barredora atrapa al niño, señalen los orbes que conservó. Invítenlo a trazar el siguiente paso desde el punto de control sin mover la ficha por él.",
    objectives: [
      "Usar una ruta que se repite para planificar el paso por un laberinto.",
    ],
    vocabulary: [
      {
        term: "Punto de control",
        definition: "Lugar guardado al que vuelves si te atrapan.",
      },
      {
        term: "Ruta",
        definition: "Camino de un lugar a otro.",
      },
    ],
    prerequisites: ["Avanzar una casilla en una dirección."],
    misconceptions: [
      "El marcador guarda un lugar; la barredora aún puede atrapar al jugador allí.",
    ],
    materials: [
      "Un dispositivo con el laberinto abierto; papel opcional para dibujar caminos.",
    ],
    discussionBefore: ["¿Qué lugares ves entre la salida y la bandera?"],
    turnAndTalk: [
      "Señala dónde esperarías y cuéntale a tu compañero qué estás observando.",
    ],
    discussionAfter: [
      "¿Qué cosa increíble notaste en la ruta de la barredora?",
      "¿Qué parte del laberinto le mostrarías a un amigo?",
      "¿Qué camino te gustaría probar otro día?",
    ],
    pacingLabels: [
      "Buscar los símbolos del mapa",
      "Observar y probar rutas",
      "Conversar sobre un camino",
    ],
  },
  "k2-stem-move-measure": {
    title: "Mueve, Mide y Mejora",
    instructions:
      "Prueben la carrera, el salto y el lanzamiento. Comparen las tres puntuaciones, elijan una prueba para repetir y observen ambos intentos.",
    setup:
      "Abran los controles. Practiquen presionar y soltar sin una marca que superar. Dejen dos espacios en un papel para anotar el antes y el después.",
    rephrase:
      "Digan: «Elige una prueba. ¿Qué pequeño cambio te gustaría hacer al repetirla?»",
    whenStuck:
      "Si cuesta acertar con el tiempo, recorran la zona objetivo con el dedo mientras el niño observa. Él decide cuándo presionar o soltar. Repetir la misma marca también permite comparar.",
    objectives: ["Comparar dos medidas y describir un cambio entre intentos."],
    vocabulary: [
      {
        term: "Reintento",
        definition: "Hacer una prueba otra vez.",
      },
      {
        term: "Comparar",
        definition: "Mirar dos resultados uno junto al otro.",
      },
    ],
    prerequisites: [
      "Reconocer cuándo un número es mayor, menor o igual a otro.",
    ],
    misconceptions: [
      "Un cambio puede dar una puntuación igual o menor; aun así se pueden comparar los intentos.",
    ],
    materials: ["Un dispositivo y, si se desea, papel para anotar dos marcas."],
    discussionBefore: [
      "¿Cómo te darías cuenta de que dos intentos salieron distintos?",
    ],
    turnAndTalk: [
      "Señala tu primera marca. ¿Qué te gustaría mantener igual al repetir?",
    ],
    discussionAfter: [
      "¿Qué descubriste que te pareció increíble al hacer dos veces una prueba?",
      "¿Qué movimiento se sintió distinto la segunda vez?",
      "¿Qué experimentarías si tuvieras otro turno?",
    ],
    pacingLabels: [
      "Explorar los controles",
      "Probar los eventos y repetir uno",
      "Comparar dos resultados",
    ],
  },
  "k2-stem-sky-shield": {
    title: "Escudo del Cielo",
    instructions:
      "Observen por qué carriles caen las luces. Busquen la parte que se repite y coloquen el escudo donde crean que caerá la siguiente luz.",
    setup:
      "Señalen los carriles y el escudo. Practiquen juntos un ritmo corto que se repita.",
    rephrase:
      "Digan: «Muéstrame la parte que viste otra vez. ¿Dónde podría caer la próxima luz?»",
    whenStuck:
      "Fuera de la pantalla, señalen despacio los carriles en el orden que notó el niño. Invítenlo a hacer una predicción y colocar su propio escudo.",
    objectives: [
      "Notar una secuencia que se repite y predecir el siguiente carril.",
    ],
    vocabulary: [
      {
        term: "Patrón",
        definition: "Una parte que se repite en orden.",
      },
      {
        term: "Predecir",
        definition: "Imaginar qué sigue a partir de lo observado.",
      },
    ],
    prerequisites: ["Seguir un orden breve de sonidos o lugares."],
    misconceptions: [
      "La última luz es solo una pista; la parte que se repite puede incluir varias luces.",
    ],
    materials: ["Un dispositivo; fichas opcionales para marcar carriles."],
    discussionBefore: [
      "¿Qué patrón podrías hacer con dos palmadas y un golpecito?",
    ],
    turnAndTalk: [
      "Marca el ritmo de las luces con el dedo. ¿Qué parte te gustaría observar otra vez?",
    ],
    discussionAfter: [
      "¿Qué cosa increíble notaste al ver caer las luces?",
      "¿Qué patrón te gustaría representar para un amigo?",
      "¿Qué patrón inventarías para el cielo?",
    ],
    pacingLabels: [
      "Crear un patrón",
      "Observar, predecir y colocar el escudo",
      "Compartir un patrón",
    ],
  },
  "k2-stem-fast-lane": {
    title: "Señales de Carril",
    instructions:
      "Miren las señales y elijan un carril para el carrito. Una marca de verificación indica paso libre; una cruz, paso cerrado; y una advertencia, que podría cerrarse. Cuando aparezca la vista previa, miren qué viene.",
    setup:
      "Busquen los tres carriles y sus símbolos. Nombren o señalen cada símbolo antes de empezar.",
    rephrase:
      "Digan: «Señala un carril que puedas usar ahora. ¿Qué te hace pensar la señal que viene?»",
    whenStuck:
      "Si hay demasiado que mirar, tapen la vista previa un momento. Dejen que el niño compare dos símbolos; luego destapen la vista previa y dejen que elija el carril.",
    objectives: ["Usar señales y una vista previa para elegir una ruta."],
    vocabulary: [
      {
        term: "Señal",
        definition: "Signo que da información sobre un carril.",
      },
      {
        term: "Precaución",
        definition: "Aviso de que un carril podría cerrarse.",
      },
    ],
    prerequisites: ["Relacionar un símbolo de la leyenda con el de un carril."],
    misconceptions: [
      "Una advertencia no significa que el carril ya esté cerrado. Un carril abierto ahora puede cambiar en el próximo turno.",
    ],
    materials: ["Un dispositivo; papel con los tres símbolos si se desea."],
    discussionBefore: [
      "¿Dónde has visto una señal que te ayudó a escoger un camino?",
    ],
    turnAndTalk: [
      "Señálale a un compañero un carril que estás considerando. ¿Qué te llamó la atención?",
    ],
    discussionAfter: [
      "¿Qué cosa increíble notaste al mirar lo que venía?",
      "¿Qué señal te gustaría diseñar de otra manera?",
      "¿En qué otro lugar ayudaría al carrito mirar hacia delante?",
    ],
    pacingLabels: [
      "Observar las señales",
      "Elegir carriles y anticipar cambios",
      "Compartir una decisión",
    ],
  },
  "k2-stem-qualify-tune-race": {
    title: "Prueba, Ajusta, Compite",
    instructions:
      "Conduzcan una primera carrera, elijan una mejora y vuelvan a conducir para comparar los resultados.",
    setup:
      "Abran los controles de dirección. Reserven un espacio en papel para cada carrera y dejen que la pareja decida quién conduce primero.",
    rephrase:
      "Digan: «¿Qué cosa te gustaría cambiar? Veamos qué pasa cuando vuelvas a conducir».",
    whenStuck:
      "Si la segunda carrera resulta difícil, señalen una parte que el niño quiera volver a ver. Invítenlo a contar o mostrar qué probaría; dejen que él conduzca y elija la mejora.",
    objectives: [
      "Cambiar una característica y comparar lo observado en dos carreras.",
    ],
    vocabulary: [
      {
        term: "Mejora",
        definition: "Cambio que puedes probar en el vehículo.",
      },
      {
        term: "Prueba",
        definition: "Intento que permite observar lo que sucede.",
      },
    ],
    prerequisites: ["Girar a la izquierda y a la derecha y notar un cambio."],
    misconceptions: [
      "Una mejora no garantiza una mejor marca; las decisiones al conducir también influyen.",
    ],
    materials: [
      "Un dispositivo y papel opcional para dibujar las dos carreras.",
    ],
    discussionBefore: [
      "¿En qué te gustaría fijarte durante la primera carrera, antes de cambiar algo?",
    ],
    turnAndTalk: [
      "Cuéntale o muéstrale a un compañero qué observarás en tu segunda carrera.",
    ],
    discussionAfter: [
      "¿Qué cosa increíble notaste al cambiar tu vehículo?",
      "¿Qué parte de las dos carreras le mostrarías a alguien?",
      "¿Qué te gustaría cambiar en otra carrera?",
    ],
    pacingLabels: [
      "Probar los controles y hacer una predicción",
      "Conducir, elegir una mejora y volver a conducir",
      "Comparar observaciones",
    ],
  },

  "k2-stem-track-maker": {
    title: "Constructor de pistas de Boost",
    instructions:
      "Coloquen piezas, prueben la pista y cambien una pieza después de observar la moto.",
    setup:
      "Abran el constructor y señalen una recta y una curva. Dejen espacio para trazar la ruta con el dedo.",
    rephrase:
      "Digan: «Crea una curva que quieras probar. ¿Qué pasa cuando llega la moto?»",
    whenStuck:
      "Inviten al niño a señalar dónde cambió el recorrido. Lean los nombres de las piezas si hace falta y dejen que el niño edite y vuelva a probar.",
    objectives: [
      "Diseñar y revisar una pista a partir de lo observado durante el recorrido.",
    ],
    vocabulary: [
      {
        term: "Curva",
        definition: "Parte del camino que cambia de dirección.",
      },
    ],
    prerequisites: ["Distinguir caminos rectos y curvos."],
    misconceptions: [
      "Si la moto se tambalea, da una pista sobre esa parte del recorrido; no hace falta empezar de cero.",
    ],
    materials: [
      "Un dispositivo por niño o pareja; papel opcional para dibujar una pista.",
    ],
    discussionBefore: ["¿Qué clase de recorrido te gustaría crear?"],
    turnAndTalk: [
      "Muéstrale a tu compañero un lugar que quieras observar al volver a probar.",
    ],
    discussionAfter: [
      "¿Qué cosa increíble notaste en tu pista?",
      "¿Qué curva le mostrarías a un amigo?",
      "¿Qué te gustaría cambiar para otro recorrido?",
    ],
    pacingLabels: [
      "Explorar las piezas",
      "Crear, probar y revisar",
      "Compartir una idea",
    ],
  },
  "k2-stem-great-work": {
    title: "La Gran Obra",
    instructions:
      "Construyan una máquina, ordenen sus instrucciones, pónganla en marcha y guarden una versión después de revisarla.",
    setup:
      "Abran el taller y busquen las piezas, las instrucciones y el control para iniciar.",
    rephrase:
      "Digan: «Señala la pieza que quieres mover. ¿Qué debería hacer primero?»",
    whenStuck:
      "Observen una sola pieza durante un paso. Dejen que el niño elija qué instrucción cambiar y que inicie la siguiente prueba.",
    objectives: [
      "Usar instrucciones ordenadas para probar y revisar una máquina.",
    ],
    vocabulary: [
      {
        term: "Instrucción",
        definition: "Una acción que le pides a la máquina.",
      },
    ],
    prerequisites: ["Reconocer qué ocurre primero y qué sigue."],
    misconceptions: [
      "La máquina sigue los pasos indicados aunque el resultado sorprenda.",
    ],
    materials: [
      "Un dispositivo con el taller abierto; flechas de papel opcionales.",
    ],
    discussionBefore: ["¿Qué te gustaría que hiciera tu máquina?"],
    turnAndTalk: [
      "Señala una instrucción y muéstrale a tu compañero qué notas en la siguiente prueba.",
    ],
    discussionAfter: [
      "¿Qué cosa increíble hizo hoy tu máquina?",
      "¿Qué versión te gustaría mostrar?",
      "¿Qué podría hacer de otra manera tu próxima máquina?",
    ],
    pacingLabels: [
      "Conocer las piezas",
      "Construir, probar y guardar una versión",
      "Conversar sobre un cambio",
    ],
  },
  "k2-stem-echo-avenue": {
    title: "Avenida del Eco",
    instructions:
      "Elijan sonidos y movimientos para dos artistas, reproduzcan el dúo y revisen algo que hayan oído o visto.",
    setup:
      "Abran el editor del dúo y ajusten el volumen. Se pueden seguir los movimientos si prefieren jugar en silencio.",
    rephrase:
      "Digan: «Muéstrame qué hará el primer artista. ¿Cuándo te gustaría que entrara el segundo?»",
    whenStuck:
      "Prueben primero con un artista y un pulso. Lean las opciones y dejen que el niño elija el siguiente sonido o movimiento.",
    objectives: [
      "Ordenar acciones en el tiempo y observar cómo un cambio afecta al dúo.",
    ],
    vocabulary: [
      {
        term: "Dúo",
        definition: "Una pieza que hacen dos artistas juntos.",
      },
    ],
    prerequisites: ["Seguir un ritmo breve señalando o dando golpecitos."],
    misconceptions: [
      "Los artistas no tienen que hacer lo mismo en cada pulso.",
    ],
    materials: [
      "Un dispositivo; volumen bajo o auriculares, según se prefiera.",
    ],
    discussionBefore: ["¿Qué podrían hacer juntos dos artistas?"],
    turnAndTalk: ["Marca cuándo entra cada artista. ¿Qué te gustaría cambiar?"],
    discussionAfter: [
      "¿Qué cosa increíble notaste en tu dúo?",
      "¿Qué momento te gustaría repetir?",
      "¿Cómo se vería o sonaría otro final?",
    ],
    pacingLabels: [
      "Probar un pulso",
      "Crear y revisar un dúo",
      "Compartir una parte favorita",
    ],
  },
  "k2-stem-waterworks": {
    title: "Taller de agua",
    instructions:
      "Construyan una ruta desde la fuente hasta un campo. Dejen correr el agua, observen adónde llega y revisen el canal.",
    setup:
      "Localicen la fuente, las herramientas de canal y campo y el botón para soltar el agua. Inviten al niño a trazar una ruta antes de construir.",
    rephrase:
      "Digan: «¿De dónde sale el agua? Muéstrame el camino que quieres que siga hasta tu campo».",
    whenStuck:
      "Sigan el agua hasta la última casilla mojada. Pregunten dónde quiere poner el niño la siguiente pieza y dejen que lo pruebe.",
    objectives: ["Diseñar y probar un canal que riegue un campo."],
    vocabulary: [
      {
        term: "Canal",
        definition: "Un camino por el que pasa el agua.",
      },
    ],
    prerequisites: ["Seguir una ruta entre casillas vecinas."],
    misconceptions: ["Colocar un campo no lo conecta por sí solo a la fuente."],
    materials: ["Un dispositivo; papel opcional para dibujar la ruta."],
    discussionBefore: ["¿Dónde pondrías un campo para que le llegara agua?"],
    turnAndTalk: [
      "Señala adónde va primero el agua. ¿Adónde te gustaría que fuera después?",
    ],
    discussionAfter: [
      "¿Qué cosa increíble notaste cuando fluyó el agua?",
      "¿Qué parte de tu canal le mostrarías a alguien?",
      "¿Qué otra ruta te gustaría probar?",
    ],
    pacingLabels: [
      "Buscar la fuente y el campo",
      "Construir, probar y cambiar un canal",
      "Compartir un descubrimiento",
    ],
  },
  "k2-stem-biome-buddy": {
    title: "Compañero de bioma",
    instructions:
      "Elijan un hábitat, creen una criatura y pónganla a prueba. Cambien un rasgo o su hábitat y revisen el resultado.",
    setup:
      "Abran el constructor y localicen los hábitats, las partes del cuerpo y el control para hacer una prueba.",
    rephrase:
      "Digan: «¿Qué cosa quieres cambiar? Veamos qué ocurre en este hábitat».",
    whenStuck:
      "Inviten al niño a señalar una parte y un resultado. Lean la explicación si lo desea y dejen que elija el siguiente cambio.",
    objectives: [
      "Comparar cómo cambia la adaptación de una criatura al modificar un rasgo o su entorno.",
    ],
    vocabulary: [
      {
        term: "Rasgo",
        definition:
          "Una característica de una criatura, como las aletas o las orejas.",
      },
    ],
    prerequisites: ["Notar una diferencia entre dos criaturas o dos hábitats."],
    misconceptions: [
      "No hay una criatura ideal para todos los hábitats; el resultado describe cómo se adapta.",
    ],
    materials: ["Un dispositivo; papel opcional para dibujar la criatura."],
    discussionBefore: [
      "¿Qué podría ayudar a una criatura a moverse por el agua?",
    ],
    turnAndTalk: ["Señala algo que quedó igual y algo que cambiaste."],
    discussionAfter: [
      "¿Qué cosa increíble notaste en tu criatura?",
      "¿De qué rasgo te gustaría hablar con alguien?",
      "¿Qué otro hábitat te gustaría probar?",
    ],
    pacingLabels: [
      "Elegir un hábitat",
      "Crear, probar y comparar",
      "Compartir una idea",
    ],
  },
};
