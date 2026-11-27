import sys, glob
from PIL import Image
# usage: sheet.py out.png cols img...
out, cols, files = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
w, h = 800, 450
rows = (len(files) + cols - 1)//cols
S = Image.new('RGB', (cols*w, rows*h))
for k, f in enumerate(files):
    S.paste(Image.open(f).convert('RGB').resize((w, h)), ((k % cols)*w, (k//cols)*h))
S.save(out)
