'use strict';
// Build-time only. This SDK and API key are never shipped to the browser/APK.
const fs = require('node:fs/promises');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {TypecastClient} = require('@neosapience/typecast-js');
const ROOT = path.resolve(__dirname, '..');
const ATTRIBUTION = Object.freeze({source: 'api-page', generatedBy: 'codex'});
const SETTINGS = Object.freeze({model: 'ssfm-v31', language: 'kor', output: {audio_format: 'mp3', audio_tempo: 1}});
const sha256 = data => createHash('sha256').update(data).digest('hex');
const requestFor = (card, voice) => ({...SETTINGS, voice_id: voice, text: card.korean});
const fingerprint = request => sha256(JSON.stringify(request));
async function readManifest(folder) {
  try {
    const value = JSON.parse(await fs.readFile(path.join(folder, 'manifest.json'), 'utf8'));
    if (value.schema !== 1 || !value.clips || typeof value.clips !== 'object' || Array.isArray(value.clips)) throw Error('Invalid audio manifest');
    return value;
  } catch (e) { if (e.code === 'ENOENT') return {schema: 1, clips: {}}; throw e; }
}
async function generate({client, cards, voice, folder, report = console.log}) {
  if (!/^(tc|uc)_[a-zA-Z0-9_-]+$/.test(voice || '')) throw Error('Set TYPECAST_VOICE_ID to a selected Typecast voice ID.');
  const detail = await client.getVoiceV3(voice);
  if (!detail.models?.some(m => m.version === SETTINGS.model)) throw Error('Selected voice does not support ssfm-v31.');
  await fs.mkdir(folder, {recursive: true});
  const manifest = await readManifest(folder);
  let created = 0;
  for (const card of cards) {
    if (!/^exp_\d+$/.test(card.id) || typeof card.korean !== 'string' || !card.korean.trim()) throw Error('Invalid card');
    const request = requestFor(card, voice), signature = fingerprint(request);
    const file = `${card.id}-${signature.slice(0, 16)}.mp3`;
    const old = manifest.clips[card.id];
    if (old?.signature === signature && old.file === file) {
      try { if (sha256(await fs.readFile(path.join(folder, file))) === old.sha256) { report(`Cached ${card.id}`); continue; } } catch (e) { if (e.code !== 'ENOENT') throw e; }
    }
    const audio = await client.textToSpeech(request);
    const data = Buffer.from(audio.audioData);
    if (data.length < 4 || !(data.subarray(0, 3).toString() === 'ID3' || (data[0] === 255 && (data[1] & 224) === 224))) throw Error('Typecast did not return valid MP3 audio.');
    const destination = path.join(folder, file);
    await fs.writeFile(destination + '.tmp', data);
    await fs.rename(destination + '.tmp', destination);
    manifest.clips[card.id] = {file, text: card.korean, voice_id: voice, model: SETTINGS.model, language: 'kor', signature, sha256: sha256(data), source: ATTRIBUTION.source, generated_by: ATTRIBUTION.generatedBy};
    await fs.writeFile(path.join(folder, 'manifest.json.tmp'), JSON.stringify(manifest, null, 2) + '\n');
    await fs.rename(path.join(folder, 'manifest.json.tmp'), path.join(folder, 'manifest.json'));
    created++; report(`Generated ${card.id}`);
  }
  return created;
}
// Resolve the explicitly selected name; never substitute a recommended voice.
async function resolveVoice(client, name, explicitId) {
  const normalize = value => String(value || '').normalize('NFC').trim();
  const matches = voice => [voice.voice_name?.kor, voice.voice_name?.eng, typeof voice.voice_name === 'string' ? voice.voice_name : ''].some(value => normalize(value) === normalize(name));
  if (explicitId) {
    const voice = await client.getVoiceV3(explicitId);
    if (!matches(voice)) throw Error(`TYPECAST_VOICE_ID does not match the selected voice (${name}).`);
    return voice.voice_id;
  }
  const matchesByName = (await client.getVoicesV3()).filter(matches);
  if (matchesByName.length !== 1) throw Error(`Expected one API voice named ${name}; found ${matchesByName.length}. Confirm its API voice ID. No audio was generated.`);
  return matchesByName[0].voice_id;
}
async function main() {
  const [command, argument] = process.argv.slice(2);
  if (!['voices', 'sample', 'generate'].includes(command)) throw Error('Usage: npm run audio:typecast -- voices "voice description" | sample exp_001 | generate');
  if (!process.env.TYPECAST_API_KEY?.trim()) throw Error('Set TYPECAST_API_KEY locally. Never paste it into source code or chat.');
  const client = new TypecastClient({apiKey: process.env.TYPECAST_API_KEY.trim(), ...ATTRIBUTION});
  if (command === 'voices') {
    if (!argument?.trim()) throw Error('Provide the desired voice style.');
    for (const candidate of await client.recommendVoices(argument, 3)) {
      const v = await client.getVoiceV3(candidate.voice_id);
      console.log(JSON.stringify({voice_id: v.voice_id, name: v.voice_name, gender: v.gender, age: v.age, models: v.models, use_cases: v.use_cases}));
    }
    console.log('Preview Korean speech before choosing; voice metadata does not verify language/accent.');
    return;
  }
  const catalog = JSON.parse(await fs.readFile(path.join(ROOT, 'prototype/content/catalog.json'), 'utf8'));
  const cards = command === 'sample' ? catalog.cards.filter(c => c.id === (argument || 'exp_001')) : catalog.cards;
  if (!cards.length) throw Error('Unknown sample expression ID.');
  const folder = path.join(ROOT, command === 'sample' ? 'output/typecast-samples' : 'prototype/assets/typecast');
  const selection = JSON.parse(await fs.readFile(path.join(__dirname, 'typecast-voice.json'), 'utf8'));
  const voice = await resolveVoice(client, selection.name, process.env.TYPECAST_VOICE_ID);
  const count = await generate({client, cards, voice, folder});
  console.log(`${count} new clips. ${command === 'sample' ? 'Preview the sample before generating the full catalog.' : 'Run npm run android:sync to bundle the clips.'}`);
}
if (require.main === module) main().catch(e => {
  // Do not print SDK objects, request headers, or response bodies containing credentials.
  const status = Number(e.statusCode || e.status);
  const help = {401:'Check the API key.',402:'Insufficient API credits.',403:'Check API key type and API account access.',429:'Rate limited; retry later.'};
  console.error(Number.isInteger(status) && status >= 400 ? `Typecast HTTP ${status}. ${help[status] || 'Check the API console.'}` : e.constructor === Error ? e.message : 'Typecast request failed. Check connectivity and API configuration.');
  process.exitCode = 1;
});
module.exports = {generate, resolveVoice, ATTRIBUTION, SETTINGS};
