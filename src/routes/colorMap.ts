function jetColorMap(t: number): [number, number, number] {
	t = Math.max(0, Math.min(1, t)); // Clamp to [0, 1]
	let r: number, g: number, b: number;

	if (t < 0.25) {
		r = 0;
		g = 4 * t;
		b = 1;
	} else if (t < 0.5) {
		r = 0;
		g = 1;
		b = 1 + 4 * (0.25 - t);
	} else if (t < 0.75) {
		r = 4 * (t - 0.5);
		g = 1;
		b = 0;
	} else {
		r = 1;
		g = 1 + 4 * (0.75 - t);
		b = 0;
	}

	// Clamp again in case of overshoot
	r = Math.max(0, Math.min(1, r));
	g = Math.max(0, Math.min(1, g));
	b = Math.max(0, Math.min(1, b));

	// return `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`;
	return [r, g, b];
}

export const colorMaps = {
	jet: jetColorMap
} satisfies Record<string, (t: number) => [number, number, number]>;

export type ColorMaps = keyof typeof colorMaps;
