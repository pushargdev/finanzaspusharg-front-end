// Run: npm run test:vault. Checks the vault crypto round-trips and rejects a wrong password.
import assert from 'node:assert/strict';
import { createVaultMeta, unlockVault, seal, unseal, generatePassword } from '../src/lib/vaultCrypto.js';

const { meta, key } = await createVaultMeta('correct horse battery');
const blob = await seal(key, { name: 'AWS', password: 's3cret!' });
assert.ok(!JSON.stringify(blob).includes('s3cret'), 'ciphertext must not contain the plaintext');

const again = await unlockVault('correct horse battery', meta);
assert.deepEqual(await unseal(again, blob), { name: 'AWS', password: 's3cret!' });

await assert.rejects(() => unlockVault('wrong password', meta), 'wrong password must fail');
assert.equal(generatePassword(24).length, 24);
console.log('vault crypto: ok');
