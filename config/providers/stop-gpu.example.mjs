#!/usr/bin/env node
// EXAMPLE — stop the GPU machine (keeps its /models volume). Check against the provider's docs.
const id = process.env.PROVIDER_REF;
if (!id) process.exit(0);
const res = await fetch(`https://rest.runpod.io/v1/pods/${id}/stop`, {
  method: 'POST',
  headers: { authorization: `Bearer ${process.env.GPU_PROVIDER_API_KEY}` },
});
if (!res.ok) { console.error(`stop failed: ${res.status} ${await res.text()}`); process.exit(1); }
