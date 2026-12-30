import { callback } from '../lib/cms-oauth.mjs';
export default { fetch(request) { return callback(request); } };
