// Provfilmer i animestil (Carl 2026-12-07: «går det att uppgradera filmer till animerat, typ anime style, men fortfarande
// med static och sånt, gör några provfilmer»). Lokalt i ComfyUI (port 8188, headless):
//   1. Z-Image Turbo ritar en stillbild i animestil (scenens första bild)
//   2. Wan 2.2 TI2V 5B animerar den (~3 s, 24 bilder/s)
//   3. tools/film/brus.mjs lägger på found-footage: brus, scanlines, färgglidning, REC, kameratext, avbrott
//   node tools/film/anime.mjs [scen …] [--bara bild|video] [--seed N]      → tools/out/anime/<scen>.png + <scen>-ra.mp4
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { execFileSync } from 'child_process';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const UT = path.join(ROOT, 'tools', 'out', 'anime'); fs.mkdirSync(UT, { recursive: true });
const HOST = 'http://127.0.0.1:8188', INPUT = 'D:/Egen AI/ComfyUi Resources/input';
const STIL = 'anime style, 2000s TV anime screenshot, cel shading, clean ink lines, flat shadows, detailed background art, muted colors, cinematic, eerie atmosphere';
// Egna figurer och miljöer – inga riktiga personer eller streamers
export const SCENER = {
  cabin: {
    bild: `${STIL}. A young American man about 19 with messy brown hair, a grey hoodie and a headset, sitting very close to a webcam inside a cramped 2011 spaceship cabin, lit by a laptop screen, velcro panels and cables on the walls, a round porthole behind him with giant orange-striped Jupiter outside, webcam point of view, livestream`,
    rorelse: 'the young man talks excitedly to the camera and waves, then slowly turns his head and looks nervously over his shoulder at the porthole, the cabin lights flicker, the camera stays still',
    w: 1280, h: 736,
  },
  hullcam: {
    bild: `${STIL}. Monochrome green night-vision security camera footage, fisheye lens, the view looking along the curved metal outer hull of a spacecraft, rows of rivets and panels leading into the distance, black space with stars above, the edge of Jupiter glowing on the horizon, far down the hull a very thin pale long-limbed humanoid figure crouching on all fours, its head turned toward the viewer, the camera itself is not visible, green tint over everything`,
    rorelse: 'the thin pale figure slowly crawls along the hull toward the camera with jerky unnatural movements, the camera is fixed and does not move, faint flicker',
    w: 1280, h: 736,
  },
  hall: {
    bild: `${STIL}. A narrow spaceship corridor lit by red emergency lights, handrails and padded walls, a few small objects floating in zero gravity, at the far end of the corridor a tall dark human silhouette standing still, handheld camera`,
    rorelse: 'the red lights flicker, the dark silhouette at the end of the corridor tilts its head to the side and then quickly steps out of view, slight handheld camera shake',
    w: 1280, h: 736,
  },
  rum: {
    bild: `${STIL}. A dark teenager's bedroom at night seen from a high corner security camera, wide angle, a person asleep under a blanket in the bed, a smartphone glowing blue on the nightstand, plain walls with a window and curtains, the bedroom door is almost closed with only a narrow pitch black gap at its edge`,
    rorelse: 'the bedroom door slowly swings open by itself, a long pale hand with thin fingers curls around the edge of the door, the sleeping person does not move, the camera is fixed',
    w: 1280, h: 736,
  },
};
const NEG = 'bright colors, overexposed, static, blurred details, subtitles, watermark, text, logo, worst quality, low quality, jpeg artifacts, ugly, deformed, extra fingers, bad hands, bad face, morphing, realistic photo, 3d render';

async function kor(g, prefix) {
  const r = await fetch(HOST + '/prompt', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: g, client_id: 'jupiter' }) });
  const j = await r.json(); if (!j.prompt_id) throw new Error('ComfyUI: ' + JSON.stringify(j).slice(0, 1500));
  for (let i = 0; i < 3600; i++) {
    await new Promise((res) => setTimeout(res, 1000));
    const h = (await (await fetch(HOST + '/history/' + j.prompt_id)).json())[j.prompt_id];
    if (!h) continue;
    if (h.status?.status_str === 'error') throw new Error('körfel: ' + JSON.stringify(h.status.messages).slice(0, 2000));
    return Object.values(h.outputs).flatMap((o) => o.images || []);
  }
  throw new Error('timeout ' + prefix);
}
const hamta = async (im) => Buffer.from(await (await fetch(`${HOST}/view?filename=${encodeURIComponent(im.filename)}&subfolder=${encodeURIComponent(im.subfolder || '')}&type=${im.type}`)).arrayBuffer());

