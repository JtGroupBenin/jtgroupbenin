import { auth } from '../lib/cms-oauth.mjs';
export default { fetch(request) { return auth(request); } };
