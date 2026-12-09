// Figurer som pratar med sina egna repliker (Carl 2026-12-07: «går det att få dem att prata med texterna som sägs?»,
// «tänk på att alla scener ska ha alla olika gubbar»). Lokalt i ComfyUI (port 8188, headless):
//   1. Z-Image Turbo ritar figuren i sin miljö – samma fasta beskrivning av personen i varje scen (FIGURER)
//   2. LTX-2 19B (ljud + bild i samma modell) animerar bilden med repliken som ljud: läpparna följer rösten.
//      Ljudet hålls fast (brusmask 0) så att bara bilden genereras. Steg 1 i halv upplösning, steg 2 uppskalat ×2.
//   3. Repliken i spelets radioljud (audio/vr) läggs på, sedan brus.mjs-liknande found-footage (tools/film/brus.mjs)
//   node tools/film/prata.mjs [klipp …] [--bara bild|video] [--seed N]   → tools/out/prata/<klipp>.png, <klipp>-ra.mp4
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { execFileSync } from 'child_process';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const UT = path.join(ROOT, 'tools', 'out', 'prata'); fs.mkdirSync(UT, { recursive: true });
const HOST = 'http://127.0.0.1:8188', INPUT = 'D:/Egen AI/ComfyUi Resources/input';
export const STIL = 'anime style, 2000s TV anime screenshot, cel shading, clean ink lines, flat shadows, detailed background art, muted colors, cinematic';
// Besättningen – egna figurer. Samma text i varje scen, så att personen ser likadan ut överallt.
export const FIGURER = {
  TYZ: 'Tyler, a 24 year old American man with short messy dark-blond hair, light stubble, freckles, friendly round face, a grey hoodie with the sleeves pushed up and a black gaming headset with a boom microphone',
  JUN: 'Jun, a 22 year old Korean-American young man with straight black hair in a bowl cut, thin black rectangular glasses, a plain navy blue zip-up flight jacket with a small round orange mission patch reading HALCYON over a white t-shirt, serious focused face',
  THEO: 'Theo, a 34 year old Irish-American man with curly ginger hair, a short ginger beard, round wire glasses, a mustard yellow knitted sweater, large over-ear headphones around his neck',
  MAYA: 'Maya, a 27 year old Latina woman with long dark wavy hair tied in a loose ponytail, warm brown eyes, small gold hoop earrings, an oversized olive green cardigan',
  RUTH: 'Commander Ruth, a 51 year old middle-aged Black British woman with very short close-cropped silver-grey natural curly hair (clearly grey, not black), almost shaved at the sides, fine wrinkles at the eyes and mouth, a mature calm stern face, a dark blue mission flight suit with a commander patch',
};
// Klipp: vem, repliken (fil i audio/v), miljön, hur den sägs
export const KLIPP = {
  'tyz-fan': {
    vem: 'TYZ', fil: 's02-09', text: 'A fan! Hi, hollow hour!',
    plats: 'sitting very close to a webcam inside a cramped 2011 spaceship cabin, lit by a laptop screen, velcro panels and cables on the walls, a round porthole behind him with giant orange-striped Jupiter outside, webcam point of view, livestream',
    satt: 'he is delighted and a little surprised, grins, leans toward the webcam and waves briefly while he talks',
  },
  'jun-skrov': {
    vem: 'JUN', fil: 's13-10', text: "Hull camera two. There's nothing out there. There is nothing on the hull.",
    plats: 'sitting at a cramped spaceship communications station in the dark, his face lit pale green by several small monitors showing night-vision camera feeds, a webcam on top of the monitor films him, livestream',
    satt: 'he is scared and trying to stay calm, eyes darting between the monitors and the webcam, breathing fast, speaking tensely',
  },
  'theo-skrov': {
    vem: 'THEO', fil: 's08-07', text: "She's on the hull camera. Jun, she's on hull camera two. She's waving.",
    plats: 'floating in a dim spaceship radio room full of old receivers, coiled cables and blinking dials, a red warning light, webcam point of view, livestream',
    satt: 'he is terrified and in disbelief, eyes wide, staring past the camera at a screen, turns to the side to call to someone, his voice shaking',
  },
};
export const W = 1024, H = 576; // slutstorlek; steg 1 körs i halva (512×288), allt delbart med 32
export const NEG = 'blurry, low quality, still frame, frozen face, watermark, overlay, titles, subtitles, text, logo, deformed face, extra fingers, morphing, realistic photo, 3d render';

