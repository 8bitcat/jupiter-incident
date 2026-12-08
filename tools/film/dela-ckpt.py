import sys
from safetensors import safe_open
from safetensors.torch import save_file
src = sys.argv[1]; d = sys.argv[2]
delar = {
  'ltx-2-19b-ljud.safetensors': ('audio_vae.', 'vocoder.'),
  'ltx-2-19b-text.safetensors': ('text_embedding_projection.', 'model.diffusion_model.video_embeddings_connector.', 'model.diffusion_model.audio_embeddings_connector.'),
}
with safe_open(src, framework='pt', device='cpu') as f:
  meta = f.metadata() or {}
  keys = list(f.keys())
  for namn, pre in delar.items():
    sd = {k: f.get_tensor(k).contiguous() for k in keys if k.startswith(pre)}
    save_file(sd, d + '/' + namn, metadata=meta)
    print(namn, len(sd), 'nycklar', round(sum(t.numel() * t.element_size() for t in sd.values()) / 1e9, 2), 'GB')
