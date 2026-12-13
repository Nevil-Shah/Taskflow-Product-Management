# Paste into one cell of a fresh Google Colab T4 session and leave it running.
import subprocess
subprocess.run("pip install -q -U zstandard transformers peft accelerate 'adaption>=0.7.0'", shell=True, check=True)
import glob, json, os, re, secrets, tarfile, threading, torch, zstandard
from http.server import BaseHTTPRequestHandler, HTTPServer
from google.colab import drive
from transformers import AutoModelForImageTextToText, AutoTokenizer
from peft import PeftModel
drive.mount("/content/drive")
os.makedirs("/content/drive/MyDrive/karma", exist_ok=True)
tgz = "/content/drive/MyDrive/karma/adapted.tgz"
if not os.path.exists(tgz):
    from getpass import getpass
    from adaption import Adaption
    client = Adaption(api_key=getpass("NEW API key: "))
    with client.autoscientist.with_streaming_response.download("d1173211-b29a-45ce-8cdd-9db7bc7f6eb4") as r:
        r.stream_to_file(tgz + ".part")
    os.rename(tgz + ".part", tgz)
with open(tgz, "rb") as f:
    with tarfile.open(fileobj=zstandard.ZstdDecompressor().stream_reader(f), mode="r|") as t:
        t.extractall("adapted", filter="data")
adapter = os.path.dirname(glob.glob("adapted/**/adapter_config.json", recursive=True)[0])
B = "Qwen/Qwen3.5-4B"
tok = AutoTokenizer.from_pretrained(B)
model = PeftModel.from_pretrained(AutoModelForImageTextToText.from_pretrained(B, dtype=torch.float16, device_map="auto"), adapter).eval()
assert any(p.abs().sum() > 0 for n, p in model.named_parameters() if "lora_B" in n), "adapter not loaded"
KEY = secrets.token_urlsafe(24)

class H(BaseHTTPRequestHandler):
    def do_POST(self):
        if self.headers.get("X-Key") != KEY:
            return self.send_error(403)
        prompt = json.loads(self.rfile.read(int(self.headers["Content-Length"])))["prompt"]
        t = tok.apply_chat_template([{"role": "user", "content": prompt}], tokenize=False,
                                    add_generation_prompt=True, enable_thinking=False)
        x = tok(t, return_tensors="pt", add_special_tokens=False).to(model.device)
        with torch.no_grad():
            y = model.generate(**x, max_new_tokens=350, do_sample=False)
        text = tok.decode(y[0, x["input_ids"].shape[1]:], skip_special_tokens=True)
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps({"text": text}).encode())

server = HTTPServer(("127.0.0.1", 8000), H)
threading.Thread(target=server.serve_forever, daemon=True).start()
subprocess.run("wget -q -O cf https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 && chmod +x cf", shell=True, check=True)
p = subprocess.Popen(["./cf", "tunnel", "--url", "http://127.0.0.1:8000"], stderr=subprocess.PIPE, text=True)
for line in p.stderr:  # keeps the cell running
    m = re.search(r"https://[-a-z0-9]+\.trycloudflare\.com", line)
    if m:
        print(f"\nAdd to .env:\nASSISTANT_URL={m.group(0)}\nASSISTANT_KEY={KEY}\n", flush=True)
