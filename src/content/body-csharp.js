// Texter, exempel och övningar för spåret. Laddas först när spåret behövs.
import track from './csharp.js';
import extra from './csharp-extra.js';
import order from './csharp-order.js';
import tryIt from './try-it.js';
import practice from './csharp-practice.js';
import { trackBodies } from './assemble.js';

export default trackBodies(track, extra, order, tryIt, practice);
