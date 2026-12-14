# Orpheus TTS 3B (unsloth/orpheus-3b-0.1-ft, Apache 2.0) + SNAC 24 kHz – röstprov (Carl 12-10: «kan vi också göra rösterna
# bättre … den mörka tjejen [Maya] är den enda rösten som håller måttet»). Kör i chatterbox-venv:
#   "D:\Egen AI\chatterbox\.venv\Scripts\python.exe" tools\rost\orpheus.py <jobb.json> <utmapp>
# jobb.json: [{"id": "tyz-zac-1", "rost": "zac", "text": "…"}]  (taggar: <gasp> <sigh> <laugh> <chuckle> <sniffle> <groan>)
import json, os, sys, time, torch, soundfile as sf
from transformers import AutoModelForCausalLM, AutoTokenizer
from snac import SNAC

MOD = "unsloth/orpheus-3b-0.1-ft"
jobb, ut = json.load(open(sys.argv[1], encoding="utf-8")), sys.argv[2]
os.makedirs(ut, exist_ok=True)
tok = AutoTokenizer.from_pretrained(MOD)
lm = AutoModelForCausalLM.from_pretrained(MOD, torch_dtype=torch.bfloat16).cuda().eval()
snac = SNAC.from_pretrained("hubertsiuzdak/snac_24khz").cuda().eval()

def tala(rost, text, temp=0.6):
    ids = tok(f"{rost}: {text}", return_tensors="pt").input_ids
    ids = torch.cat([torch.tensor([[128259]]), ids, torch.tensor([[128009, 128260]])], 1).cuda()
    with torch.no_grad():
        g = lm.generate(ids, attention_mask=torch.ones_like(ids), max_new_tokens=2400, do_sample=True, temperature=temp,
                        top_p=0.95, repetition_penalty=1.1, eos_token_id=128258)[0]
    s = (g == 128257).nonzero()
    g = g[s[-1].item() + 1:] if len(s) else g
    k = [t - 128266 for t in g.tolist() if t != 128258]
    k = k[: len(k) // 7 * 7]
    l1, l2, l3 = [], [], []
    for i in range(len(k) // 7):
        c = k[7 * i: 7 * i + 7]
        l1.append(c[0]); l2.append(c[1] - 4096); l3 += [c[2] - 2 * 4096, c[3] - 3 * 4096]
        l2.append(c[4] - 4 * 4096); l3 += [c[5] - 5 * 4096, c[6] - 6 * 4096]
    if not l1 or min(l1 + l2 + l3) < 0 or max(l1 + l2 + l3) > 4095: return None
    lag = [torch.tensor(x, device="cuda").unsqueeze(0) for x in (l1, l2, l3)]
    with torch.no_grad(): return snac.decode(lag).squeeze().float().cpu().numpy()

for j in jobb:
    f = os.path.join(ut, j["id"] + ".wav")
    if os.path.exists(f): continue
    t0 = time.time(); a = None
    for forsok in range(3):
        a = tala(j["rost"], j["text"], j.get("temp", 0.6))
        if a is not None and len(a) > 24000 * 0.5: break
    if a is None: print("FEL", j["id"], flush=True); continue
    sf.write(f, a, 24000)
    print(f"{j['id']} {len(a) / 24000:.1f} s på {time.time() - t0:.0f} s", flush=True)