export async function kor(g, prefix) {
  const r = await fetch(HOST + '/prompt', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: g, client_id: 'jupiter' }) });
  const j = await r.json(); if (!j.prompt_id) throw new Error('ComfyUI: ' + JSON.stringify(j).slice(0, 2500));
  for (let i = 0; i < 7200; i++) {
    await new Promise((res) => setTimeout(res, 1000));
    const h = (await (await fetch(HOST + '/history/' + j.prompt_id)).json())[j.prompt_id];
    if (!h) continue;
    if (h.status?.status_str === 'error') throw new Error('körfel: ' + JSON.stringify(h.status.messages).slice(0, 2500));
    return Object.values(h.outputs).flatMap((o) => o.images || []);
  }
  throw new Error('timeout ' + prefix);
}
export const hamta = async (im) => Buffer.from(await (await fetch(`${HOST}/view?filename=${encodeURIComponent(im.filename)}&subfolder=${encodeURIComponent(im.subfolder || '')}&type=${im.type}`)).arrayBuffer());
export const langd = (f) => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }));

async function bild(namn, k, seed) {
  return ritaBild(namn, `${STIL}. ${FIGURER[k.vem]}, ${k.plats}. Head and shoulders, facing the camera, mouth closed, eyes open`, seed);
}
// Z-Image: en bild ur en färdig text → tools/out/prata/<namn>.png + ComfyUI-input jupiter-prata-<namn>.png
export async function ritaBild(namn, text, seed, w = W, h = H) {
  const g = {
    1: { class_type: 'UNETLoader', inputs: { unet_name: 'z_image_turbo_bf16.safetensors', weight_dtype: 'fp8_e4m3fn' } },
    3: { class_type: 'ModelSamplingAuraFlow', inputs: { model: ['1', 0], shift: 3 } },
    4: { class_type: 'CLIPLoader', inputs: { clip_name: 'qwen_3_4b.safetensors', type: 'lumina2', device: 'default' } },
    5: { class_type: 'VAELoader', inputs: { vae_name: 'ae.safetensors' } },
    6: { class_type: 'CLIPTextEncode', inputs: { clip: ['4', 0], text } },
    7: { class_type: 'ConditioningZeroOut', inputs: { conditioning: ['6', 0] } },
    8: { class_type: 'EmptySD3LatentImage', inputs: { width: w, height: h, batch_size: 1 } },
    9: { class_type: 'KSampler', inputs: { model: ['3', 0], positive: ['6', 0], negative: ['7', 0], latent_image: ['8', 0], seed, steps: 8, cfg: 1, sampler_name: 'res_multistep', scheduler: 'simple', denoise: 1 } },
    10: { class_type: 'VAEDecode', inputs: { samples: ['9', 0], vae: ['5', 0] } },
    11: { class_type: 'SaveImage', inputs: { images: ['10', 0], filename_prefix: 'jupiter/prata-' + namn } },
  };
  const [im] = await kor(g, namn); const buf = await hamta(im);
  fs.writeFileSync(path.join(UT, namn + '.png'), buf); fs.writeFileSync(path.join(INPUT, 'jupiter-prata-' + namn + '.png'), buf);
}

