// Selección curada de directores/as de fotografía para descubrir.
// El id de TMDB se resuelve por nombre en tiempo de ejecución (y queda en caché).
export const MASTERS: { name: string; country: string; note: string; essentials: string[] }[] = [
  {
    name: "Roger Deakins",
    country: "Reino Unido",
    note: "Luz naturalista y composiciones limpias; colaborador habitual de los hermanos Coen y de Denis Villeneuve. Ganó el Óscar por Blade Runner 2049 y 1917.",
    essentials: ["Fargo", "No Country for Old Men", "Sicario", "Blade Runner 2049", "1917"],
  },
  {
    name: "Emmanuel Lubezki",
    country: "México",
    note: "Cámara en movimiento, planos largos y luz natural. Ganó tres Óscar seguidos (Gravity, Birdman, The Revenant). Socio de Cuarón, Iñárritu y Malick.",
    essentials: ["Y tu mamá también", "Children of Men", "The Tree of Life", "Birdman", "The Revenant"],
  },
  {
    name: "Gabriel Figueroa",
    country: "México",
    note: "El gran pintor de la Época de Oro del cine mexicano: cielos dramáticos, nubes y contrastes. Trabajó con Emilio Fernández y Luis Buñuel.",
    essentials: ["María Candelaria", "Los olvidados", "Nazarín", "El ángel exterminador"],
  },
  {
    name: "Rodrigo Prieto",
    country: "México",
    note: "Camaleónico: cambia de textura y formato según la historia. De Amores perros a Scorsese y Barbie.",
    essentials: ["Amores perros", "Brokeback Mountain", "The Wolf of Wall Street", "Killers of the Flower Moon"],
  },
  {
    name: "Christopher Doyle",
    country: "Australia / Hong Kong",
    note: "Color saturado, cámara en mano y velocidades alteradas: la imagen de las películas de Wong Kar-wai.",
    essentials: ["Chungking Express", "Happy Together", "In the Mood for Love", "Hero"],
  },
  {
    name: "Vittorio Storaro",
    country: "Italia",
    note: "Teórico del color como lenguaje emocional. Tres Óscar: Apocalypse Now, Reds y The Last Emperor.",
    essentials: ["The Conformist", "Apocalypse Now", "The Last Emperor"],
  },
  {
    name: "Sven Nykvist",
    country: "Suecia",
    note: "Rostros y luz suave, casi espiritual. Construyó junto a Ingmar Bergman algunas de las imágenes más estudiadas del cine.",
    essentials: ["Persona", "Cries and Whispers", "Fanny and Alexander"],
  },
  {
    name: "Gordon Willis",
    country: "Estados Unidos",
    note: "Apodado “el príncipe de las tinieblas” por sus sombras profundas. Definió el look del cine estadounidense de los 70.",
    essentials: ["The Godfather", "All the President's Men", "Annie Hall", "Manhattan"],
  },
  {
    name: "Néstor Almendros",
    country: "España / Cuba",
    note: "Defensor de la luz natural y de la “hora mágica”. Ganó el Óscar por Days of Heaven; colaborador de Rohmer y Truffaut.",
    essentials: ["Days of Heaven", "My Night at Maud's", "Claire's Knee"],
  },
  {
    name: "Robby Müller",
    country: "Países Bajos",
    note: "Colores de carretera y luz de neón; el ojo de Wim Wenders, Jim Jarmusch y Lars von Trier.",
    essentials: ["Paris, Texas", "Down by Law", "Dead Man", "Breaking the Waves"],
  },
  {
    name: "Agnès Godard",
    country: "Francia",
    note: "Cuerpos, piel y textura. Colaboradora esencial de Claire Denis.",
    essentials: ["Beau Travail", "Trouble Every Day", "35 Shots of Rum"],
  },
  {
    name: "Hoyte van Hoytema",
    country: "Países Bajos / Suecia",
    note: "Gran formato (IMAX, 65 mm) con calidez humana. Ganó el Óscar por Oppenheimer.",
    essentials: ["Let the Right One In", "Her", "Interstellar", "Oppenheimer"],
  },
  {
    name: "Bradford Young",
    country: "Estados Unidos",
    note: "Imágenes oscuras, suaves y subexpuestas que se sienten íntimas. Primer afroamericano nominado al Óscar de fotografía.",
    essentials: ["Pariah", "Selma", "Arrival"],
  },
  {
    name: "Darius Khondji",
    country: "Irán / Francia",
    note: "Atmósferas densas y sucias, del thriller noventero a los Safdie.",
    essentials: ["Delicatessen", "Se7en", "Uncut Gems"],
  },
  {
    name: "Kazuo Miyagawa",
    country: "Japón",
    note: "Pionero de la cámara en movimiento y de filmar el sol a través del bosque. Trabajó con Kurosawa y Mizoguchi.",
    essentials: ["Rashomon", "Ugetsu", "Sansho the Bailiff", "Yojimbo"],
  },
  {
    name: "Greig Fraser",
    country: "Australia",
    note: "Siluetas, polvo y escala monumental. Ganó el Óscar por Dune.",
    essentials: ["Zero Dark Thirty", "The Batman", "Dune"],
  },
];
