// Verify this package's own RGBA8/filter-0 PNGs, not arbitrary user images.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { inflateSync } from 'node:zlib';
const base = new URL('./', import.meta.url);
const sha = b => createHash('sha256').update(b).digest('hex');
const read = file => fs.readFile(new URL(file, base));
const results = JSON.parse(await read('RESULTS.json'));
const provenance = JSON.parse(await read('KERNEL-PROVENANCE.json'));
assert.equal(sha(await read('lib/normal-worker.js')), provenance.sha256, 'Worker provenance');
function crc(b) {
  let c = 0xffffffff;
  for (const v of b) { c ^= v; for (let i = 0; i < 8; i++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; }
  return (c ^ 0xffffffff) >>> 0;
}
const inputs = new Map();
for (const row of results.files) {
  assert.match(row.file, /^(fixtures|outputs)\/[a-z0-9-]+\.png$/);
  const b = await read(row.file);
  assert.equal(sha(b), row.sha256, row.file + ' file SHA');
  assert.equal(b.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  let offset = 8, width, height, ended = false;
  const types = [], idat = [];
  while (offset < b.length) {
    assert.ok(offset + 12 <= b.length);
    const length = b.readUInt32BE(offset), type = b.toString('ascii', offset + 4, offset + 8);
    const end = offset + 8 + length;
    assert.ok(end + 4 <= b.length);
    assert.equal(crc(b.subarray(offset + 4, end)), b.readUInt32BE(end), row.file + ' CRC');
    const data = b.subarray(offset + 8, end);
    types.push(type);
    if (type === 'IHDR') {
      assert.equal(data.length, 13); width = data.readUInt32BE(0); height = data.readUInt32BE(4);
      assert.deepEqual([...data.subarray(8)], [8, 6, 0, 0, 0]);
    } else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') { assert.equal(length, 0); ended = true; }
    else assert.fail('Unexpected PNG metadata/chunk: ' + type);
    offset = end + 4;
    if (ended) break;
  }
  assert.deepEqual(types, ['IHDR', 'IDAT', 'IEND']);
  assert.ok(ended); assert.equal(offset, b.length);
  assert.equal(width, row.width); assert.equal(height, row.height);
  const raw = inflateSync(Buffer.concat(idat)), rgba = Buffer.alloc(width * height * 4);
  assert.equal(raw.length, height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    const start = y * (1 + width * 4); assert.equal(raw[start], 0);
    raw.copy(rgba, y * width * 4, start + 1, start + 1 + width * 4);
  }
  assert.equal(sha(rgba), row.rgbaSha256, row.file + ' decoded RGBA SHA');
  if (row.file.startsWith('fixtures/')) inputs.set(row.sha256, row);
  else {
    const input = inputs.get(row.inputSha256); assert.ok(input, 'Output source must precede output');
    assert.equal(width, input.width); assert.equal(height, input.height);
  }
}
assert.equal(results.files.length, 12);
assert.equal(inputs.size, 3);
console.log(JSON.stringify({ status: 'PASS', pngs: 12, inputs: 3, outputs: 9, checks: ['signature', 'CRC', 'no-metadata', 'inflate', 'dimensions', 'file-SHA256', 'RGBA-SHA256', 'input-output-link', 'Worker-SHA256'] }));