async function bild(namn, s, seed) {
  const g = {
    1: { class_type: 'UNETLoader', inputs: { unet_name: 'z_image_turbo_bf16.safetensors', weight_dtype: 'fp8_e4m3fn' } },
    3: { class_type: 'ModelSamplingAuraFlow', inputs: { model: ['1', 0], shift: 3 } },
    4: { class_type: 'CLIPLoader', inputs: { clip_name: 'qwen_3_4b.safetensors', type: 'lumina2', device: 'default' } },
    5: { class_type: 'VAELoader', inputs: { vae_name: 'ae.safetensors' } },
    6: { class_type: 'CLIPTextEncode', inputs: { clip: ['4', 0], text: s.bild } },
    7: { class_type: 'ConditioningZeroOut', inputs: { conditioning: ['6', 0] } },
    8: { class_type: 'EmptySD3LatentImage', inputs: { width: s.w, height: s.h, batch_size: 1 } },
    9: { class_type: 'KSampler', inputs: { model: ['3', 0], positive: ['6', 0], negative: ['7', 0], latent_image: ['8', 0], seed, steps: 8, cfg: 1, sampler_name: 'res_multistep', scheduler: 'simple', denoise: 1 } },
    10: { class_type: 'VAEDecode', inputs: { samples: ['9', 0], vae: ['5', 0] } },
    11: { class_type: 'SaveImage', inputs: { images: ['10', 0], filename_prefix: 'jupiter/' + namn } },
  };
  const [im] = await kor(g, namn); const buf = await hamta(im);
  fs.writeFileSync(path.join(UT, namn + '.png'), buf); fs.writeFileSync(path.join(INPUT, 'jupiter-' + namn + '.png'), buf);
}

async function video(namn, s, seed) {
  const g = {
    1: { class_type: 'UNETLoader', inputs: { unet_name: 'wan2.2_ti2v_5B_fp16.safetensors', weight_dtype: 'fp8_e4m3fn' } },
    2: { class_type: 'ModelSamplingSD3', inputs: { model: ['1', 0], shift: 8 } },
    3: { class_type: 'CLIPLoader', inputs: { clip_name: 'umt5_xxl_fp8_e4m3fn_scaled.safetensors', type: 'wan', device: 'default' } },
    4: { class_type: 'VAELoader', inputs: { vae_name: 'wan2.2_vae.safetensors' } },
    5: { class_type: 'CLIPTextEncode', inputs: { clip: ['3', 0], text: `${STIL}. ${s.rorelse}` } },
    6: { class_type: 'CLIPTextEncode', inputs: { clip: ['3', 0], text: NEG } },
    7: { class_type: 'LoadImage', inputs: { image: 'jupiter-' + namn + '.png' } },
    8: { class_type: 'Wan22ImageToVideoLatent', inputs: { vae: ['4', 0], width: 960, height: 544, length: 73, batch_size: 1, start_image: ['7', 0] } },
    9: { class_type: 'KSampler', inputs: { model: ['2', 0], positive: ['5', 0], negative: ['6', 0], latent_image: ['8', 0], seed, steps: 20, cfg: 5, sampler_name: 'uni_pc', scheduler: 'simple', denoise: 1 } },
    10: { class_type: 'VAEDecode', inputs: { samples: ['9', 0], vae: ['4', 0] } },
    11: { class_type: 'SaveImage', inputs: { images: ['10', 0], filename_prefix: 'jupiter/' + namn + '-v' } },
  };
  const ims = await kor(g, namn);
  const dir = path.join(UT, namn + '-bilder'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
  for (let i = 0; i < ims.length; i++) fs.writeFileSync(path.join(dir, String(i).padStart(4, '0') + '.png'), await hamta(ims[i]));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '24', '-i', path.join(dir, '%04d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', path.join(UT, namn + '-ra.mp4')]);
}

const arg = process.argv.slice(2), bara = arg.includes('--bara') ? arg[arg.indexOf('--bara') + 1] : '';
const seed = arg.includes('--seed') ? +arg[arg.indexOf('--seed') + 1] : 2011;
const valda = arg.filter((a, i) => !a.startsWith('--') && !(arg[i - 1] || '').startsWith('--'));
for (const namn of valda.length ? valda : Object.keys(SCENER)) {
  const t0 = Date.now();
  if (bara !== 'video') await bild(namn, SCENER[namn], seed);
  if (bara !== 'bild') await video(namn, SCENER[namn], seed);
  console.log(namn, ((Date.now() - t0) / 1000).toFixed(0) + ' s');
}
