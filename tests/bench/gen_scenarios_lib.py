import numpy as np, qrcode
from PIL import Image
STRIP = (656.25, 1263.75)
def qr_image(text, px):
    q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=2); q.add_data(text); q.make(fit=True)
    im = q.make_image(fill_color='black', back_color='white').convert('RGB'); return np.array(im.resize((px, px), Image.NEAREST))[:, :, ::-1].copy()
PASS_TEXTS = ['https://shimyawn.github.io/unseen-chorus-v2/me.html#QI1-1b53822-380516002006-Mina~AAAAAAAAAAAAAAAAAAAAAA',
              'https://shimyawn.github.io/unseen-chorus-v2/me.html#QI1-2a41b7c-120319950312-Hana~bXkta2V5aXNsb25nZW5vdWdo',
              'https://shimyawn.github.io/unseen-chorus-v2/me.html#QI0-8-Jun~Q0xPU0VSMjAyNjEyMTBxcXFx']

