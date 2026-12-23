import { buildLand } from "./land";

const land = buildLand();
const { position, index, lonLat, coast, coastLonLat } = land;
self.postMessage(land, {
  transfer: [position.buffer, index.buffer, lonLat.buffer, coast.buffer, coastLonLat.buffer],
});
