"""Extract reviewable visual estimates from the full-width FM post-match screen."""
import json
from statistics import median

from PIL import Image


def distance(a, b):
    return max(abs(x - y) for x, y in zip(a, b))


def dominant(image, box, threshold, minimum):
    colors = image.crop(box).getcolors(100000) or []
    count, rgb = max(((n, c) for n, c in colors if max(c) >= threshold), default=(0, None))
    return rgb if count >= minimum else None


def trace(px, color):
    # Keep horizontal runs only. Vertical edges, labels and markers are not samples.
    points = []
    for x in range(1458, 1811, 2):
        ys = [y for y in range(838, 1079) if distance(px[x, y], color) <= 23]
        if not 1 <= len(ys) <= 6:
            continue
        y = round(median(ys))
        if points and y >= points[-1][1] - 2:
            continue
        if sum(distance(px[x + dx, y], color) <= 28 for dx in range(5)) >= 3:
            points.append((x, y))
    if len(points) < 2 or points[0][0] > 1550:
        return None
    return [[round((x - 1457) / 356, 4), round((1077 - y) / 239, 4)] for x, y in points]


def markers(image):
    # Bright football icons inside the graph, excluding the legend and axes.
    pixels = {(x, y) for x in range(1461, 1812) for y in range(840, 1059)
              if min(image[x, y]) > 195}
    centers = []
    while pixels:
        todo = [pixels.pop()]
        group = []
        while todo:
            x, y = todo.pop()
            group.append((x, y))
            for dx in range(-2, 3):
                for dy in range(-2, 3):
                    point = (x + dx, y + dy)
                    if point in pixels:
                        pixels.remove(point)
                        todo.append(point)
        xs, ys = zip(*group)
        if 7 <= max(xs) - min(xs) <= 17 and 7 <= max(ys) - min(ys) <= 17:
            centers.append([round((median(xs) - 1457) / 356, 4),
                            round((1077 - median(ys)) / 239, 4)])
    return sorted(centers)


def extract(image):
    result = {"reviewRequired": True, "warnings": []}
    warnings = result["warnings"]
    if image.width < 1450 or abs(image.width / image.height - 2347 / 1163) > .05:
        warnings.append("Unsupported dimensions. Read charts manually.")
        return result
    screen = image.convert("RGB").resize((2347, 1163), Image.Resampling.BILINEAR)
    px = screen.load()
    colors = [dominant(screen, box, 85, 250) for box in
              [(550, 345, 750, 595), (756, 345, 885, 595)]]
    if not all(colors) or distance(*colors) < 48 or any(
            distance(px[x, y], (48, 50, 58)) > 20 for x, y in
            [(510, 1000), (600, 1018), (1510, 855), (1750, 850)]):
        warnings.append("Chart layout or team colours unclear. Check manually.")
        return result
    kits = {}
    for side, offset in [("home", 0), ("away", 1877)]:
        fields = {}
        for name, box, threshold, minimum in [
                ("primary", (40, 330, 430, 770), 90, 400),
                ("keeper", (216, 796, 266, 833), 80, 35)]:
            x, y, right, bottom = box
            rgb = dominant(screen, (x + offset, y, right + offset, bottom), threshold, minimum)
            if rgb:
                fields[name] = "#%02X%02X%02X" % rgb
            else:
                warnings.append(f"Check {side} {name} manually.")
        if fields:
            kits[side] = fields
    result["shirtColors"] = kits
    bars = []
    for index in range(18):
        x = round(514 + index * 22.87)
        heights = []
        for color, base, direction in [(colors[0], 925, -1), (colors[1], 938, 1)]:
            heights.append(sum(any(distance(px[x + dx, base + direction * i], color) < 36
                                   for dx in (-2, 0, 2)) for i in range(110)))
        bars.append(heights[0] - heights[1] if bool(heights[0]) != bool(heights[1]) else None)
    if None in bars:
        warnings.append("Unclear momentum columns are null, not zero.")
    result["momentum"] = [round(v / 110, 4) if v is not None else None for v in bars]
    result["xgPlot"] = dict(zip(("home", "away"), [trace(px, c) for c in colors]))
    if not all(result["xgPlot"].values()):
        warnings.append("Incomplete xG traces. Check manually.")
    result["goalIcons"] = markers(px)
    return result


def write_chart_review(image, path):
    with open(path, "w", encoding="utf-8") as output:
        json.dump(extract(image), output, indent=2)
        output.write("\n")
