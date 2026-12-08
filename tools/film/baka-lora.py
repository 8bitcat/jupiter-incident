# Bakar in distilled-LoRA:n i LTX-2-checkpointen en gång för alla (Carl 12-08: «om vi räknar med mer kommer modellerna
# att fastna»). Utan den: LoRA:n (7,7 GB) ligger i RAM och 1211 «lowvram patches» räknas om i varje steg.
# Strömmar en vikt i taget (låg RAM), räknar W + B@A på grafikkortet och avrundar till fp8 stokastiskt – samma som
# ComfyUI gör när den patchar fp8-vikter i vanligt läge.
#   python baka-lora.py <ckpt> <lora> <ut>     (körs med ComfyUI:s venv; ComfyUI-mappen i COMFY)
import json, os, struct, sys, time
import torch
from safetensors import safe_open
sys.path.insert(0, os.environ.get('COMFY', r'C:\Users\palss\AppData\Local\Programs\ComfyUI\resources\ComfyUI'))
from comfy.float import stochastic_rounding

src, lora, ut = sys.argv[1:4]
DT = {'BF16': torch.bfloat16, 'F32': torch.float32, 'F16': torch.float16, 'F8_E4M3': torch.float8_e4m3fn, 'F8_E5M2': torch.float8_e5m2}
dev = 'cuda' if torch.cuda.is_available() else 'cpu'
with safe_open(src, 'pt') as g, safe_open(lora, 'pt') as L:
    meta = g.metadata() or {}
    keys = list(g.keys())
    lk = set(L.keys())
    head, off = {}, 0
    for k in keys:
        s = g.get_slice(k); n = 1
        for v in s.get_shape(): n *= v
        nb = n * torch.tensor([], dtype=DT[s.get_dtype()]).element_size()
        head[k] = {'dtype': s.get_dtype(), 'shape': s.get_shape(), 'data_offsets': [off, off + nb]}; off += nb
    head['__metadata__'] = {**meta, 'distilled_lora': os.path.basename(lora)}
    hj = json.dumps(head, separators=(',', ':')).encode(); hj += b' ' * ((8 - len(hj) % 8) % 8)
    bakade, t0 = 0, time.time()
    with open(ut + '.tmp', 'wb') as f:
        f.write(struct.pack('<Q', len(hj))); f.write(hj)
        for i, k in enumerate(keys):
            w = g.get_tensor(k)
            bas = k[len('model.'):-len('.weight')] if k.startswith('model.diffusion_model.') and k.endswith('.weight') else None
            if bas and bas + '.lora_A.weight' in lk:
                a = L.get_tensor(bas + '.lora_A.weight').to(dev, torch.float32)
                b = L.get_tensor(bas + '.lora_B.weight').to(dev, torch.float32)
                ny = w.to(dev, torch.float32) + (b @ a).reshape(w.shape)
                w = stochastic_rounding(ny, w.dtype, seed=i).cpu(); bakade += 1
            assert list(w.shape) == head[k]['shape']
            f.write(w.reshape(-1).contiguous().view(torch.uint8).numpy().tobytes())  # reshape: skalärer (0-dim) går inte att visa som byte
            if i % 500 == 0: print(f'{i}/{len(keys)} nycklar, {bakade} bakade, {time.time() - t0:.0f} s', flush=True)
os.replace(ut + '.tmp', ut)
print(f'KLART: {ut}, {bakade} vikter med LoRA, {time.time() - t0:.0f} s')