async function video(namn, k, seed) {
  // repliken: ren röst (audio/v) styr munnen, med lite tystnad före och efter
  const ren = path.join(ROOT, 'audio', 'v', k.fil + '.mp3');
  const dur = langd(ren) + 0.9, bilder = Math.round((dur * 24) / 8) * 8 + 1;
  const wav = 'jupiter-prata-' + namn + '.wav';
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', ren, '-af', `adelay=300|300,apad,atrim=0:${((bilder - 1) / 24).toFixed(3)}`, '-ar', '48000', '-ac', '2', path.join(INPUT, wav)]);
  const prompt = `${STIL}. ${FIGURER[k.vem]}, ${k.plats}. He talks to the camera and says: "${k.text}" His lips and jaw move clearly in sync with every word, natural blinking, small head movements, ${k.satt}. Static camera.`.replace(/\bHe\b/g, /MAYA|RUTH/.test(k.vem) ? 'She' : 'He').replace(/\bhe\b/g, /MAYA|RUTH/.test(k.vem) ? 'she' : 'he').replace(/\bHis\b/g, /MAYA|RUTH/.test(k.vem) ? 'Her' : 'His');
  const dir = await animera(namn, prompt, wav, bilder, seed);
  // spelets radioröst (audio/vr) på samma ställe som den rena rösten låg
  const vr = path.join(ROOT, 'audio', 'vr', k.fil + '.mp3');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '24', '-i', path.join(dir, '%04d.png'), '-i', fs.existsSync(vr) ? vr : ren,
    '-af', 'adelay=300|300,apad', '-shortest', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-c:a', 'aac', '-b:a', '128k', path.join(UT, namn + '-ra.mp4')]);
}
// LTX-2: bilden jupiter-prata-<namn>.png + ljudet <wav> (i ComfyUI-input) → bildrutor i tools/out/prata/<namn>-bilder/
export async function animera(namn, prompt, wav, bilder, seed, w = W, h = H) {
  // distilled-LoRA:n inbakad (tools/film/baka-lora.py, 12-08): 7,7 GB mindre i RAM och inga lowvram-patchar per steg
  const ckpt = 'ltx-2-19b-distilled-bakad-fp8.safetensors';
  const g = {
    1: { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: ckpt } },
    // text- och ljuddelen ur egna små filer (utbrutna ur ckpt, 2,9 GB + 0,2 GB): annars läser varje laddare in hela 27 GB-filen
    // i RAM en gång till, och toppen blir 60–90 GB (12-08: datorn fastnade). Bryts ut med tools/film/dela-ckpt.py (safetensors).
    3: { class_type: 'LTXAVTextEncoderLoader', inputs: { text_encoder: 'gemma_3_12B_it_fp4_mixed-nvme.safetensors', ckpt_name: 'ltx-2-19b-text.safetensors', device: 'default' } },
    4: { class_type: 'CLIPTextEncode', inputs: { clip: ['3', 0], text: prompt } },
    5: { class_type: 'CLIPTextEncode', inputs: { clip: ['3', 0], text: NEG } },
    6: { class_type: 'LTXVConditioning', inputs: { positive: ['4', 0], negative: ['5', 0], frame_rate: 24 } },
    7: { class_type: 'LoadImage', inputs: { image: 'jupiter-prata-' + namn + '.png' } },
    8: { class_type: 'LTXVPreprocess', inputs: { image: ['7', 0], img_compression: 18 } },
    9: { class_type: 'LTXVAudioVAELoader', inputs: { ckpt_name: 'ltx-2-19b-ljud.safetensors' } },
    10: { class_type: 'LoadAudio', inputs: { audio: wav } },
    11: { class_type: 'LTXVAudioVAEEncode', inputs: { audio: ['10', 0], audio_vae: ['9', 0] } },
    12: { class_type: 'SolidMask', inputs: { value: 0, width: w, height: h } },
    13: { class_type: 'SetLatentNoiseMask', inputs: { samples: ['11', 0], mask: ['12', 0] } },
    14: { class_type: 'EmptyLTXVLatentVideo', inputs: { width: w / 2, height: h / 2, length: bilder, batch_size: 1 } },
    15: { class_type: 'LTXVImgToVideoInplace', inputs: { vae: ['1', 2], image: ['8', 0], latent: ['14', 0], strength: 1, bypass: false } },
    16: { class_type: 'LTXVConcatAVLatent', inputs: { video_latent: ['15', 0], audio_latent: ['13', 0] } },
    17: { class_type: 'RandomNoise', inputs: { noise_seed: seed } },
    18: { class_type: 'KSamplerSelect', inputs: { sampler_name: 'euler' } },
    19: { class_type: 'ManualSigmas', inputs: { sigmas: '1.0, 0.99375, 0.9875, 0.98125, 0.975, 0.909375, 0.725, 0.421875, 0.0' } },
    20: { class_type: 'CFGGuider', inputs: { model: ['1', 0], positive: ['6', 0], negative: ['6', 1], cfg: 1 } },
    21: { class_type: 'SamplerCustomAdvanced', inputs: { noise: ['17', 0], guider: ['20', 0], sampler: ['18', 0], sigmas: ['19', 0], latent_image: ['16', 0] } },
    22: { class_type: 'LTXVSeparateAVLatent', inputs: { av_latent: ['21', 0] } },
    // steg 2: skala upp ×2 och förfina
    23: { class_type: 'LatentUpscaleModelLoader', inputs: { model_name: 'ltx-2-spatial-upscaler-x2-nvme.safetensors' } },
    24: { class_type: 'LTXVLatentUpsampler', inputs: { samples: ['22', 0], upscale_model: ['23', 0], vae: ['1', 2] } },
    25: { class_type: 'LTXVImgToVideoInplace', inputs: { vae: ['1', 2], image: ['8', 0], latent: ['24', 0], strength: 1, bypass: false } },
    26: { class_type: 'SetLatentNoiseMask', inputs: { samples: ['22', 1], mask: ['12', 0] } },
    27: { class_type: 'LTXVConcatAVLatent', inputs: { video_latent: ['25', 0], audio_latent: ['26', 0] } },
    28: { class_type: 'LTXVCropGuides', inputs: { positive: ['6', 0], negative: ['6', 1], latent: ['22', 0] } },
    29: { class_type: 'CFGGuider', inputs: { model: ['1', 0], positive: ['28', 0], negative: ['28', 1], cfg: 1 } },
    30: { class_type: 'ManualSigmas', inputs: { sigmas: '0.909375, 0.725, 0.421875, 0.0' } },
    31: { class_type: 'RandomNoise', inputs: { noise_seed: 42 } },
    32: { class_type: 'SamplerCustomAdvanced', inputs: { noise: ['31', 0], guider: ['29', 0], sampler: ['18', 0], sigmas: ['30', 0], latent_image: ['27', 0] } },
    33: { class_type: 'LTXVSeparateAVLatent', inputs: { av_latent: ['32', 0] } },
    34: { class_type: 'VAEDecodeTiled', inputs: { samples: ['33', 0], vae: ['1', 2], tile_size: 512, overlap: 64, temporal_size: 64, temporal_overlap: 8 } },
    35: { class_type: 'SaveImage', inputs: { images: ['34', 0], filename_prefix: 'jupiter/prata-' + namn + '-v' } },
  };
  const ims = await kor(g, namn);
  const dir = path.join(UT, namn + '-bilder'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
  for (let i = 0; i < ims.length; i++) fs.writeFileSync(path.join(dir, String(i).padStart(4, '0') + '.png'), await hamta(ims[i]));
  return dir;
}

if (path.resolve(process.argv[1] || '') !== fileURLToPath(import.meta.url)) { /* importerad av scen.mjs */ } else {
const arg = process.argv.slice(2), bara = arg.includes('--bara') ? arg[arg.indexOf('--bara') + 1] : '';
const seed = arg.includes('--seed') ? +arg[arg.indexOf('--seed') + 1] : 2011;
const valda = arg.filter((a, i) => !a.startsWith('--') && !(arg[i - 1] || '').startsWith('--'));
for (const namn of valda.length ? valda : Object.keys(KLIPP)) {
  const t0 = Date.now();
  if (bara !== 'video') await bild(namn, KLIPP[namn], seed);
  if (bara !== 'bild') await video(namn, KLIPP[namn], seed);
  console.log(namn, ((Date.now() - t0) / 1000).toFixed(0) + ' s');
}
}
