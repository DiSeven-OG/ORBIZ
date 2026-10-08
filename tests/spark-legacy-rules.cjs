'use strict';
(async()=>{await require('./rules.cjs')();await require('./rules-integration.cjs')();})().catch(e=>{console.error(e.stack);process.exitCode=1;});
