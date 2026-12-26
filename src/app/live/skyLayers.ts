type Pen = CanvasRenderingContext2D;

class Layer {
  private canvas = document.createElement("canvas");
  private key: string | undefined;

  render(key: string, width: number, height: number, paint: (pen: Pen) => void) {
    if (key !== this.key) {
      this.key = undefined;
      this.canvas.width = width;
      this.canvas.height = height;
      const pen = this.canvas.getContext("2d");
      if (!pen) return;
      paint(pen);
      this.key = key;
    }
    return this.canvas;
  }

  dispose() {
    this.key = undefined;
    this.canvas.width = this.canvas.height = 0;
  }
}

export class SkyLayers {
  private disc = new Layer();
  private skyline = new Layer();

  moon(c: Pen, paint: (pen: Pen) => void) {
    const diameter = Math.ceil(Math.abs(c.getTransform().a) * 2);
    const image = this.disc.render(String(diameter), diameter, diameter, (pen) => {
      const r = diameter / 2;
      pen.setTransform(r, 0, 0, r, r, r);
      paint(pen);
    });
    if (image) c.drawImage(image, -1, -1, 2, 2);
    else paint(c);
  }

  horizon(c: Pen, city: string, w: number, base: number, ratio: number, paint: (pen: Pen) => void) {
    // Keep only the strip from above the highest spire to below the opaque foreground fade.
    const top = Math.floor((base - 120) * ratio);
    const height = Math.ceil((base + 110) * ratio) - top;
    const key = [city, w, base, ratio].join(":");
    const image = this.skyline.render(key, c.canvas.width, height, (pen) => {
      pen.setTransform(ratio, 0, 0, ratio, 0, -top);
      paint(pen);
    });
    if (!image) return paint(c);
    c.save();
    c.resetTransform();
    c.drawImage(image, 0, top);
    c.restore();
  }

  dispose() {
    this.disc.dispose();
    this.skyline.dispose();
  }
}
