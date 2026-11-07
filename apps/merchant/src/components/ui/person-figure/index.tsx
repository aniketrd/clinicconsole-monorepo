import React from 'react';
import Svg, { Path } from 'react-native-svg';

// Patient figures from Tabler Icons (outline: man, woman, mood-kid, old),
// MIT licence, Copyright (c) 2020-2024 Paweł Kuna. Paths copied from the
// approved screens in design/merchant-mobile so they match exactly.
const FIGURE_PATHS = {
  man: [
    'M10 16v5',
    'M14 16v5',
    'M9 9h6l-1 7h-4l-1 -7',
    'M5 11c1.333 -1.333 2.667 -2 4 -2',
    'M19 11c-1.333 -1.333 -2.667 -2 -4 -2',
    'M10 4a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
  ],
  woman: [
    'M10 16v5',
    'M14 16v5',
    'M8 16h8l-2 -7h-4l-2 7',
    'M5 11c1.667 -1.333 3.333 -2 5 -2',
    'M19 11c-1.667 -1.333 -3.333 -2 -5 -2',
    'M10 4a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
  ],
  child: [
    'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0',
    'M9 10l.01 0',
    'M15 10l.01 0',
    'M9.5 15a3.5 3.5 0 0 0 5 0',
    'M12 3a2 2 0 0 0 0 4',
  ],
  senior: [
    'M11 21l-1 -4l-2 -3v-6',
    'M5 14l-1 -3l4 -3l3 2l3 .5',
    'M7 4a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
    'M7 17l-2 4',
    'M16 21v-8.5a1.5 1.5 0 0 1 3 0v.5',
  ],
} as const;

type PatientGroup = keyof typeof FIGURE_PATHS;

type PersonFigureProps = {
  group: PatientGroup;
  size?: number;
  color?: string;
};

function PersonFigure({ group, size = 24, color = 'currentColor' }: PersonFigureProps) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {FIGURE_PATHS[group].map((d) => (
        <Path key={d} d={d} />
      ))}
    </Svg>
  );
}

export { PersonFigure, type PatientGroup };
