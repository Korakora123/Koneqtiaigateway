#!/usr/bin/env node
// EXAMPLE — start the pre-created GPU machine for $PACK. Adapt to your rental provider's API and
// CHECK THE ENDPOINTS AGAINST ITS CURRENT DOCS (this sketch follows a RunPod-style REST API).
// Env: GPU_PROVIDER_API_KEY, GPU_PROVIDER_MACHINES='{"image":"<pod-id>","video":"<pod-id>",...}'
const machines = JSON.parse(process.env.GPU_PROVIDER_MACHINES ?? '{}');
const id = machines[process.env.PACK];
if (!id) { console.error(`no machine configured for pack ${process.env.PACK}`); process.exit(1); }
const res = await fetch(`https://rest.runpod.io/v1/pods/${id}/start`, {
  method: 'POST',
  headers: { authorization: `Bearer ${process.env.GPU_PROVIDER_API_KEY}` },
});
if (!res.ok) { console.error(`start failed: ${res.status} ${await res.text()}`); process.exit(1); }
console.log(id); // last line = provider ref, given back to the stop script
