interface Pin {
    pin: string;
    x: number;
}

export function detectPinColumns(pins: Pin[]) {
    if (pins.length === 0) return { left: [], right: [] };

    // Sort pins by x coordinate
    const sortedPins = [...pins].sort((a, b) => a.x - b.x);
    
    // Find the midpoint of x coordinates to split into left and right
    const minX = sortedPins[0].x;
    const maxX = sortedPins[sortedPins.length - 1].x;
    const midX = (minX + maxX) / 2;

    const left = sortedPins
        .filter(p => p.x <= midX)
        .map(p => p.pin);
        
    const right = sortedPins
        .filter(p => p.x > midX)
        .map(p => p.pin);

    return { left, right };
}
