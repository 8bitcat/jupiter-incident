// LTX-2.5 (Lightricks, 22B distilled, int8) – bild + låst röst → video, som animera() i prata.mjs men i en egen ComfyUI 0.47
// (C:\AI\ComfyUI-ltx25, port 8189; vikterna i C:\AI\modeller\ltx25). Carl 12-09: «LTX-2.5 … kör vi denna?»
// Den gamla ComfyUI (0.13, port 8188) med LTX-2 rörs inte. Bara en av dem får räkna åt gången (12 GB grafikkort).
import fs from 'fs'; import path from 'path';

const HOST = 'http://127.0.0.1:8189', INPUT = 'C:/AI/ComfyUI-ltx25/input';
// leendet: första provet (12-09) log Tyler brett i pausen mitt i skräcken
const NEG25 = 'smiling, smile, grin, grinning, laughing, happy, cheerful, showing teeth, pc game, console game, video game, cartoon, childish, ugly, blurry, low quality, frozen face, subtitles, text, watermark, deformed face';

async function kor(g, namn) {
  const r = await fetch(HOST + '/prompt', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: g, client_id: 'jupiter25' }) });
  const j = await r.json(); if (!j.prompt_id) throw new Error('ComfyUI 2.5: ' + JSON.stringify(j).slice(0, 2500));
  for (let i = 0; i < 10800; i++) {
    await new Promise((res) => setTimeout(res, 1000));
    const h = (await (await fetch(HOST + '/history/' + j.prompt_id)).json())[j.prompt_id];
    if (!h) continue;
    if (h.status?.status_str === 'error') throw new Error('körfel: ' + JSON.stringify(h.status.messages).slice(0, 2500));
    return Object.values(h.outputs).flatMap((o) => o.images || []);
  }
  throw new Error('timeout ' + namn);
}
const hamta = async (im) => Buffer.from(await (await fetch(`${HOST}/view?filename=${encodeURIComponent(im.filename)}&subfolder=${encodeURIComponent(im.subfolder || '')}&type=${im.type}`)).arrayBuffer());
export const frigor25 = () => fetch(HOST + '/free', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ unload_models: true, free_memory: true }) }).catch(() => {});

