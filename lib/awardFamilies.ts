// Compartido entre servidor y cliente.
/** Familias de premios que mostramos, reconocidas por la etiqueta en inglés del premio. */
export const AWARD_FAMILIES: { family: string; emoji: string; test: RegExp }[] = [
  { family: "Óscar", emoji: "🏆", test: /^Academy Award/i },
  { family: "Globo de Oro", emoji: "🌐", test: /^Golden Globe/i },
  { family: "BAFTA", emoji: "🎭", test: /^BAFTA|British Academy Film Award/i },
  { family: "Cannes", emoji: "🌴", test: /Palme d'Or|Cannes|Grand Prix \(Cannes|Caméra d'Or|Jury Prize \(Cannes/i },
  { family: "Venecia", emoji: "🦁", test: /Golden Lion|Silver Lion|Venice|Volpi Cup/i },
  { family: "Berlín", emoji: "🐻", test: /Golden Bear|Silver Bear|Berlin/i },
  { family: "Goya", emoji: "🇪🇸", test: /^Goya Award/i },
  { family: "Ariel", emoji: "🇲🇽", test: /^Ariel Award/i },
  { family: "César", emoji: "🇫🇷", test: /^César Award/i },
  { family: "Independent Spirit", emoji: "✨", test: /^Independent Spirit/i },
];

export const awardEmoji = Object.fromEntries(AWARD_FAMILIES.map((a) => [a.family, a.emoji]));

