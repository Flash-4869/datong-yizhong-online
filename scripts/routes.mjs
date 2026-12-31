import {verifyRoutes} from '../model/route-cache.mjs';
const args=process.argv.slice(2);
if(args.length&&args.join(' ')!=='--write')throw Error('Expected no arguments or --write');
console.log(JSON.stringify(verifyRoutes(args.length===1),null,2));
