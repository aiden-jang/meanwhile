import { DataTexture, LinearFilter, RGBAFormat, UnsignedByteType } from "three";
import { rampPixels, type RampName } from "./ramp";

export function rampTexture(name: RampName): DataTexture {
  const data = rampPixels(name);
  const texture = new DataTexture(data, data.length / 4, 1, RGBAFormat, UnsignedByteType);
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
