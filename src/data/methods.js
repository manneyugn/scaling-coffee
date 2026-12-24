// The main ways to pour, compared. Each links to starter recipes that use it.
export const METHODS = [
  {
    key: "long", name: "Bloom, then long pours",
    how: "Wet the coffee, wait 30 to 45 seconds, then add the rest in one to three long pours.",
    why: "Few steps to remember, and the cone stays full of water. A swirl or stir evens out the bed, because there are fewer pours to do it.",
    recipes: ["v60-hoffmann-two-hot", "v60-rao-hot", "chemex-ozone-hot", "wave-155-hot"],
  },
  {
    key: "pulse", name: "Small pulses",
    how: "Split the water into four or five small pours, letting the bed nearly drain between them.",
    why: "Each pour stirs the bed, so many of these recipes skip the spoon. In the 4:6 method, the first 40% of the water sets sweetness against acidity and the last 60% sets strength.",
    recipes: ["v60-46-hot", "v60-winton-hot", "v60-hoffmann-one-hot", "v60-hohlmann-hot", "origami-cone-hot", "origami-wave-hot"],
  },
  {
    key: "single", name: "One pour",
    how: "Add all the water at once and let it drain.",
    why: "Nothing to time, so grind size does the work. The Mugen drains slowly on purpose to make this possible.",
    recipes: ["mugen-one-hot"],
  },
  {
    key: "centre", name: "Centre pour, or osmotic flow",
    how: "After the bloom, pour a thin stream onto one spot in the centre. Keep the dome of grounds standing and never pour on the paper.",
    why: "As little disturbance as possible. It suits medium to dark roasts and strong ratios, and it needs a steady hand.",
    recipes: ["cafec-osmotic-hot"],
  },
  {
    key: "circle", name: "Circle, then centre",
    how: "Start each pour in circles to wet everything, then finish it in the centre.",
    why: "The circles reach the edges, and the centre pour pushes water through the deepest part of the bed. The Wave 155 recipe pours this way too.",
    recipes: ["april-base-hot"],
  },
  {
    key: "hybrid", name: "Drip and steep",
    how: "Use a brewer with a valve. Leave it open to drip, close it to steep, then open it to drain.",
    why: "Steeping is more forgiving of uneven pouring. Kasuya's version steeps in cooler water, for a softer finish.",
    recipes: ["switch-hybrid-hot", "switch-kurasu-iced"],
  },
  {
    key: "immersion", name: "Steep",
    how: "Put all the coffee and water together, wait, then press or drain.",
    why: "Every ground gets the same time in the water, so your pouring hardly matters. This is how the AeroPress, French press, Clever, siphon and cold brew work.",
    recipes: ["aeropress-hoffmann-aeropress"],
  },
  {
    key: "phin", name: "Phin drip",
    how: "Bloom with a splash of boiling water, fill the phin, put the lid on and wait about five minutes.",
    why: "The slow drip through a metal filter makes a small, strong cup, built to stand up to condensed milk and ice.",
    recipes: ["phin-ca-phe-phin-nguyen", "phin-ca-phe-sua-da-saveur"],
  },
  {
    key: "stepdown", name: "Cooler last pour",
    how: "Start with very hot water and finish with water at about 80 °C, poured gently.",
    why: "Hot water early does most of the extracting. The cool, gentle finish aims to avoid harshness.",
    recipes: ["solo-peng-hot"],
  },
  {
    key: "ice", name: "Brew over ice",
    how: "Swap a quarter to half of the water for ice, then brew hot and strong and chill it at once.",
    why: "Less hot water touches the coffee, so grind a little finer than you would for a hot cup.",
    recipes: ["v60-flash-iced", "v60-hoffmann-iced", "origami-kurasu-iced", "wave-iced", "mugen-one-iced"],
  },
];

export const LEVERS = [
  {
    name: "Bloom",
    text: "Twice the coffee weight in water is the usual amount, and some brewers use three or four times. Swirl or stir? Barista Hustle's tests favoured stirring, while James Hoffmann prefers a swirl.",
    source: { label: "Perfect Daily Grind", url: "https://perfectdailygrind.com/2025/09/swirl-or-stir-coffee-bloom-best-practices/" },
  },
  {
    name: "Agitation",
    text: "Some movement spreads water evenly and raises extraction. Too much sends fine particles into the paper, which clogs it and can turn the cup bitter.",
    source: { label: "Perfect Daily Grind", url: "https://perfectdailygrind.com/2025/09/swirl-or-stir-coffee-bloom-best-practices/" },
  },
  {
    name: "Pour height",
    text: "A 2025 University of Pennsylvania study got stronger coffee by pouring from higher up, as long as the stream stayed unbroken. Stronger is not always tastier, and the study did not test bloom time or pour pattern.",
    source: { label: "StudyFinds, on Physics of Fluids", url: "https://studyfinds.com/pour-over-coffee-perfect-cup/" },
  },
  {
    name: "Grind",
    text: "Change this first, in small steps. Sour or thin, go finer. Bitter or drying, go coarser.",
    source: { label: "Ozone Coffee", url: "https://ozonecoffee.co.uk/pages/kalita-wave-brew-guide" },
  },
];

// Starters listed above keep their method. Anything else, including recipes you
// add, is sorted by its brewer and how many pours it has.
export function methodOf(recipe) {
  const listed = METHODS.find((m) => m.recipes.includes(recipe.id));
  return listed ?? METHODS.find((m) => m.key === guess(recipe));
}

function guess({ brewer, temp, ice, steps }) {
  const b = brewer.toLowerCase();
  if (/phin/.test(b)) return "phin";
  if (temp === "iced" && ice > 0) return "ice";
  if (/switch|gina/.test(b)) return "hybrid";
  if (/aeropress|press|clever|siphon|cold brew/.test(b)) return "immersion";
  const pours = steps.filter((s) => s.water > 0).length;
  if (pours === 1) return "single";
  return pours > 3 ? "pulse" : "long";
}