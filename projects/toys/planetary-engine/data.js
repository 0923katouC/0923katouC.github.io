export async function getData() {
  const r = await fetch(new URL('./everest.bin', import.meta.url));
  if (!r.ok) throw Error('Everest data HTTP ' + r.status);
  return r.arrayBuffer();
}
