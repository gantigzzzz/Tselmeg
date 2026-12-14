import { NAME } from "../config";
import type { SceneFactory } from "./types";
import { createFlowers } from "./flowers";
import { createSunflower } from "./sunflower";
import { createTree } from "./tree";
import { createHeart } from "./heart";
import { createMatrix } from "./matrix";
import { createPetalRain } from "./ambient";

export interface SceneDef {
  id: string;
  title: string;
  file: string;
  caption: string;
  code: string;
  factory: SceneFactory;
  kind?: "letter";
}

export const SCENES: SceneDef[] = [
  {
    id: "bloom",
    title: "Bouquet",
    file: "bloom.js",
    caption: `A bouquet that grew just for you, ${NAME}`,
    factory: createFlowers,
    code: `// bloom.js — flowers for ${NAME}
const bouquet = [];

for (let i = 0; i < 7; i++) {
  bouquet.push({
    stem: grow(i * 0.3),
    petals: 9 - (i % 3),
    color: pick(pink, rose, lilac),
    bloom: easeOutBack,
  });
}

function draw(t) {
  sky.fill(dusk);
  bouquet.forEach(f => f.bloom(t));
}

draw(now);`,
  },
  {
    id: "golden",
    title: "Golden spiral",
    file: "golden.js",
    caption: "Nature's favourite angle: 137.5°",
    factory: createSunflower,
    code: `// golden.js — nature's secret
const GOLDEN = 137.508; // degrees

for (let i = 0; i < 1300; i++) {
  const angle = i * GOLDEN;
  const r = Math.sqrt(i) * spread;

  dot(
    cx + r * Math.cos(angle),
    cy + r * Math.sin(angle),
    gold.mix(pink, i / 1300)
  );
}

// tiny drift = living flower
GOLDEN += 0.0005 * sin(time);`,
  },
  {
    id: "tree",
    title: "Code tree",
    file: "tree.js",
    caption: "A tree made of code, lit up for you",
    factory: createTree,
    code: `// tree.js
const glyphs = "{ } < > / ; = 0 1";

for (let row = 0; row < 30; row++) {
  const half = tier(row) * spread;

  for (let x = -half; x <= half; x++) {
    plant(pickOne(glyphs), x, row, green);
  }
}

lights.twinkle(60, [red, gold, ice]);
star.shine({ on: "top" });
snow.fall(95);

wrap(gifts, "ribbon");`,
  },
  {
    id: "heart",
    title: "Heart",
    file: "heart.js",
    caption: `Made with ♥ for ${NAME}`,
    factory: createHeart,
    code: `// heart.js
const heart = (t) => ({
  x: 16 * Math.sin(t) ** 3,
  y: 13 * Math.cos(t)
   - 5 * Math.cos(2 * t)
   - 2 * Math.cos(3 * t)
   - Math.cos(4 * t),
});

const dust = particles(2000);

dust.form(heart).beat();
dust.morph("${NAME}");`,
  },
  {
    id: "rain",
    title: "Code rain",
    file: "rain.js",
    caption: `${NAME}.exe has entered the matrix`,
    factory: createMatrix,
    code: `// rain.js — wake up, ${NAME}...
const glyphs = "01{}[]<>/;=+*#";

columns.forEach((col) => {
  col.speed = random(7, 24);
  col.drop(glyphs, pink);
});

reveal("${NAME.toUpperCase()}", {
  from: rain,
  color: "#ff8cc6",
});`,
  },
  {
    id: "letter",
    title: "For you",
    file: "final.js",
    caption: "The best part of this project is you",
    factory: createPetalRain,
    kind: "letter",
    code: `// final.js
const ${NAME.toLowerCase()} = {
  smile: Infinity,
  kindness: "100%",
  bugs: 0,
};

if (${NAME.toLowerCase()}.exists) {
  world.shine();
}

send(gift, ${NAME.toLowerCase()}); // ♥`,
  },
];
