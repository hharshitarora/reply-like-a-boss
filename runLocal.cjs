// Register ts-node then import the TS test
require('ts-node').register({ transpileOnly: true });
require('./localTest.ts');