from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(r'c:/Users/xyzbca/Documents/Sistem_Keuangan/finance-tracker')
assets = root / 'assets'
assets.mkdir(parents=True, exist_ok=True)
text = 'FT'
bg = (79, 70, 229)
text_color = (255, 255, 255)

for size in [192, 512]:
    img = Image.new('RGBA', (size, size), bg)
    draw = ImageDraw.Draw(img)
    try:
        font = ImageFont.truetype('arial.ttf', size // 3)
    except Exception:
        font = ImageFont.load_default()
    bbox = draw.textbbox((0, 0), text, font=font)
    w = bbox[2] - bbox[0]
    h = bbox[3] - bbox[1]
    draw.text(((size - w) / 2, (size - h) / 2), text, font=font, fill=text_color)
    img.save(assets / f'icon-{size}.png')

print('icons created')
