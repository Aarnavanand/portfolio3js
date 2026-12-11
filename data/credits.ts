export type Credit = {
  name: string;
  author: string;
  license: string;
  url: string;
};

// All models below are license-clean stand-ins already present in /public/models.
// When you download the dedicated NASA models listed in the step notes, add a
// credit entry for each and update the slot's `url` in Spacecraft.tsx.
export const modelCredits: Credit[] = [
  {
    name: 'Astronaut',
    author: 'Quaternius',
    license: 'CC0',
    url: 'https://poly.pizza/m/3hC2i0CTuO',
  },
  {
    name: 'Satellite dish (hero satellite & Voyager stand-in)',
    author: 'Quaternius',
    license: 'CC0',
    url: 'https://poly.pizza/m/9S7PkcWJQ2F',
  },
  {
    name: 'Structure (lunar orbiter stand-in)',
    author: 'Quaternius',
    license: 'CC0',
    url: 'https://poly.pizza/m/AtD9HzJfX6m',
  },
  {
    name: 'Speeder craft (Juno stand-in)',
    author: 'Quaternius',
    license: 'CC0',
    url: 'https://poly.pizza/m/bqYbW8ZQHSm',
  },
  {
    name: 'Rover (ISS stand-in)',
    author: 'Quaternius',
    license: 'CC0',
    url: 'https://poly.pizza/m/5s6P8Zbcq0M',
  },
  {
    name: 'Meteor & rocks (asteroid field)',
    author: 'Quaternius',
    license: 'CC0',
    url: 'https://poly.pizza/m/cwBKKc29R8p',
  },
];

export const textureCredits: Credit[] = [
  {
    name: 'Earth day map, clouds, Mars, Jupiter, Milky Way, Moon color & displacement',
    author: 'NASA (Blue Marble / LRO / Viking / Cassini via three.js example assets)',
    license: 'Public domain',
    url: 'https://github.com/mrdoob/three.js/tree/dev/examples/textures/planets',
  },
  {
    name: 'Earth night lights',
    author: 'NASA Earth Observatory / three.js example assets',
    license: 'Public domain',
    url: 'https://github.com/mrdoob/three.js/tree/dev/examples/textures/planets',
  },
  {
    name: 'Earth normal & roughness maps',
    author: 'Derived from NASA Blue Marble imagery',
    license: 'Public domain',
    url: 'https://github.com/mrdoob/three.js/tree/dev/examples/textures/planets',
  },
];
