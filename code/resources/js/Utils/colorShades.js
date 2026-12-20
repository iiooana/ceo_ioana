export const DEFAULT_BASE_COLOR = '#4f46e5';

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

function srgbToLinear(channel) {
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function linearToSrgb(channel) {
    return channel <= 0.0031308 ? channel * 12.92 : 1.055 * channel ** (1 / 2.4) - 0.055;
}

export function normalizeHex(value) {
    const raw = String(value ?? '').trim().replace(/^#/, '');

    const expanded = raw.length === 3
        ? raw.split('').map((character) => character + character).join('')
        : raw;

    return /^[0-9a-f]{6}$/i.test(expanded) ? `#${expanded.toLowerCase()}` : null;
}

function hexToRgb(hex) {
    const value = hex.replace('#', '');

    return [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16) / 255);
}

function rgbToHex(channels) {
    return '#' + channels
        .map((channel) => Math.round(clamp(channel, 0, 1) * 255).toString(16).padStart(2, '0'))
        .join('');
}

function rgbToOklch([red, green, blue]) {
    const r = srgbToLinear(red);
    const g = srgbToLinear(green);
    const b = srgbToLinear(blue);

    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

    const lightness = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
    const a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
    const bAxis = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;

    return {
        lightness,
        chroma: Math.sqrt(a * a + bAxis * bAxis),
        hue: Math.atan2(bAxis, a),
    };
}

function oklchToRgb({lightness, chroma, hue}) {
    const a = chroma * Math.cos(hue);
    const b = chroma * Math.sin(hue);

    const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (lightness - 0.0894841775 * a - 1.2914855480 * b) ** 3;

    return [
        linearToSrgb(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
        linearToSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
        linearToSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s),
    ];
}

function toDisplayableHex(color) {
    let chroma = color.chroma;
    let channels = oklchToRgb(color);

    const fits = () => channels.every((channel) => channel >= -0.0005 && channel <= 1.0005);

    for (let attempt = 0; attempt < 24 && !fits(); attempt++) {
        chroma *= 0.92;
        channels = oklchToRgb({...color, chroma});
    }

    return rgbToHex(channels);
}

function lerp(from, to, amount) {
    return from + (to - from) * amount;
}

export function colorScale(baseColor, count) {
    const hex = normalizeHex(baseColor) ?? DEFAULT_BASE_COLOR;

    if (count <= 0) {
        return [];
    }

    if (count === 1) {
        return [hex];
    }

    const base = rgbToOklch(hexToRgb(hex));
    const goesLighter = base.lightness <= 0.62;

    const endLightness = goesLighter
        ? clamp(base.lightness + 0.42, 0, 0.93)
        : clamp(base.lightness - 0.42, 0.22, 1);

    const endChroma = goesLighter ? 0.45 : 0.7;

    return Array.from({length: count}, (item, index) => {
        const amount = index / (count - 1);

        return toDisplayableHex({
            lightness: lerp(base.lightness, endLightness, amount),
            chroma: base.chroma * lerp(1, endChroma, amount),
            hue: base.hue,
        });
    });
}

export function readableTextOn(hex) {
    const normalized = normalizeHex(hex);

    if (!normalized) {
        return '#111827';
    }

    return rgbToOklch(hexToRgb(normalized)).lightness > 0.68 ? '#111827' : '#ffffff';
}
