# Offline helpers: use the pre-cloned DINOv2 hub code and skip its separate weight download
# (the full MapAnything checkpoint overwrites the encoder weights anyway).
import torch, torch.hub
_orig_load = torch.hub.load
torch.hub._parse_repo_info = lambda github: (github.split("/")[0], github.split("/")[1], "main")
def _load(repo, model, *a, **k):
    k["pretrained"] = False
    k.pop("force_reload", None)
    return _orig_load(repo, model, *a, trust_repo=True, **k)
torch.hub.load = _load