// bild: sökväg till png, wav: sökväg till röstljudet (lika långt som videon) → bildrutor i <ut>/0000.png …
export async function animera25(namn, prompt, bild, wav, bilder, seed, w, h, ut) {
  fs.mkdirSync(INPUT, { recursive: true });
  fs.copyFileSync(bild, path.join(INPUT, 'j25-' + namn + '.png')); fs.copyFileSync(wav, path.join(INPUT, 'j25-' + namn + '.wav'));
  const sig1 = '1.0, 0.99375, 0.9875, 0.98125, 0.975, 0.909375, 0.725, 0.421875, 0.0', sig2 = '0.85, 0.7250, 0.4219, 0.0';
  const g = {
    1: { class_type: 'UNETLoader', inputs: { unet_name: 'ltx-2.5-22b-distilled-transformer-comfy-int8-convrot.safetensors', weight_dtype: 'default' } },
    2: { class_type: 'CLIPLoader', inputs: { clip_name: 'gemma4-12b-with-proj-ltx-2.5-comfy-int8-convrot.safetensors', type: 'ltxv', device: 'default' } },
    3: { class_type: 'VAELoader', inputs: { vae_name: 'ltx-2.5-video-vae-bf16.safetensors' } },
    4: { class_type: 'VAELoader', inputs: { vae_name: 'ltx-2.5-audio-vae-bf16.safetensors' } },
    5: { class_type: 'CLIPTextEncode', inputs: { clip: ['2', 0], text: prompt } },
    6: { class_type: 'CLIPTextEncode', inputs: { clip: ['2', 0], text: NEG25 } },
    7: { class_type: 'LTXVConditioning', inputs: { positive: ['5', 0], negative: ['6', 0], frame_rate: 24 } },
    8: { class_type: 'LoadImage', inputs: { image: 'j25-' + namn + '.png' } },
    9: { class_type: 'LTXVPreprocess', inputs: { image: ['8', 0], img_compression: 18 } },
    // rösten låst: kodas till ljudlatent med brusmask 0, så att modellen bara rör munnen efter den
    10: { class_type: 'LoadAudio', inputs: { audio: 'j25-' + namn + '.wav' } },
    11: { class_type: 'LTXVAudioVAEEncode', inputs: { audio: ['10', 0], audio_vae: ['4', 0] } },
    12: { class_type: 'SolidMask', inputs: { value: 0, width: w, height: h } },
    13: { class_type: 'SetLatentNoiseMask', inputs: { samples: ['11', 0], mask: ['12', 0] } },
    14: { class_type: 'EmptyLTXVLatentVideo', inputs: { width: w / 2, height: h / 2, length: bilder, batch_size: 1 } },
    15: { class_type: 'LTXVImgToVideoInplace', inputs: { vae: ['3', 0], image: ['9', 0], latent: ['14', 0], strength: 0.85, bypass: false } },
    16: { class_type: 'LTXVConcatAVLatent', inputs: { video_latent: ['15', 0], audio_latent: ['13', 0] } },
    17: { class_type: 'RandomNoise', inputs: { noise_seed: seed } },
    18: { class_type: 'KSamplerSelect', inputs: { sampler_name: 'euler_ancestral' } },
    19: { class_type: 'ManualSigmas', inputs: { sigmas: sig1 } },
    20: { class_type: 'LTXVDualCFGGuider', inputs: { model: ['1', 0], positive: ['7', 0], negative: ['7', 1], video_cfg: 1, audio_cfg: 1 } },
    21: { class_type: 'SamplerCustomAdvanced', inputs: { noise: ['17', 0], guider: ['20', 0], sampler: ['18', 0], sigmas: ['19', 0], latent_image: ['16', 0] } },
    22: { class_type: 'LTXVSeparateAVLatent', inputs: { av_latent: ['21', 0] } },
    // steg 2: ×2 och förfina
    23: { class_type: 'LatentUpscaleModelLoader', inputs: { model_name: 'ltx-2.5-latent-spatial-upscaler-x2-bf16-1.0.safetensors' } },
    24: { class_type: 'LTXVLatentUpsampler', inputs: { samples: ['22', 0], upscale_model: ['23', 0], vae: ['3', 0] } },
    25: { class_type: 'LTXVImgToVideoInplace', inputs: { vae: ['3', 0], image: ['9', 0], latent: ['24', 0], strength: 1, bypass: false } },
    26: { class_type: 'SetLatentNoiseMask', inputs: { samples: ['22', 1], mask: ['12', 0] } },
    27: { class_type: 'LTXVConcatAVLatent', inputs: { video_latent: ['25', 0], audio_latent: ['26', 0] } },
    28: { class_type: 'RandomNoise', inputs: { noise_seed: 42 } },
    29: { class_type: 'ManualSigmas', inputs: { sigmas: sig2 } },
    30: { class_type: 'LTXVDualCFGGuider', inputs: { model: ['1', 0], positive: ['7', 0], negative: ['7', 1], video_cfg: 1, audio_cfg: 1 } },
    31: { class_type: 'SamplerCustomAdvanced', inputs: { noise: ['28', 0], guider: ['30', 0], sampler: ['18', 0], sigmas: ['29', 0], latent_image: ['27', 0] } },
    32: { class_type: 'LTXVSeparateAVLatent', inputs: { av_latent: ['31', 0] } },
    33: { class_type: 'VAEDecodeTiled', inputs: { samples: ['32', 0], vae: ['3', 0], tile_size: 512, overlap: 64, temporal_size: 64, temporal_overlap: 16 } },
    34: { class_type: 'SaveImage', inputs: { images: ['33', 0], filename_prefix: 'jupiter25/' + namn } },
  };
  const ims = await kor(g, namn);
  fs.rmSync(ut, { recursive: true, force: true }); fs.mkdirSync(ut, { recursive: true });
  for (let i = 0; i < ims.length; i++) fs.writeFileSync(path.join(ut, String(i).padStart(4, '0') + '.png'), await hamta(ims[i]));
  return ut;
}
